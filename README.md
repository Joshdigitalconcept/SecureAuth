# Secure Authenticator

Secure Authenticator is a modern, privacy-focused, and feature-rich two-factor authentication (2FA) application built with Next.js and Firebase. It provides a secure and organized way to manage your one-time passwords, ensuring that your sensitive data remains yours and yours alone.

## 🛡️ Security Model: Zero-Knowledge Encryption

Your security is the top priority. This application employs a **zero-knowledge** architecture, meaning your sensitive account secrets are encrypted on your device *before* they are ever sent to the cloud.

-   **Master Password:** Your vault is protected by a unique Master Password that you create. This password is used to derive an encryption key that never leaves your device.
-   **End-to-End Encryption:** We only store encrypted, unreadable data in the database. No one—not even the application administrators—can access your TOTP secrets.
-   **Encrypted Backups:** All exported backups are protected with strong, industry-standard encryption, secured by either a password, a 24-word recovery phrase, or both.

**Important:** Because we do not know your Master Password, we cannot recover it for you. It is crucial to remember it or store it safely.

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

## 🔑 Service Compatibility

Secure Authenticator generates standard TOTP codes for services that offer
authenticator-app setup. Scan the service's setup QR code when possible; it
includes the required algorithm, code length, and time period. For manual
entry, match those settings exactly. Services that use SMS, email, push
approvals, or recovery codes cannot be handled by TOTP.
