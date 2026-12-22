---
title: Security model
lede: "What a plugin can and cannot do, so you can build around it and admins can trust it."
---

## The short version {#summary}

Installing a plugin should be a decision an admin can understand. They see what it asks for, and the panel holds it to that.

- **Plugins run as the person using them.** A plugin never sees more than the signed-in user can, and only what its permissions allow.
- **Sandboxed by default.** Browser code runs in a locked-down frame, and backend code runs in an OS sandbox with no network of its own.
- **Checked on the server.** Permissions are enforced by the API on every call, never only in the browser.
- **Signed and revocable.** Verified packages are signed by the registry, checked on every start, and can be revoked.

## Sandboxed and trusted {#trusted}

Every plugin starts sandboxed. An admin can mark one plugin trusted after a warning. Themes are neither, because they contain no code.

When **sandboxed**, which is the default:

- Browser code runs in a sandboxed iframe on an opaque origin with a strict CSP. It talks to the panel only through `imperium.*` over `postMessage`. It cannot read cookies, the panel's page or other plugins.
- Backend code runs in its own process in an OS sandbox. It has no network except `ctx.fetch` to the domains in `network`.

When **trusted**:

- Browser code loads into the panel itself and can register real Vue components.
- Backend code runs in its own process in the same sandbox, but with the host's network, so it can make direct connections. `ctx.fetch` still needs the `network` permission and still refuses private addresses, but is not limited to the domains in `network`.

In both cases permissions are enforced on every call. Trust is about how the code runs, not what it may do. A trusted plugin still only gets the permissions the admin approved, and still acts as the signed-in user. It cannot embed other sites either, because the rule for frames counts for the whole panel page.

### What the frame cannot promise {#frame-limits}

The panel's page only lets its frames show the panel itself and Cloudflare's captcha, so a sandboxed plugin cannot open another site in its frame. A frame that leaves its page loses its connection to the panel. Requests, forms, workers and frames inside the frame are blocked too.

That is a strong fence, not a perfect one. Browsers may look up host names that a page mentions, and not every browser lets a page turn off WebRTC. Code that sets out to do so can get small amounts of data out that way, without the `network` permission. Only give a plugin access to things you would trust its author with, and prefer verified plugins.

## The backend process {#process}

Your backend runs in its own Bun process, never inside the panel. Panels made by the installer run it in a separate container, `imperium-plugins`, that has no network, no secrets, a read-only disk and none of the panel's files. Every plugin gets its own system user there, without any privileges. A panel you run yourself without that container uses bubblewrap instead. Both give a sandboxed backend the same view:

- **Files**: it sees the system's own programs, its own package and a private temporary folder. Both are thrown away when it stops. It cannot see the panel's files, its config, `.env` files, other plugins or user data.
- **Environment**: the environment is cleared. It only gets `IMPERIUM_PLUGIN_ID`, `IMPERIUM_PLUGIN_VERSION`, `IMPERIUM_PLUGIN_TRUSTED` and a few basics: `HOME`, `PATH`, `TMPDIR`, `TZ` and `NODE_ENV`. No database address, no app key, no mail or API keys.
- **Network**: sandboxed plugins have no network at all. `fetch`, `WebSocket` and Bun's socket APIs are switched off, and the process has no network interface to use. `ctx.fetch` asks the panel to make the request, and the panel only allows the domains in your manifest, never private or local addresses.
- **Processes**: it cannot read, signal or trace other plugins, and everything it started is killed when it stops.
- **Talking to the panel**: only over a message channel on stdin and stdout. Every message is checked against the plugin's granted permissions before anything happens.

If there is no working sandbox, the panel refuses to run sandboxed backends and tells the admin why. It never runs them without one. Trusted plugins can still run as a plain process. Developers can set `PLUGIN_SANDBOX=off` on their own machine. The other host settings are on [Plugins and themes](/docs/plugins#host-settings).

## The database {#database}

A plugin with `storage` gets:

- A schema `plugin_<id>` that it owns, with dots in the id turned into `_` and hyphens into `__`. So `acme.player-notes` gets `plugin_acme_player__notes`.
- Its own Postgres role. It is not a superuser, cannot create roles or databases, does not inherit other roles and cannot bypass row security. It has at most 4 connections, a 10 second statement timeout, and its search path is its own schema.
- A fresh random password each time the plugin starts. The password stays with the panel and the plugin process never sees it. Queries go from your code to the panel, and the panel runs them on a connection logged in as your role.

That role has no rights on the panel's tables or on other plugins' schemas, and cannot create objects anywhere else. Migrations run as the same role, so a migration cannot reach outside the schema either. Uninstalling drops the schema and the role.

## Calls run as the person {#as-user}

Browser calls, and backend calls made while handling a route, run as the signed-in user, through the same routes the panel uses. So:

- A plugin with `console.write` cannot send a command to a server the person cannot use.
- A plugin with `users.read` gets "forbidden" when a non-admin is using it.
- API key scopes still apply when the person is signed in with an API key.

Jobs, events and `start` have no user. They run as the plugin's own identity, not as the admin who turned it on:

- it holds only the permissions the admin granted
- it only reaches servers in the plugin's scope
- the plugin layer checks it before each call, and the panel route checks it again like an API key limited to those permissions
- its actions show in the activity log with the plugin's id as the actor

Only plugins granted `jobs` or `events` can make calls outside a route.

## Server scope {#scope}

A plugin with `games` or `match` only applies to matching servers. The panel enforces this on the server side for panel calls, per-server data and events, not only by hiding pages. A call for a server outside the scope fails with `plugin_scope`.

## Files from the internet {#pull}

`files.pull` only accepts `https` URLs whose host is in the manifest's `network` list. The panel checks this, and that the host is public, before the node gets the URL. Pass a `sha256` or `sha512` digest for anything that runs, so a changed download is refused and deleted by the node. `files.writeBytes` is capped at 16 MB per call.

The panel follows up to 5 redirects itself and checks every hop the same way, so a listed host cannot send the node to a private address. The only unlisted hosts allowed are GitHub's download hosts, and only right after an allowed `github.com` or `api.github.com`. `ctx.fetch` follows redirects under the same rules and drops `authorization` when the host changes.

## Pictures from other sites {#images}

Sandboxed frames can only load pictures through the panel. It signs each address for an hour, fetches the picture itself, and refuses private addresses, hosts outside the manifest's `images` list, and anything that is not a raster image by its first bytes. Pictures are capped at 5 MB and sent with a locked-down content policy. SVG is never proxied, because it can carry script.

## RCON {#rcon}

Admins see `game.rcon` as a risky permission, because RCON is full control of the game.

- The plugin never receives the password. The panel reads it from the server's startup variables.
- The panel only connects to the server's own ports.
- The person, or the plugin in the background, needs `console.send` on that server, except inside a player provider.
- Every command goes into the server's activity log.
- Commands are one line up to 1000 characters, output is capped at 64 KB, and each plugin gets 120 commands a minute per server.

## Player providers and schedules {#providers}

A player provider only answers for servers in its plugin's scope, and runs as the person using the page, so it never sees more than they can. The panel still records actions and bans itself.

Inside a provider, console and RCON commands need the player permission for what the person is doing instead of `console.send`, only for that server and only while the call runs. Everywhere else plugins need `console.send`.

A schedule made by a person is checked against that person every time it is due. If they lost access, were suspended or were deleted, the run is skipped and logged.

## Hosts an admin adds {#hosts}

A plugin can ask an admin for a host with a `host` setting. Only a full admin can fill it in, the panel shows which host it will allow, and the change is in the audit log. It adds that one host to that one plugin, over `https` on the normal port. The panel checks that the host is public when it is saved and again on every request, and clearing the field takes effect on the next request.

## Links {#links}

Frames never get `allow-popups`. `imperium.openLink` asks the panel instead, which only opens `http` and `https` addresses, only after a click, always with `noopener` and `noreferrer`, and shows the full address first unless the host is in the plugin's manifest.

## Backups, images and databases {#backups}

These calls go through the panel's own routes, so the server's backup limit and the person's rights apply. An image outside the template's list needs `servers.startup.admin` and an admin. Database passwords need their own permission, which admins see as risky, and the person's own right to see them. They are never written to the activity log, the audit log or the panel's own logs.

## Startup variables {#startup}

`servers.startup` can only change variables the owner could change. Hidden or locked variables need `servers.startup.admin`, which admins see as its own risky permission on install. Variable values never go into the audit log, only their names. `servers.startup.get` shows the template's install script read-only, and plugins cannot change it.

## Routes and files {#routes}

- Plugin routes only answer signed-in users. Cookies and `authorization` headers never reach the plugin, and `set-cookie` from the plugin is dropped.
- Every plugin route response is served with `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; sandbox` and `X-Content-Type-Options: nosniff`, so a plugin cannot serve script that runs on the panel's address.
- Package files are served from `/api/plugins/<id>/asset/...` with a SHA-384 integrity hash, long caching on versioned addresses, `nosniff` and a strict CSP.
- Only the files of plugins that are on are served. Full admins can also load the files of a plugin that is off, without caching, so they can review it.
- The backend module is never served.

## Secrets {#secrets}

Secret settings are sealed with the panel's key, like the panel's own secrets. Only the plugin's backend can read them, through `ctx.settings`. The browser and the client SDK never see secret settings at all. The admin screens and the audit log only see whether one is set.

## What admins see {#admins}

- **On install**, before anything runs: the name, id, version, author and description, every permission and network domain, whether it is verified and who signed it when, and the package's SHA-256. It stays off until an admin turns it on, which grants exactly those permissions.
- **On update**: if the new version asks for permissions, network hosts or picture hosts the old one did not have, it is turned off and the admin sees them before turning it back on. The same happens when a signed plugin gets an update without a signature or with another signer, and it is then no longer trusted. Updates that add nothing keep running.
- **While it runs**: whether it is sandboxed or a plain process, its state and its latest log lines.
- **If it keeps crashing**: after 5 crashes in 10 minutes it is turned off and every admin gets a notification.
- **Every time it starts**: the panel checks the files on disk against the hashes from install and checks the signature again. If anything changed, it is turned off and admins are told why.
- **If Imperium revokes it**: the panel turns it off within a day, and admins get a notice with the reason. See [Getting verified](/docs/plugins-verified#revocations).

Every admin action on plugins is in the audit log, as described on [Plugins and themes](/docs/plugins#audit).

## Reporting a problem {#report}

If you find a way around any of this, report it privately. See the [security policy](https://github.com/imperiumhq/.github/blob/main/SECURITY.md).
