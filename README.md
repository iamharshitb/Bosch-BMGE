# BMGE 2027 stall app: how to go live

The app opens on sample data until you add your Firebase keys. Everything below is done in a browser.

## 1. Put it on GitHub Pages
1. On GitHub, make a new repository, for example `bmge-stall`.
2. Choose **Add file > Upload files**, then **choose your files**, select every file in this folder and commit. There are no subfolders.
3. Open **Settings > Pages**, pick **Deploy from a branch**, then `main` and `/ (root)`. Your link appears after a minute or two.

## 2. Connect Firebase
1. At console.firebase.google.com, create a project.
2. **Firestore Database > Create database**. Choose `asia-south1 (Mumbai)` and production mode.
3. **Authentication > Sign-in method**: switch on **Anonymous**.
4. **Firestore Database > Rules**: replace everything with the text of `firestore.rules`, then **Publish**. Do not skip this. It is what keeps each person's view separate.
5. **Project settings > Your apps > Web (`</>`)**: register the app and copy the values into `config.js` on GitHub (open the file, tap the pencil, save).

## 3. First login
1. Open your link, enter your name and NTID, and choose **Core team**. The first person in chooses the 6 digit PIN, so do this before sharing the link.
2. Open your profile (top right) > **Set-up**. Add customers, leaders, the team list, and switch off stations that do not need an SDP.
3. Open **Info** and add the agenda, scripts and event details.

## 4. Phone alerts on locked phones
Alerts inside the app work without this step.

1. **Project settings > Cloud Messaging > Web Push certificates**: generate a key pair and paste it into `vapidKey` in `config.js`.
2. Upgrade the project to the **Blaze** plan. Firebase needs it for the small program that sends alerts. It also removes the free plan's daily limit on reads, which a busy show day could reach. Set a budget alert while you are there.
3. Open shell.cloud.google.com and paste these lines one at a time, with your own names:

```
git clone https://github.com/YOUR-NAME/YOUR-REPO
cd YOUR-REPO && npm install
npx firebase-tools login --no-localhost
npx firebase-tools deploy --only functions --project YOUR-PROJECT-ID
```

4. Each person opens their profile in the app and taps **Turn on**. On iPhone, first open the link in Safari, tap **Share > Add to Home Screen**, and open the app from there.

## 5. Before real customer names go in
- Get IT's approval for keeping customer names, companies and notes in Firebase.
- In **Set-up > Who can log in**, add everyone's NTID and switch on **Only people on the team list**.
- Know the limit: the app checks that an NTID is on the list, but it cannot prove who typed it. Company sign-in would be needed for that.

## 6. Rehearse
Before 4 February the app treats each day as a **Test day**, so you can practise with real phones. Try two SDPs leaving the same station, a room booking and a leadership booking.

## Files
| File | What it is |
|---|---|
| `index.html` | The whole app |
| `config.js` | Your keys. Keep this file when you update the app |
| `firestore.rules` | Who can see and change what |
| `sw.js`, `manifest.json`, `.png` files | Offline use, alerts and the Home Screen icon |
| `alerts.js`, `package.json`, `firebase.json` | Used only for phone alerts. Sends phone alerts, 15 minute leadership reminders and the end of day report alert |
