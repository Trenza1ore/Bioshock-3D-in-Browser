# Android builds

Run `make apk` from the repository root with Python 3.10+, JDK 17, Android SDK Platform 35 and Build Tools 35.0.0. Set `ANDROID_HOME` to the SDK directory and put esbuild 0.25.12 on PATH.

- `make apk-standard` packages the offline HTML unchanged for Android 8+ with a current WebView.
- `make apk-compat` targets Android 5+ and rewrites scripts for Chromium 64, expands gzip bundles and adds an at() fallback. The OS minimum alone does not guarantee WebView compatibility.

Both use `app.bs3d`, the same save storage and the version of the offline HTML. Install one at a time. Android upgrades require the same signing key and a non-decreasing version code (major × 10000 + minor × 100 + patch). Press Back to pause and twice to exit.

## Release signing

Keep the original single-key keystore and a secure backup outside the checkout. The key and store must use the same password. As a repository administrator, run these commands locally with GitHub CLI authenticated, replacing the path. Enter the password at the hidden prompt.

```sh
base64 < /path/to/bs3d.keystore | tr -d '\n' | gh secret set ANDROID_KEYSTORE_BASE64
gh secret set ANDROID_KEYSTORE_PASSWORD
```

Push and pull request builds do not use these secrets. Publishing a GitHub Release tagged `vX.Y.Z` signs and verifies both APKs and includes them in SHA256SUMS. Missing both secrets skips Android publication. Partial or invalid configuration fails signing.

For local signing after `make apk`, supply the same two environment variables to `bash android/sign.sh`. Install a signed file from outputs with `adb install -r`.
