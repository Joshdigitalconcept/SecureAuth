# Secure Authenticator

Secure Authenticator is a modern, privacy-focused, and feature-rich two-factor authentication (2FA) application built with Next.js and Firebase. It provides a secure and organized way to manage your one-time passwords, ensuring that your sensitive data remains yours and yours alone.

## 🛡️ Security Model: Client-Side Encryption

Account secrets are encrypted in the browser before they are written to Firestore.

-   **Separate vault password:** A key derived from your master password protects a randomly generated vault key. The master password is not sent to Firebase during normal use.
-   **Encrypted Firestore data:** Firestore stores encrypted TOTP secrets and the wrapped vault key. Firestore access is restricted to the authenticated owner by security rules.
-   **Encrypted backups:** Backups are encrypted with AES-GCM. A backup can be configured with a password, a recovery phrase, or both; when both are configured, either one can unlock the backup.

**Limitations:** This is a browser application, not an independently audited security product. While the vault is unlocked, the app's JavaScript can access decrypted secrets; a compromised browser, deployment, or app dependency could therefore expose them. Choose a long, unique master passphrase and keep encrypted backups safe. Losing the master password can make the vault unrecoverable.

## ✨ Key Features

-   **Secure TOTP Management:** Add, edit, and delete your 2FA accounts with ease.
-   **Multiple Import Options:**
    -   **Scan QR Code:** Use your device's camera or screen sharing to quickly add accounts.
    -   **Manual Entry:** Add accounts by typing in the secret key.
    -   **Encrypted Import:** Restore all your accounts from a secure backup file.
-   **Advanced Privacy Controls:**
    -   **Tap-to-Reveal:** Codes are hidden by default and are only shown for 30 seconds when you tap them.
    -   **Hide Account Names:** Obscure account names for complete privacy in public spaces.
    -   **Shake to Hide:** Instantly enable all privacy features with a quick shake of your device.
-   **Account Organization:**
    -   **Categories:** Assign categories like "Work", "Finance", or "Social" to your accounts.
    -   **Filtering:** Quickly filter your account list by category.
    -   **Notes:** Add notes to your accounts to remember important details.
    -   **Usage History:** See when an account was created and when its code was last used on the account detail page.
-   **Security Awareness:**
    -   An integrated Help Center with FAQs and a checklist of recommended services to secure with 2FA.
    -   Contextual warnings, such as when screen sharing is active.

## 🚀 Getting Started

1.  **Sign Up:** Create an account using your email and password.
2.  **Create Your Vault:** Set a strong, unique **Master Password**. This is the key to your encrypted vault.
3.  **Add Your First Account:** Click the '+' icon to add a new account by scanning a QR code, importing a backup, or entering the details manually.
4.  **Explore:** Use the settings page to customize privacy features and manage your data.

## ⚙️ Firebase Configuration

The app requires a Firebase web app for authentication and Firestore. Copy
`.env.example` to `.env.local` for local development and fill in the values from
your Firebase project's web app configuration.

For Vercel, add these variables under **Project Settings → Environment
Variables** for each environment you deploy, then redeploy:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` (optional)

These are Firebase web-app configuration values, not Admin SDK credentials.
Never add service-account private keys to `NEXT_PUBLIC_*` variables or commit
`.env.local`.

If a deployment reports `auth/invalid-api-key`, verify that the API key and
other required values match the Firebase project's web app settings, are set
for the Vercel environment being deployed, and redeploy after saving them.

## 🔑 Service Compatibility

Secure Authenticator generates standard TOTP codes for services that offer
authenticator-app setup. Scan the service's setup QR code when possible; it
includes the required algorithm, code length, and time period. For manual
entry, match those settings exactly. Services that use SMS, email, push
approvals, or recovery codes cannot be handled by TOTP.
