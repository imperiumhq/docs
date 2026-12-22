---
title: The manifest
lede: "Every field in imperium.json, every permission and every kind of setting."
---

## What it is {#what}

Every package has an `imperium.json` at its root. The panel checks it strictly on install, and `imperium-plugin validate` runs the same checks on your machine. Unknown fields are an error, so a typo is never quietly ignored.

```json title="imperium.json"
{
  "id": "acme.player-notes",
  "name": "Player notes",
  "version": "1.2.0",
  "kind": "plugin",
  "engine": ">=0.5.0-beta.2",
  "author": { "name": "Acme", "url": "https://example.net", "email": "dev@example.net" },
  "description": "Staff notes on players.",
  "homepage": "https://example.net/notes",
  "license": "MIT",
  "icon": "icon.svg",
  "permissions": ["servers.read", "players.read", "storage", "routes", "ui.server", "network"],
  "network": ["api.example.net"],
  "client": "client.js",
  "server": "server.js",
  "settings": [
    { "key": "color", "type": "color", "label": "Note colour", "default": "#2563ff" },
    { "key": "webhook", "type": "secret", "label": "Webhook URL" }
  ]
}
```

## Fields for every package {#common}

- `id`, required: reverse-domain and lowercase, like `acme.player-notes`. Letters, digits, dots and hyphens, at least one dot, up to 48 characters. Ids starting with `imperium.` are kept for official packages, see [First-party ids](#first-party). The id never changes between versions.
- `name`, required: up to 64 characters.
- `version`, required: semver, like `1.2.0` or `2.0.0-beta.1`.
- `kind`, required: `plugin` or `theme`.
- `engine`, required: a range the panel version must match. See [Engine ranges](#engine).
- `author`: `{ name, url?, email? }`. `url` must be http or https.
- `description`: up to 500 characters.
- `homepage`: an http or https address.
- `license`: a short licence name, like `MIT`.
- `icon`: a path to an image in the package: `.svg`, `.png`, `.webp`, `.jpg`, `.jpeg`, `.gif` or `.avif`.

## Fields for plugins {#plugin}

- `permissions`: a list of the [permissions](#permissions) below, each once.
- `network`: the domains your backend may call, like `api.example.net` or `*.example.net`. Up to 32. Needs the `network` permission, and the `network` permission needs at least one domain.
- `images`: the domains your browser code may show pictures from, through the panel. Same format as `network`, up to 16. See [Image hosts](#images).
- `rcon`: how to reach the game's RCON, one profile or a list. Needs the `game.rcon` permission, and `game.rcon` needs a profile. See [RCON profiles](#rcon).
- `client`: the path to your browser code, an ES module ending in `.js` or `.mjs`.
- `server`: the path to your backend, an ES module ending in `.js` or `.mjs`. The `routes` and `jobs` permissions need one.
- `settings`: settings admins and server owners can edit. See [Settings](#settings).
- `games`: the games your plugin works with. See [Server scope](#scope).
- `match`: extra checks on the server's egg, image or startup. See [Server scope](#scope).

## Fields for themes {#theme}

Themes never run code, so they may not have `permissions`, `network`, `client`, `server` or `settings`. Instead they have:

- `tweaks`: defaults for Customize options.
- `tokens`: colors for `light` and `dark`.
- `fonts`: up to 16 font files.
- `css`: a stylesheet in the package.
- `logo`: an image in the package.

Every value and rule for these is on [Make a theme](/docs/themes).

## Paths {#paths}

Every path in the manifest must be a relative path inside the package, with `/` between folders:

- no leading `/`, no `..`, no `\` and no `:`
- at most 16 folders deep and 255 characters long
- the file must exist in the package and have the right extension

## Permissions {#permissions}

Admins see this list on install, and again on any update that adds one. The panel checks them on every call. Browser calls always run as the signed-in user, so a plugin never sees more than the person using it.

- `ui.server`: add sidebar items, pages, widgets, actions and settings sections in the server area.
- `ui.admin`: the same in the admin area.
- `ui.account`: the same in the account area.
- `servers.read`: list and read the servers the person can see, with `servers.list` and `servers.get`. Also needed for server and backup events.
- `servers.power`: start, stop, restart and kill, with `servers.power`, if the person may.
- `console.read`: read recent console lines with `console.logs`. On the backend it also allows a live console connection with `c.panel.call('console.socket')`.
- `console.write`: send console commands with `console.send`.
- `game.rcon`: run commands over the game's RCON with `game.rcon`. The panel signs in with the server's RCON password for the plugin, so admins see this as a risky permission.
- `files.read`: list, read, stat and search server files with `files.list`, `files.read`, `files.readBytes`, `files.stat` and `files.search`.
- `files.write`: write, upload, move and delete server files with `files.write`, `files.writeBytes`, `files.mkdir`, `files.rename`, `files.copy`, `files.delete`, `files.compress`, `files.decompress`, `files.pull` and file tasks.
- `players.read`: the player list and player details, with `players.list` and `players.get`. On the backend it also allows ops and whitelist with `c.panel.call('players.lists')`.
- `players.manage`: player actions such as message, kick, ban and whitelist, with `players.action`.
- `servers.startup`: read the startup command with `servers.startup.get`, and read and change startup variables with `servers.variables.get` and `servers.variables.set`. It also covers switching between the template's images and saying what is installed.
- `servers.startup.admin`: together with `servers.startup`, also read and change variables that are hidden or locked for owners, and use images that are not on the template's list. Needs `servers.startup`.
- `servers.backups`: list and make backups within the server's limit.
- `servers.content`: read the panel's content list once, for games named in `games`, with `servers.content.export`.
- `databases.read`: list a server's databases without passwords, with `databases.list`.
- `databases.passwords`: also read their passwords. Admins see this as a risky permission. Needs `databases.read`.
- `servers.reinstall`: run the install script again with `servers.reinstall`.
- `users.read`: list panel users with `users.list`. Only works for admins. Also needed for `user.created`.
- `nodes.read`: list nodes with `nodes.list`. Only works for admins.
- `storage`: its own key-value store and its own database schema.
- `routes`: its own HTTP routes under `/api/plugins/<id>/`.
- `jobs`: scheduled jobs and per-server schedules.
- `events`: panel events: `server.started`, `server.stopped`, `server.installed`, `server.crashed`, `backup.finished` and `user.created`.
- `network`: outbound HTTP from the backend to the domains in `network`.

The panel's own permissions still apply underneath. A plugin with `console.write`, used by someone who cannot use that server's console, is refused exactly like the person would be.

## Settings {#settings}

A plugin can have up to 50 settings. Each one has:

- `key`: starts with a lowercase letter, then letters, digits or `_`, up to 40 characters.
- `type`: one of the types below.
- `label`: up to 64 characters.
- `description`: optional, up to 300 characters.

The types, and the extra fields each one takes:

- `text`: text up to 1000 characters. Takes `default`.
- `number`: a number between `min` and `max`. Takes `default`, `min` and `max`.
- `toggle`: `true` or `false`. Takes `default`.
- `select`: one of the option values. Takes `options`, 1 to 100 `{ value, label }` pairs, and `default`.
- `color`: a color like `#2563ff`. Takes `default`.
- `secret`: text up to 4096 characters, sealed, and only readable by your backend. Takes no `default`.
- `host`: a host or `https` address an admin allows this plugin to reach. Takes `for`, and no `default`.

```json
"settings": [
  { "key": "keep", "type": "number", "label": "Keep notes for", "description": "Days.", "default": 365, "min": 1, "max": 3650 },
  { "key": "when", "type": "select", "label": "Post to Discord", "options": [{ "value": "all", "label": "Every note" }, { "value": "none", "label": "Never" }], "default": "all" },
  { "key": "webhook", "type": "secret", "label": "Discord webhook" }
]
```

Every setting may also have `scope`:

- `panel`, the default: one value for the whole panel, edited by admins.
- `server`: one value per server, edited by the server's owner or an admin on that server.

Your backend reads server settings with `ctx.server.settings`, the browser with `imperium.server.settings`. A secret with `scope: "server"` is sealed per server, and the browser only ever sees `{ set: true }` or `{ set: false }`.

```json
{ "key": "licenseKey", "type": "secret", "label": "Keymaster licence key", "scope": "server" }
```

A `host` setting lets an admin add a host you cannot know in advance, such as where they keep their own map model. It takes a host like `maps.example.com` or an `https` address on it, and adds that exact host, without its subdomains, to your plugin's own list. `for` says which list: `network` for `ctx.fetch` and `files.pull`, `images` for pictures, or both. Leave `for` out for `network`. Only `https` on the normal port works, the host must be public, and it stops working as soon as the admin clears the field. Your code reads the text the admin typed with `ctx.settings`. Host settings cannot have `scope: "server"`.

```json
{ "key": "modelUrl", "type": "host", "label": "Your own map model", "for": ["network"] }
```

## Server scope {#scope}

Most game plugins only make sense on one kind of server. `games` tells the panel which:

```json
{ "games": ["rust"], "match": { "egg": "carbon|oxide" } }
```

The panel works out each server's game from its egg, startup command and image. The known games are `minecraft`, `bedrock`, `rust`, `fivem`, `gmod`, `cs2`, `source`, `valheim`, `terraria`, `palworld`, `ark`, `ark-sa`, `dayz`, `reforger`, `zomboid`, `unturned`, `7dtd`, `hytale`, `factorio`, `satisfactory`, `discord` and `generic`. Up to 16 in `games`.

`match` is optional and narrows it further. Each key is a case-insensitive pattern that must match:

- `egg`: the egg name.
- `image`: the Docker image.
- `startup`: the startup command.

Patterns are plain regular expressions, up to 200 characters. Backreferences, lookarounds, named groups and nested repeats like `(a+)+` are refused.

When a plugin has `games` or `match`:

- its server pages, widgets, sidebar items and actions only show on matching servers
- events only arrive for matching servers
- every panel call that names another server fails with `plugin_scope`
- in jobs and events, `servers.list` only returns matching servers

Without `games` or `match`, a plugin applies to every server.

## Image hosts {#images}

Sandboxed browser code cannot load pictures from the internet directly. List the hosts in `images`, then ask the panel for a proxied address:

```json title="imperium.json"
{ "images": ["avatars.steamstatic.com", "*.imgur.com"] }
```

```ts
const src = await imperium.images.url('https://avatars.steamstatic.com/abc_full.jpg')
```

- Only `https` addresses on these hosts, with at most 3 redirects that stay on them.
- Only PNG, JPEG, WebP, GIF and AVIF, up to 5 MB. SVG is refused.
- Admins see the hosts when they install the plugin.

## RCON profiles {#rcon}

```json title="imperium.json"
{
  "permissions": ["game.rcon"],
  "rcon": [
    { "protocol": "webrcon", "portVar": ["RCON_PORT"], "passwordVar": ["RCON_PASS", "RCON_PASSWORD"], "games": ["rust"] },
    { "protocol": "source", "portVar": ["RCON_PORT"], "passwordVar": ["RCON_PASSWORD"] }
  ]
}
```

- `protocol`: `source`, `webrcon`, `telnet` or `battleye`.
- `passwordVar`: 1 to 8 startup variable names. The first one with a value is used.
- `portVar`: optional, 1 to 8 startup variable names. Without one, or when none has a value, the server's main port is used.
- `games`: optional, the games this profile is for. The first profile whose `games` fits the server wins, then the first without `games`.

Up to 16 profiles. The port must be one of the server's own ports. `@imperiumpanel/gamekit` lists the usual names for each game in `game(id).rcon`.

## First-party ids {#first-party}

Ids starting with `imperium.` are for official packages. The panel installs one only when the package has a registry signature that checks out against the built-in Imperium key and names a source repo under `https://github.com/imperiumhq/`. An unsigned or sideloaded package with such an id is refused with `reserved_id`, and an installed one whose signature stops checking out is turned off.

To build one on your machine, run `imperium-plugin validate --first-party` or `imperium-plugin pack --first-party`.

## Engine ranges {#engine}

`engine` says which panel versions your package works with. It takes the usual npm forms:

- `>=1.0.0`: 1.0.0 or newer.
- `^1.2.0`: 1.2.0 up to, but not including, 2.0.0.
- `~1.2.0` or `~1.2`: 1.2.0 up to, but not including, 1.3.0.
- `1.x` or `1`: any 1.y.z.
- `1.0.0 - 1.4.0`: 1.0.0 to 1.4.0, both included.
- `>=1.2.0 <2.0.0`: both must match.
- `^1.0.0 || ^2.0.0`: either may match.

For `0.x` versions, `^0.2.0` means 0.2.0 up to, but not including, 0.3.0. A panel that does not match refuses the install and says which version it is.
