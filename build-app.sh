#!/bin/sh
# Builds "Spire Sprinter.app" next to this script. Needs the Xcode command line tools.
set -e
cd "$(dirname "$0")"
APP="Spire Sprinter.app"
TMP=$(mktemp -d)
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources/web/js"
# Universal binary, so the download runs on Apple Silicon and Intel Macs from macOS 13.
for arch in arm64 x86_64; do
  swiftc -O -target $arch-apple-macos13.0 app/main.swift -o "$TMP/SpireSprinter-$arch"
done
lipo -create "$TMP/SpireSprinter-arm64" "$TMP/SpireSprinter-x86_64" -output "$APP/Contents/MacOS/SpireSprinter"
cp index.html "$APP/Contents/Resources/web/"
cp js/*.js "$APP/Contents/Resources/web/js/"
swiftc app/icon.swift -o "$TMP/icon"
"$TMP/icon" "$TMP/icon.png"
mkdir "$TMP/AppIcon.iconset"
for s in 16 32 128 256 512; do
  sips -z $s $s "$TMP/icon.png" --out "$TMP/AppIcon.iconset/icon_${s}x${s}.png" >/dev/null
  sips -z $((s*2)) $((s*2)) "$TMP/icon.png" --out "$TMP/AppIcon.iconset/icon_${s}x${s}@2x.png" >/dev/null
done
iconutil -c icns "$TMP/AppIcon.iconset" -o "$APP/Contents/Resources/AppIcon.icns"
cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Spire Sprinter</string>
  <key>CFBundleIdentifier</key><string>local.spiresprinter</string>
  <key>CFBundleExecutable</key><string>SpireSprinter</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>1.3</string>
  <key>LSMinimumSystemVersion</key><string>13.0</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>LSApplicationCategoryType</key><string>public.app-category.arcade-games</string>
</dict></plist>
PLIST
codesign --force --sign - "$APP"
rm -rf "$TMP"
echo "Built $APP"
