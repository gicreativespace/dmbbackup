# Digital Mana Badi — PIN Login Setup

## Login behaviour

- Head Master: registered 10-digit mobile number + 4-digit PIN.
- Teacher: generated Teacher ID (TCH-0001, TCH-0002, …) + 4-digit PIN.
- Parent: generated Parent ID (PAR-0001, PAR-0002, …) + 4-digit PIN.
- First login: the temporary PIN is replaced with a personal 4-digit PIN.
- GI Super Admin: existing hidden email/password login is unchanged.
- Alumni / Sponsors: registration request remains subject to Head Master approval.

PINs are salted and hashed in Cloud Functions. Plain PINs are never written to Firestore. Failed login attempts are rate-limited.

## One-time Head Master activation

1. Deploy the Cloud Functions and Firestore rules below.
2. Open the Head Master login screen and choose **First time? Activate PIN Login**.
3. Verify the existing official Head Master email/password and enter the registered mobile number.
4. Set a personal 4-digit PIN when prompted.
5. Future Head Master logins use mobile number + PIN.

## Create Teacher and Parent accounts

- Open **Teachers** from the Head Master dashboard to create a Teacher account.
- Open **Students** to create a Parent login account for an existing student record.
- The new ID and temporary PIN are displayed once. Share them securely with the account holder.
- Parent account creation expects the existing student document at `students/{studentId}`; the backend enforces one active Parent login per student.

## Deploy from the repository root

The Firebase project is configured in `config/school-config.js` as `digital-mana-badi`.

```powershell
npm install -g firebase-tools
firebase login
firebase use digital-mana-badi
cd functions
npm install
cd ..
firebase deploy --only functions,firestore:rules,firestore:indexes
```

Cloud Functions deployment requires the Firebase project to be on the Blaze (pay-as-you-go) plan. Review the Firebase billing settings before deployment.

## Important

- Deploy the Functions before testing PIN login.
- Publish the Firestore rules and TTL index configuration.
- The app code is committed to GitHub; deployment to Firebase has not been performed from this workspace.
