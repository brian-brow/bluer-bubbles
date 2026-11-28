#!/usr/bin/env bash
set -euo pipefail

BIND_ADDR="${BIND_ADDR:?set BIND_ADDR in mise.local.toml}"

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
INSTALL_DIR="$HOME/Library/Application Support/bluer-bubbles"
BINARY_PATH="$INSTALL_DIR/bluer-bubbles-server"
PLIST_PATH="$HOME/Library/LaunchAgents/com.bluer-bubbles.server.plist"
LOG_DIR="$HOME/Library/Logs"
LABEL="com.bluer-bubbles.server"

cd "$ROOT_DIR"

cargo build --release
mkdir -p "$INSTALL_DIR" "$HOME/Library/LaunchAgents" "$LOG_DIR"

launchctl bootout "gui/$(id -u)" "$PLIST_PATH" 2>/dev/null || true

cp "target/release/bluer-bubbles-server" "$BINARY_PATH"
chmod 755 "$BINARY_PATH"
codesign --force --sign - "$BINARY_PATH"

cat > "$PLIST_PATH" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>$LABEL</string>
    <key>ProgramArguments</key>
    <array>
        <string>$BINARY_PATH</string>
    </array>
    <key>EnvironmentVariables</key>
    <dict>
        <key>BIND_ADDR</key>
        <string>$BIND_ADDR</string>
    </dict>
    <key>WorkingDirectory</key>
    <string>$INSTALL_DIR</string>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>ProcessType</key>
    <string>Interactive</string>
    <key>StandardOutPath</key>
    <string>$LOG_DIR/bluer-bubbles-server.log</string>
    <key>StandardErrorPath</key>
    <string>$LOG_DIR/bluer-bubbles-server.error.log</string>
</dict>
</plist>
PLIST

launchctl bootstrap "gui/$(id -u)" "$PLIST_PATH"

echo "Installed and started $LABEL on $BIND_ADDR"
echo "Grant Full Disk Access to: $BINARY_PATH"
