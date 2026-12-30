# Module 11: Android app, signing and updates

The app is an APK that is installed by hand. The screens inside it are replaced from the website, so it
only has to be installed again when its Android part changes.

- **Versions** are `1.0.N`, where N counts minutes up to the commit (`scripts/version.mjs`). A newer commit
  is always a higher number, for the app and for the pages.
- **New pages** are packed with every deployment (`scripts/bundle.mjs`). The app looks for them when it is
  opened, and again until one look has worked, checks them against their checksum, and puts them in place when someone leaves the app, so they are
  there the next time. A half-finished check-in is kept on the phone and goes on at the same question. Pages that do not say within
  ten seconds that they work are thrown out, and the last ones come back.
- **A newer app** is needed when the pages expect more of the phone than it can do. Raise `level` under
  `Phone` in `capacitor.config.json` whenever pages need something new from Kotlin or from a plugin. Level 2 can
  read workouts.
- **Profile** says when a newer version is ready, or has to be installed.

## Making a release

1. Build the app: the Android workflow on GitHub does it and keeps it as "app". It is not signed.
2. `node scripts/release.mjs app-release-unsigned.apk` signs it into `private/SBM-1.0.N.apk`.

The key is `private/sbm.p12` with `private/sbm-password.txt`. Both stay with the owner, are never in the
repository or on GitHub, and need a backup. Android accepts an update only with the same key. Without it
SBM has to be removed from the phone and installed anew. What was sent to the server is not lost by that.

## Tests

- `e2e/11-app.spec.ts` against a pretend phone: fetching once, leaving old, broken and too new pages alone,
  and what Profile says.
- `e2e/android/app.mjs` on GitHub's emulator with the real app: installing, fetching the live pages and
  keeping them, opening without internet, and installing a newer app over an older one. Nobody signs in.
