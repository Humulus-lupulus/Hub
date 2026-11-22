# Sarah's Hub

A personal dashboard app for iPhone and laptop: tasks, calendar, check-ins, projects, weekly review, and reminders.
Everything here runs on free plans (GitHub Pages, Firebase Spark, GitHub Actions).

**What's in this folder**

| File | What it does |
|---|---|
| `index.html`, `app.js`, `styles.css` | The app |
| `store.js` | Saves and syncs your data (Firebase) |
| `config.js` | **The one file you edit**: your Firebase settings and reminder key |
| `sw.js`, `manifest.webmanifest`, `icons/` | Makes it installable and work offline |
| `keys.html` | Makes your reminder keys, right in your browser |
| `firestore.rules` | Security rules: only you can see your data |
| `reminders/` | The reminder sender that GitHub runs every 15 minutes |
| `.github/workflows/reminders.yml` | The schedule for the reminder sender |

The full step-by-step setup is in the setup guide. In short:

1. Put these files in a GitHub repository and turn on GitHub Pages.
2. Create a Firebase project: turn on Email/Password sign-in, create a Firestore database, paste in `firestore.rules`.
3. Fill in `config.js` with your Firebase web-app settings and the public key from `keys.html`.
4. Add four GitHub secrets: `FIREBASE_SERVICE_ACCOUNT`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`.
5. Add the workflow file, then run **Send reminders** once from the Actions tab.
6. On your iPhone, open the site in Safari → Share → **Add to Home Screen**, then sign up and turn on reminders under **Me**.

**Updating the app later:** replace the changed files, and change `VERSION` in `sw.js` (for example `hub-v2`) so devices pick up the new version.
