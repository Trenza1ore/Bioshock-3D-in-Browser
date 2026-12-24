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
# Follow the actual build, including a local make VERSION override.
name=$(awk '$2 ~ /^BioShock3D-[0-9]+[.][0-9]+[.][0-9]+(-dev)?[.]html$/ {sub(/[.]html$/, "", $2); print $2}' SHA256SUMS)
[[ -n "$name" ]] || { echo "Missing game HTML in SHA256SUMS" >&2; exit 1; }
for app in "$name" "$name-compat"; do
  "$signer" sign --ks "$store" --ks-pass env:ANDROID_KEYSTORE_PASSWORD \
    --v4-signing-enabled false --out "$app.apk" "$app-unsigned.apk"
  "$signer" verify --verbose "$app.apk"
done
sed -i '/[.]apk$/d' SHA256SUMS
sha256sum "$name.apk" "$name-compat.apk" >> SHA256SUMS
