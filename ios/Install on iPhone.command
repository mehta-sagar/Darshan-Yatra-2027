#!/bin/bash
# Darshan Yatra: build the app and install it on every iPhone you plug into this Mac.
# Double-click this file in Finder. Re-run it every 7 days if you use a free Apple ID.
cd "$(dirname "$0")" || exit 1
HERE="$(pwd)"
BUNDLE_ID="$(cat .bundle-id 2>/dev/null || echo com.mehtasagar.darshanyatra)"

step() { printf "\n\033[1;38;5;208m▶ %s\033[0m\n" "$1"; }
ok()   { printf "\033[1;32m✓ %s\033[0m\n" "$1"; }
fail() { printf "\n\033[1;31m✗ %s\033[0m\n\n" "$1"; read -r -n1 -p "Press any key to close…"; exit 1; }

clear
printf "\033[1;38;5;208m🚩 Darshan Yatra 2027: install on iPhone\033[0m\n"

# 1. Xcode ------------------------------------------------------------------
step "Checking Xcode"
if [ ! -d /Applications/Xcode.app ]; then
  open "macappstore://apps.apple.com/app/xcode/id497799835"
  fail "Xcode is not installed. The App Store is opening: install Xcode, open it once, then double-click this file again."
fi
if [[ "$(xcode-select -p 2>/dev/null)" != /Applications/Xcode.app* ]]; then
  echo "Pointing the build tools at Xcode. Your Mac password may be asked once."
  sudo xcode-select -s /Applications/Xcode.app/Contents/Developer || fail "Could not select Xcode."
fi
xcodebuild -checkFirstLaunchStatus >/dev/null 2>&1 || { echo "Finishing Xcode's first-time setup (asks for password)…"; sudo xcodebuild -runFirstLaunch; }
ok "$(xcodebuild -version | head -1)"

# 2. Latest code --------------------------------------------------------------
if git -C "$HERE" rev-parse >/dev/null 2>&1; then
  step "Getting the latest version"
  git -C "$HERE" pull --ff-only --quiet && ok "Up to date" || echo "(Could not update, building the copy on this Mac.)"
fi

# 3. Apple ID team -------------------------------------------------------------
step "Finding your Apple ID in Xcode"
TEAM="$(cat .team-id 2>/dev/null)"
if [ -z "$TEAM" ]; then
  TEAM="$(defaults read com.apple.dt.Xcode IDEProvisioningTeamByIdentifier 2>/dev/null | grep -Eo 'teamID = "?[A-Z0-9]{10}' | head -1 | grep -Eo '[A-Z0-9]{10}$')"
fi
if [ -z "$TEAM" ]; then
  TEAM="$(defaults read com.apple.dt.Xcode IDEProvisioningTeams 2>/dev/null | grep -Eo 'teamID = "?[A-Z0-9]{10}' | head -1 | grep -Eo '[A-Z0-9]{10}$')"
fi
if [ -z "$TEAM" ]; then
  TEAM="$(security find-certificate -a -c "Apple Development" -p 2>/dev/null | openssl x509 -noout -subject 2>/dev/null | grep -Eo 'OU ?= ?[A-Z0-9]{10}' | head -1 | grep -Eo '[A-Z0-9]{10}$')"
fi
if [ -z "$TEAM" ]; then
  open -a Xcode
  cat <<'MSG'

  One-time step: sign in to Xcode with your Apple ID.
    1. Xcode is opening. In the menu bar choose Xcode → Settings… → Accounts.
    2. Click + (bottom left) → Apple ID → sign in.
    3. Close the Settings window.
MSG
  read -r -p "  Press Enter when you have signed in… "
  TEAM="$(defaults read com.apple.dt.Xcode IDEProvisioningTeamByIdentifier 2>/dev/null | grep -Eo 'teamID = "?[A-Z0-9]{10}' | head -1 | grep -Eo '[A-Z0-9]{10}$')"
  [ -z "$TEAM" ] && TEAM="$(defaults read com.apple.dt.Xcode IDEProvisioningTeams 2>/dev/null | grep -Eo 'teamID = "?[A-Z0-9]{10}' | head -1 | grep -Eo '[A-Z0-9]{10}$')"
  [ -z "$TEAM" ] && fail "Still no Apple ID found in Xcode. Sign in under Xcode → Settings → Accounts, then run this again."
fi
echo "$TEAM" > .team-id
ok "Team $TEAM"

# 4. Install on each plugged-in iPhone -----------------------------------------
install_one() {
  step "Looking for a plugged-in iPhone"
  local json; json="$(mktemp)"
  xcrun devicectl list devices --json-output "$json" >/dev/null 2>&1
  local line
  line="$(/usr/bin/python3 - "$json" <<'PY'
import json, sys
d = json.load(open(sys.argv[1]))
for x in d.get("result", {}).get("devices", []):
    hp, cp, dp = x.get("hardwareProperties", {}), x.get("connectionProperties", {}), x.get("deviceProperties", {})
    if hp.get("platform") != "iOS" or hp.get("reality") == "virtual":
        continue
    if cp.get("transportType") != "wired" and cp.get("tunnelState") != "connected":
        continue
    print("|".join([x.get("identifier", ""), hp.get("udid", ""), dp.get("name", "iPhone"),
                    str(dp.get("developerModeStatus", "")), cp.get("pairingState", "")]))
    break
PY
)"
  rm -f "$json"
  if [ -z "$line" ]; then
    echo "  No iPhone found. Plug it in with a cable, unlock it, and tap Trust if asked."
    return 2
  fi
  IFS='|' read -r DEVID UDID NAME DEVMODE PAIR <<<"$line"
  ok "Found $NAME"
  if [ "$PAIR" != "paired" ]; then
    echo "  Unlock $NAME and tap Trust This Computer, then press Enter."; read -r
  fi
  if [ "$DEVMODE" = "disabled" ]; then
    cat <<MSG
  One-time step on $NAME: turn on Developer Mode.
    Settings → Privacy & Security → Developer Mode (at the bottom) → On → Restart.
    After the restart, tap Turn On and enter the passcode.
MSG
    read -r -p "  Press Enter when the phone is back on… "
  fi

  step "Building (first time takes a few minutes)"
  if ! xcodebuild -project DarshanYatra.xcodeproj -scheme DarshanYatra -configuration Release \
      -destination "id=$UDID" -derivedDataPath build \
      -allowProvisioningUpdates -allowProvisioningDeviceRegistration \
      DEVELOPMENT_TEAM="$TEAM" PRODUCT_BUNDLE_IDENTIFIER="$BUNDLE_ID" CODE_SIGN_STYLE=Automatic \
      build > build/last-build.log 2>&1; then
    grep -E "error:|requires a provisioning|No profiles|not available" build/last-build.log | head -8
    if grep -q "is not available\|cannot be registered\|already in use" build/last-build.log; then
      echo "com.$(whoami | tr -cd 'a-z0-9').darshanyatra$RANDOM" > .bundle-id
      echo "  The app id was taken. A new one is saved; double-click this file again."
    fi
    fail "Build failed. Full log: ios/build/last-build.log"
  fi
  ok "Built"

  step "Installing on $NAME"
  xcrun devicectl device install app --device "$DEVID" build/Build/Products/Release-iphoneos/DarshanYatra.app >/dev/null \
    || fail "Install failed. Keep the phone unlocked and try again."
  ok "Installed"

  if ! xcrun devicectl device process launch --device "$DEVID" "$BUNDLE_ID" >/dev/null 2>&1; then
    cat <<MSG
  One-time step on $NAME: trust your Apple ID.
    Settings → General → VPN & Device Management → your Apple ID → Trust.
    Then open Darshan Yatra from the Home Screen.
MSG
  else
    ok "Darshan Yatra is open on $NAME"
  fi
  return 0
}

mkdir -p build
while true; do
  install_one
  echo
  read -r -n1 -p "Plug in the next iPhone and press Enter (or Q to quit) " k; echo
  [[ "$k" =~ [qQ] ]] && break
done
printf "\n\033[1;32m🙏 All done.\033[0m\n"
