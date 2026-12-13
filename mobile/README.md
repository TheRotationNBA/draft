# The Rotation mobile projects

Use Node 24. From this directory, run `npm ci` then `node build.mjs`. This creates or updates the Android and iOS projects from the repository root, replaces template app icons and splash assets, and checks that each package contains the current simulator. Generated platform directories are ignored. Keep custom changes in the generator.

Open Android in Android Studio with SDK 36 and Java 21. Use `cd android && ./gradlew assembleDebug` for a debug APK. Open ios/App/App.xcodeproj in Xcode on macOS for an iOS build.

The provisional application ID is io.github.therotationnba.draft. Verify identifiers, signing, privacy disclosures, external links, sharing, offline recovery, exports and physical device behavior before distributing either app. Store credentials and signing keys stay outside this repository.
