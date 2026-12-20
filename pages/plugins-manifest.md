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
  "engine": ">=1.0.0",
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

- `id`, required: reverse-domain and lowercase, like `acme.player-notes`. Letters, digits, dots and hyphens, at least one dot, up to 48 characters. Ids starting with `imperium.` are kept for official packages. The id never changes between versions.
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
- `client`: the path to your browser code, an ES module ending in `.js` or `.mjs`.
- `server`: the path to your backend, an ES module ending in `.js` or `.mjs`. The `routes` and `jobs` permissions need one.
- `settings`: settings admins can edit. See [Settings](#settings).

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
- `files.read`: list and read server files with `files.list` and `files.read`.
- `files.write`: write server files with `files.write`.
- `players.read`: the player list and player details, with `players.list` and `players.get`. On the backend it also allows ops and whitelist with `c.panel.call('players.lists')`.
- `players.manage`: player actions such as message, kick, ban and whitelist, with `players.action`.
- `users.read`: list panel users with `users.list`. Only works for admins. Also needed for `user.created`.
- `nodes.read`: list nodes with `nodes.list`. Only works for admins.
- `storage`: its own key-value store and its own database schema.
- `routes`: its own HTTP routes under `/api/plugins/<id>/`.
- `jobs`: scheduled jobs.
- `events`: panel events: `server.started`, `server.stopped`, `backup.finished` and `user.created`.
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

```json
"settings": [
  { "key": "keep", "type": "number", "label": "Keep notes for", "description": "Days.", "default": 365, "min": 1, "max": 3650 },
  { "key": "when", "type": "select", "label": "Post to Discord", "options": [{ "value": "all", "label": "Every note" }, { "value": "none", "label": "Never" }], "default": "all" },
  { "key": "webhook", "type": "secret", "label": "Discord webhook" }
]
```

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
