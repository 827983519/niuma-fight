#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
temp=$(mktemp -d)
node Tests/engine.cjs
node Tests/motion.cjs
clang -fobjc-arc -Wall -framework Foundation -lsqlite3 Sources/Feed.m Sources/Partners.m Tests/fixtures.m -o "$temp/fixtures"
python3 Tests/fixtures.py "$temp/fixtures"
if [[ "${1-}" == "--ui" ]]; then
 node Tests/browser.cjs
 OUTPUT="$temp/NiumaTest.app" CHECK_FLAG=-DLOCAL_CHECK ./build.sh
 "$temp/NiumaTest.app/Contents/MacOS/Niuma"
fi
