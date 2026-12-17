/* Sends phone alerts. Runs on Firebase, not on anyone's phone.
   sendAlert       every new alert goes to the phones it is meant for
   leaderReminder  15 minutes before each leadership slot
   dayReport       tells the core team when the day's report is ready */
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');

initializeApp();
const region = 'asia-south1', timeZone = 'Asia/Kolkata';
const TITLES = { unmanned: 'Station unmanned', break: 'Cover needed', leader: 'Your stall schedule', report: 'Day report ready' };

function clock() { // the date and time in India, wherever the server is
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, mins: +p.hour * 60 + +p.minute };
}
const time = m => `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')} ${m >= 720 ? 'pm' : 'am'}`;
const raise = a => getFirestore().collection('alerts').add({ stationId: null, byNtid: 'app', byName: '', push: true, at: Date.now(), day: clock().day, ...a });

exports.sendAlert = onDocumentCreated({ document: 'alerts/{id}', region }, async event => {
  const a = event.data && event.data.data();
  if (!a || a.push === false || !(a.aud || []).length) return;
  const users = await getFirestore().collection('users').where('key', 'in', a.aud.slice(0, 30)).get();
  const to = users.docs.filter(d => d.get('token') && d.get('ntid') !== a.byNtid);
  for (let i = 0; i < to.length; i += 500) {
    const part = to.slice(i, i + 500);
    const res = await getMessaging().sendEachForMulticast({
      tokens: part.map(d => d.get('token')),
      data: { title: TITLES[a.type] || 'BMGE 2027 stall', body: String(a.text || ''), tag: a.type + (a.stationId || a.bid || '') },
      webpush: { headers: { Urgency: 'high', TTL: '900' } }
    });
    await Promise.all(res.responses.map((r, k) => !r.success && /not-registered|invalid-argument|invalid-registration/.test(r.error.code)
      ? part[k].ref.update({ token: FieldValue.delete() }) : null));
  }
});

exports.leaderReminder = onSchedule({ schedule: 'every 5 minutes', region, timeZone }, async () => {
  const { day, mins } = clock(), slots = await getFirestore().collection('slots').where('day', '==', day).get();
  await Promise.all(slots.docs.map(d => d.data()).filter(s => s.kind === 'leader' && s.t === s.start && s.start - mins > 10 && s.start - mins <= 15)
    .map(s => raise({ type: 'leader', text: `At ${time(s.start)}: ${s.type} with ${s.who}, ${s.place}.`, aud: ['leader:' + s.leaderNtid], bid: s.bid })));
});

exports.dayReport = onSchedule({ schedule: '5 * * * *', region, timeZone }, async () => {
  const { day, mins } = clock(), s = (await getFirestore().doc('settings/event').get()).data();
  if (!s || day < s.firstDay || day > s.lastDay || Math.floor(mins / 60) !== s.close) return;
  const ss = await getFirestore().collection('sessions').where('day', '==', day).get();
  const stops = ss.docs.reduce((n, d) => n + (d.get('stationIds') || []).length, 0);
  await raise({ type: 'report', text: `Today's report is ready. ${ss.size} ${ss.size === 1 ? 'customer' : 'customers'}, ${stops} station ${stops === 1 ? 'visit' : 'visits'}.`, aud: ['core'] });
});
