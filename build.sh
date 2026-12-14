#!/bin/bash
set -eu
cd "$(dirname "$0")"
app="../夜班环线.app/Contents"
mkdir -p "$app/MacOS" "$app/Resources/Web"
clang -fobjc-arc -O2 -Wall -mmacosx-version-min=13.0 -framework Cocoa -framework WebKit -lsqlite3 \
  Sources/Feed.m Sources/Main.m -o "$app/MacOS/NightLine"
cp Info.plist "$app"
cp Web/* "$app/Resources/Web"
if test -f NightLine.icns; then cp NightLine.icns "$app/Resources/"; fi
codesign --force --sign - --timestamp=none "$app/.."
