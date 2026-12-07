# Khabar Lagbe: Customer App (Expo / React Native)

Talks to `https://api.khabarlagbe.com` (change in `src/config.js`).

## Run

```bash
npm install
npx expo install --fix     # aligns package versions with your Expo SDK
npx expo start
```

Scan the QR code with Expo Go (Android/iOS). Test login from the seed: customer `01733333333`
(change that password first!).

Maps: replace `YOUR_GOOGLE_MAPS_API_KEY` in `app.json` (iOS + Android). Maps may show blank
in Expo Go on some devices; a development build (`npx expo run:android`) always works.

## Build APK / IPA

```bash
npm i -g eas-cli
eas login
eas build:configure
eas build -p android --profile preview    # APK for testing
```

## Screens

Splash, Login, Register, Home (nearby restaurants + search), Restaurant (menu, options sheet),
Cart, Checkout (address, COD or EPS, live fee and ETA), Orders, Order tracking (status steps,
map, rider location via Socket.io, call rider, cancel, pay now), Profile (change password, log out).

## EPS payment

Checkout opens the EPS page in an in-app browser. The server verifies the payment with EPS, then redirects to
`fooddelivery://payment-result`, which closes the browser. `APP_RETURN_URL` on the server must be exactly that.
