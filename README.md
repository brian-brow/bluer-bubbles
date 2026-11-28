# Bluer Bubbles

> A slightly bluer iMessage client.

![Bluer Bubbles](assets/bluer-bubbles.png)

Bluer Bubbles is an iMessage client that runs in any browser, backed by a Rust server on your Mac.

I converted from Mac to Linux a year ago and found it perfect in almost every way.
The only exception is I really missed texting on my laptop.

While other, far more mature, clients exist I made this as a learning exercise.
This also interfaces with Omarchy's theming system for any Omarchy fans out there.

## Features

- full conversation history sorted by latest activity, with names from your contacts
- fuzzy search by name or number
- functional group chats with named groups, member names, and sender labels
- blue and green bubbles for iMessage and SMS
- reactions (tapbacks) on messages
- edited, unsent, and "not delivered" indicators
- send messages from any device through your Mac
- runs in any browser as long as your device is on your tailnet
- Omarchy theme sync that follows your desktop theme, and installs as an Omarchy web app (Omarchy is pretty convenient)

## How it Works

The browser talks to the Rust server on the Mac via Tailscale. The server then reads Apple's local SQLite databases
(chat.db for messages, the AddressBook files for contact names), and sends through Messages.app with AppleScript.

```
browser ──Tailscale──▶ Mac: Rust server ──▶ chat.db / AddressBook (read)
                                        └──▶ Messages.app via AppleScript (send)
```

## Project Layout

| Path | What it is |
| --- | --- |
| `server/` | Rust server (axum + tokio) that runs on the Mac |
| `server/src/queries/` | SQL run against `chat.db` and the AddressBook databases |
| `server/fixtures/` | Seed script for a fake `chat.db` used in development |
| `server/install.sh` | Builds the server and installs it as a launchd service |
| `client/` | React + Vite + Tailwind web app |
| `client/omarchy/` | Omarchy theme template and systemd unit for the client |
| `docs/chat-db.md` | Notes on Apple's `chat.db` schema |
| `schema/chat-db.sql` | `chat.db` schema dump from a real Mac |

## Requirements

- A Mac signed into Messages (tested on an Intel Mac)
- [Tailscale](https://tailscale.com) on the Mac and on every device you want to use it from
- [mise](https://mise.jdx.dev), which installs the pinned Rust and Bun versions
- [Omarchy](https://omarchy.org) is optional, for theme sync and the web app launcher

## Setup

### On the Mac

1. Clone the repo into `~/Projects/bluer-bubbles` and install the toolchain:

   ```sh
   cd ~/Projects/bluer-bubbles
   mise trust && mise install
   ```

2. Create `mise.local.toml` in the repo root with the address the server should listen on. Use the Mac's Tailscale IP (`tailscale ip -4`):

   ```toml
   [env]
   BIND_ADDR = "100.x.y.z:3000"
   ```

3. Build and install the server as a launchd service:

   ```sh
   server/install.sh
   ```

4. Give the installed binary **Full Disk Access** so it can read `chat.db` and your contacts. In System Settings → Privacy & Security → Full Disk Access, add:

   ```
   ~/Library/Application Support/bluer-bubbles/bluer-bubbles-server
   ```

   Then restart the service:

   ```sh
   launchctl kickstart -k gui/$(id -u)/com.bluer-bubbles.server
   ```

5. The first message you send triggers a macOS prompt allowing the server to control Messages. Allow it.

Check `~/Library/Logs/bluer-bubbles-server.log` for `listening on <address>`.

### On the client machine

1. Clone the repo and run `mise trust && mise install`.

2. Create `mise.local.toml` in the repo root pointing at the Mac:

   ```toml
   [env]
   API_TARGET = "http://100.x.y.z:3000"
   ```

3. Start the client:

   ```sh
   cd client
   bun install
   bun run dev
   ```

   Open <http://localhost:5173>.

### Omarchy (optional)

Theme sync: install the template, regenerate the current theme, and link the generated file into the client:

```sh
cp client/omarchy/bluer-bubbles.css.tpl ~/.config/omarchy/themed/
omarchy theme refresh
ln -sf ~/.local/state/omarchy/current/theme/bluer-bubbles.css client/public/colors.css
```

Without the link the client uses its built-in dark palette.

Run the client in the background and add a launcher:

```sh
cp client/omarchy/bluer-bubbles-client.service ~/.config/systemd/user/
systemctl --user enable --now bluer-bubbles-client
omarchy webapp install "Bluer Bubbles" http://localhost:5173 "$PWD/assets/bluer-bubbles-icon.png"
```

## Configuration

Settings are environment variables, set in the repo root's `mise.local.toml` on each machine.

| Variable | Machine | Default | Purpose |
| --- | --- | --- | --- |
| `BIND_ADDR` | Mac | `127.0.0.1:3000` | Address the server listens on |
| `CHAT_DB` | Mac | `~/Library/Messages/chat.db` | Messages database to read |
| `CONTACTS_DIR` | Mac | `~/Library/Application Support/AddressBook/Sources` | Folder scanned for AddressBook databases |
| `API_TARGET` | Client | `http://localhost:3000` | Server the Vite dev server proxies `/api` to |
| `MAC_HOST` | Client | | SSH host of the Mac, for the `mac:*` tasks |
| `MAC_REPO` | Client | | Repo path on the Mac, for `mac:deploy` |

`install.sh` copies `BIND_ADDR` into the launchd plist, so re-run it after changing the address.

## Development

### Server

Build the fake database and run against it:

```sh
cd server
./fixtures/build.sh
CHAT_DB=dev/fixture.db cargo run
```

To work with real data, copy your databases from the Mac with SQLite's `.backup` into `server/dev/`, which is git-ignored. A plain file copy can miss recent writes that are still in the `-wal` file.

```sh
sqlite3 ~/Library/Messages/chat.db ".backup /tmp/chat.db"
```

Then run with `CHAT_DB=dev/chat.db` and `CONTACTS_DIR=dev/contacts`.

```sh
cargo test
```

### Client

```sh
cd client
bun run dev      # dev server with hot reload
bun run check    # type-check and lint
bun run format   # prettier
```

### Deploying to the Mac

From the client machine, after pushing:

```sh
mise run mac:deploy   # pull, rebuild, and restart the service on the Mac
mise run mac:logs     # follow the server logs
mise run mac:schema   # refresh schema/chat-db.sql from the Mac
```

## Roadmap

- Live updates for incoming messages (server-sent events)
- Serve the built client from the Mac, with the Omarchy theme pushed to the server
- Attachments: images, video, and files in messages
- Authentication
- Starting new conversations

## Security

The server has no authentication yet. Anyone who can reach it can read your messages and send as you. Keep `BIND_ADDR` on the Mac's Tailscale IP and never bind it to `0.0.0.0`.

Full Disk Access gives the server binary read access to everything in your home folder, not only Messages.

## Credits

- UI design adapted from the web client in [itui](https://github.com/rblalock/itui) by Rick Blalock, a fork of Peter Steinberger's original terminal UI
- [imessage-database](https://github.com/ReagentX/imessage-exporter) by Christopher Sardegna for parsing `chat.db`

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for license details.

## License

MIT, see [LICENSE](LICENSE). The server depends on the GPL-3.0 `imessage-database` crate, so distributed server binaries fall under the GPL.
