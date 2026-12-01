# AVCA Box Cricket — User and Admin Manual

## Player guide

### Browse and sign in

The app opens on the AVCA home screen. You can view venue information, published photos/videos, pricing offers, and slot availability without signing in. To sign in or register, open the **Profile** tab and choose **Log in** or **Create account**. You can also sign in when prompted during booking. Registration signs you in automatically.

Use the email address or 10-digit mobile number and password you registered with. If you forget your password, choose **Forgot password?**, request a reset code by email, then paste the code and choose a new password. Email reset works only after the venue configures SMTP on the backend.

### Book and pay

1. Open **Book Slot**, select a date, duration, available start time, group type, and player count.
2. Review the price and offers. Sign in or register if prompted.
3. Scan the displayed PhonePe QR code and pay the exact amount shown to **YALAMANCHI VENKATRAO**.
4. Return to AVCA, confirm that you paid, and submit the booking.
5. Save the booking code shown on the confirmation screen. Find it again under **My Bookings**.

The booking is created immediately after submission. Because this is a static QR, the app cannot verify the UPI transaction. Your booking is marked **Payment awaiting venue verification** until an administrator checks it. Complete payment before confirming; the slot is secured only when the booking request succeeds. If the slot is taken while paying, contact AVCA.

Upcoming bookings may be cancelled from **My Bookings** until one hour before the start time.

### Profile

Open **Profile** to edit your player details, change your password, or choose a square profile photo. Photo upload needs the venue's Cloudinary service configuration and photo-library permission.

## Administrator guide

### Securely create the first admin

Do not use a shared or app-embedded admin password. In the backend hosting dashboard, add these private environment variables:

- `ADMIN_EMAIL`: a unique email address for the AVCA admin
- `ADMIN_PASSWORD`: a unique strong password of at least 12 characters

Redeploy the backend. On first startup, it creates the admin account if the email is unused. It does not promote an existing player account. Sign in through the usual login screen with the admin email/password; the **Admin dashboard** button appears in Profile.

If an email is already a player account, use a different admin email. Keep these values in Render's secret environment settings, not in the mobile app or a committed file.

### Verify QR payments

Open **Profile → Admin dashboard → Payment verification**. Check the booking code, player, date/time, and total against the payment received in PhonePe. Select **Verify** only after confirming the transfer; otherwise select **Reject** and contact the player. A player-submitted claim is not proof of payment.

### Publish venue photos and videos

Configure these backend secrets first:

- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

In the admin dashboard, enter a caption, choose Photo or Video, then choose a file and publish it. Photos are limited to 10 MB. Videos are limited to 75 MB and 90 seconds in the app. Published items appear in the home gallery; use **Hide/Publish** to manage visibility. Storage credentials remain on the backend.

### Configure password-reset email

Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM` in the backend's private environment. Redeploy and test the forgot-password flow using an account you control. Reset codes expire after 30 minutes and can be used once.

## Troubleshooting

- **Typed text is hard to see or covered by the keyboard:** install the latest APK; the form inputs use a resize layout and keyboard-aware scroll view. Tap the input again if the keyboard opened before the field became visible.
- **PhonePe payment is not appearing as verified:** the app does not receive transaction status from the static QR. An admin must compare the payment in PhonePe and verify it.
- **Profile or venue upload says not configured:** ask the administrator to configure Cloudinary secrets and redeploy the backend.
- **Forgot password is not configured:** ask the administrator to configure SMTP secrets and redeploy.
- **Cannot reach the venue API:** check the phone's connection and the backend health endpoint; Render free services may need time to wake up.
- **Admin dashboard is missing:** sign in with the configured admin email. A normal player account cannot access admin endpoints.

## Local development and APK

Use the root README for PostgreSQL, backend, and Expo setup. Build the current Android APK from `mobile` with:

```powershell
npx eas-cli build --platform android --profile preview
```

Set `EXPO_PUBLIC_API_URL` in the preview profile to the deployed backend URL. Changes to the app require a new APK build before existing installations receive them.
