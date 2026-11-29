# RaveMap 32.4 — publication gates
Status: draft, not a declaration of compliance. Do not submit until all gates pass.
- Confirm developer identity, support address, permanent domain and bundle ID app.ravemap.mobile.
- Apple: paid developer membership, App Store Connect record, distribution signing certificate, provisioning profile, privacy nutrition labels, age rating, TestFlight internal device testing, review credentials.
- Google Play: developer verification, Play App Signing, upload key, signed AAB, target SDK >=36 (recheck at submission), data safety, age rating, applicable closed testing requirements.
- In-app account deletion and functional public deletion request page; remove associated personal data and user-generated content or document lawful retention. Not implemented.
- Community moderation: terms acceptance, reporting, blocking, content filtering, human review, support contact and response process. Existing blocking and reporting are partial; verify groups and proposals.
- Privacy policy: email, profile, interests, favorites, group participation, proposals, reports, exploration log, location handling, external mapping/tiles, Supabase hosting, retention, deletion, security, rights and contact. Verify actual processing before completing labels. Do not assert that location never leaves device without reviewing map and search requests.
- Native tests: install/update, startup, network interruption, sign-in/out, email confirmation, optional location denied/allowed, back navigation, map gestures, large text, safe areas, memory, background/foreground, logout and account deletion. Record device and OS.
- External assets and event data licensing; no trademark or ownership claims without evidence.
- No release credentials in Git or chat. Configure GitHub environments android-release and ios-release, with branch restriction and approval where available.
- Android secrets: ANDROID_KEYSTORE_B64, ANDROID_STORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD. Keep an offline backup of upload key. No store upload automated.
- Apple setup: https://developer.apple.com/account/ and https://appstoreconnect.apple.com/ . TestFlight pipeline requires distribution credentials and an existing app record; never upload debug simulator binaries.
- Official policies: https://developer.apple.com/app-store/review/guidelines/ ; https://support.google.com/googleplay/android-developer/answer/10144311 ; https://support.google.com/googleplay/android-developer/answer/13327111 .
