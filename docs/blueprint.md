# **App Name**: SecurePass

## Core Features:

- QR Code Scanning: Scan QR codes containing secret keys and account information using the device's camera.
- OTP URI Parsing: Parse the otpauth://totp/ URI from the scanned QR code to extract the secret key and account details.
- TOTP Code Generation: Generate 6-digit Time-based One-Time Passcodes (TOTP) every 30 seconds using the standard TOTP algorithm (RFC 6238).
- Secure Secret Storage: Securely store the secret keys on the device to prevent unauthorized access.
- Account List UI: Display a list of enrolled accounts with the current TOTP code and a countdown timer.
- Manual Entry: Allow users to manually enter account details and secret keys if QR code scanning is not available.
- Biometric Authentication: Enhance app security by implementing a lock screen with biometric authentication.

## Style Guidelines:

- Primary color: Deep indigo (#3F51B5) to inspire trust and security.
- Background color: Light grayish-blue (#E8EAF6), a desaturated variant of the primary color to avoid being distracting.
- Accent color: Vibrant cyan (#00BCD4) to call attention to active features like code generation or QR scanning.
- Body and headline font: 'Inter' sans-serif, offering a neutral and objective appearance.
- Use clear and simple icons to represent different accounts and actions, ensuring ease of use.
- Maintain a clean and organized layout with a focus on usability and quick access to OTP codes.
- Employ subtle animations for the countdown timer and code refresh to provide visual feedback.