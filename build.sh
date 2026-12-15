#!/bin/bash
set -eu
cd "$(dirname "$0")"
destination="${OUTPUT:-../NIUMA FIGHT.app}"
# Sign a clean bundle before Finder / cloud storage annotates the destination.
staging="$(mktemp -d)"
bundle="$staging/NIUMA FIGHT.app"
app="$bundle/Contents"
mkdir -p "$app/MacOS" "$app/Resources/Web"
clang ${CHECK_FLAG:-} -fobjc-arc -O2 -Wall -mmacosx-version-min=13.0 -framework Cocoa -framework WebKit -lsqlite3 \
  Sources/Feed.m Sources/Partners.m Sources/Main.m -o "$app/MacOS/Niuma"
cp -X Info.plist "$app/"
cp -X Web/*.html Web/*.js Web/*.css Web/*.png "$app/Resources/Web/"
cp -X Niuma.icns "$app/Resources/"
codesign --force --sign - --timestamp=none "$bundle"
codesign --verify --deep --strict "$bundle"
ditto "$bundle" "$destination"
codesign --verify --deep "$destination"
printf 'Built %s\n' "$destination"
