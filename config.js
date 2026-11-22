// ─────────────────────────────────────────────────────────────
//  Sarah's Hub · settings you fill in once (see the setup guide)
// ─────────────────────────────────────────────────────────────
//
//  1. FIREBASE: Firebase console → Project settings → General →
//     "Your apps" → Web app → copy the firebaseConfig values here.
//  2. VAPID PUBLIC KEY: open keys.html from your site, copy the PUBLIC key here.
//
//  Until these are filled in, the app runs in "this device only" mode.

export const CONFIG = {
  firebase: {
    apiKey: "PASTE_API_KEY",
    authDomain: "PASTE_PROJECT_ID.firebaseapp.com",
    projectId: "PASTE_PROJECT_ID",
    storageBucket: "PASTE_PROJECT_ID.appspot.com",
    messagingSenderId: "PASTE_SENDER_ID",
    appId: "PASTE_APP_ID"
  },
  vapidPublicKey: "PASTE_VAPID_PUBLIC_KEY"
};
