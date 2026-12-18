#!/bin/sh
# Builds SpireSprinter.pkg, an installer that puts the game in Applications.
set -e
cd "$(dirname "$0")"
OUT=${1:-SpireSprinter.pkg}
./build-app.sh
TMP=$(mktemp -d)
mkdir "$TMP/root"
ditto --norsrc --noextattr "Spire Sprinter.app" "$TMP/root/Spire Sprinter.app"
pkgbuild --analyze --root "$TMP/root" "$TMP/component.plist" >/dev/null
# Always install into Applications, even if another copy of the app exists elsewhere.
plutil -replace 0.BundleIsRelocatable -bool NO "$TMP/component.plist"
pkgbuild --root "$TMP/root" --component-plist "$TMP/component.plist" --install-location /Applications \
  --identifier local.spiresprinter.pkg --version 1.3 "$TMP/game.pkg" >/dev/null
productbuild --synthesize --package "$TMP/game.pkg" "$TMP/distribution.xml" >/dev/null
sed -i '' 's|</installer-gui-script>|    <title>Spire Sprinter</title>\
</installer-gui-script>|' "$TMP/distribution.xml"
productbuild --distribution "$TMP/distribution.xml" --package-path "$TMP" "$OUT" >/dev/null
rm -rf "$TMP"
echo "Built $OUT"
