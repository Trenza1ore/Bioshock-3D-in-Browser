#!/usr/bin/env bash
set -euo pipefail
: "${ANDROID_KEYSTORE_BASE64:?Missing signing keystore}"
: "${ANDROID_KEYSTORE_PASSWORD:?Missing signing password}"
umask 077
store=$(mktemp)
trap 'rm -f "$store"' EXIT
printf '%s' "$ANDROID_KEYSTORE_BASE64" | base64 --decode > "$store"
unset ANDROID_KEYSTORE_BASE64
signer="$ANDROID_HOME/build-tools/35.0.0/apksigner"
cd outputs
name="BioShock3D-$(cat ../VERSION)"
for app in "$name" "$name-compat"; do
  "$signer" sign --ks "$store" --ks-pass env:ANDROID_KEYSTORE_PASSWORD \
    --v4-signing-enabled false --out "$app.apk" "$app-unsigned.apk"
  "$signer" verify --verbose "$app.apk"
done
sed -i '/[.]apk$/d' SHA256SUMS
sha256sum "$name.apk" "$name-compat.apk" >> SHA256SUMS
