Skymax Private Chat Package (Firebase + Cloudinary)

Included files:
- index.html (app with users list and private 1:1 chats)
- style.css
- app-private.js (authentication, users, private chats, Cloudinary unsigned uploads)
- firebase-config.js (pre-filled with your Firebase config)
- manifest.json, sw.js
- assets/

Cloudinary settings:
- cloud_name: dhaokoikh
- upload_preset: unsigned_preset

Firebase setup steps:
1. Authentication:
   - Go to Firebase Console > Authentication > Sign-in method
   - Enable Google and Email/Password
   - In Authorized domains (Authentication > Settings), add your GitHub Pages domain:
     kipkoechemmanuelgit-cmyk.github.io
2. Firestore:
   - Create the database (start in test mode during development)
   - Collections used:
     - users (store user profile docs)
     - chats -> {chatId} -> messages (messages subcollection)
3. Firestore security rules suggestion (replace test mode before production):
   Example rules to allow only participants to read/write their chat messages:
   --------------------------------------------------
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{userId} {
         allow read: if request.auth != null;
         allow write: if request.auth != null && request.auth.uid == userId;
       }
       match /chats/{chatId} {
         allow read, write: if false; // protect chat doc metadata
         match /messages/{messageId} {
           allow read: if request.auth != null && request.auth.uid in resource.parent.data.participants;
           allow create: if request.auth != null && request.auth.uid in request.resource.data.senderId;
         }
       }
     }
   }
   --------------------------------------------------
   Note: Security rules above are illustrative — you'll need to adapt and test them.
4. Deploy:
   - Upload files to GitHub repo root and enable GitHub Pages (main branch, root).
   - Test sign-in, open contacts, start 1:1 chats, send text and images.

Notes:
- Unsigned Cloudinary uploads are convenient but consider server-signed uploads for production for better security.
- The app will create a 'users' record on first sign-in. Ensure Firestore rules allow it during initial setup.
