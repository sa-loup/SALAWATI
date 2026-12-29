# SALAWATI mobile

React Native (Expo SDK 58) app for prayer times. No account and no server: prayer times are computed on the phone with [adhan](https://github.com/batoulapps/adhan-js), and notifications are scheduled locally.

## Run it

```sh
cd mobile
npx expo start
```

Install **Expo Go** on your phone (Play Store / App Store) and scan the QR code. Phone and PC must be on the same Wi-Fi (otherwise use `npx expo start --tunnel`).

## Build an APK

```sh
npx eas-cli@latest build --platform android --profile preview
```

## Structure

- `src/app/welcome.js`: first screen (name only)
- `src/app/(tabs)/`: Prayers, Qibla, Tasbih, Calendar, Settings
- `src/lib/prayer.js`: calculation methods, next prayer, Qibla
- `src/lib/notifications.js`: local notification scheduling
- `src/context/AppContext.js`: state saved on the device (AsyncStorage)
