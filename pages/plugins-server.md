---
title: The backend
lede: "Give a plugin its own routes, database, scheduled jobs and event handlers, running beside the panel."
---

## What a backend can do {#what}

A plugin can ship a `server` module next to its client code. It runs on the panel host in its own Bun process, never inside the panel, and gives you:

- HTTP routes your pages call
- a private database schema and a key-value store
- scheduled jobs and panel events
- settings, including secrets
- panel calls, checked against your permissions
- outbound HTTP to the domains you list

Each part needs its permission in the manifest. If a permission is missing, the panel ignores that part of your plugin and logs a warning, or refuses the call.

## A full example {#example}

The manifest asks for what the code below uses:

```json title="imperium.json"
{
  "id": "acme.player-notes",
  "name": "Player notes",
  "version": "1.0.0",
  "kind": "plugin",
  "engine": ">=0.5.0-beta.2",
  "permissions": ["servers.read", "console.write", "storage", "routes", "jobs", "events", "network"],
  "network": ["hooks.example.net"],
  "server": "server.js",
  "settings": [
    { "key": "greeting", "type": "text", "label": "Greeting", "default": "Welcome back" },
    { "key": "webhook", "type": "secret", "label": "Webhook URL" }
  ]
}
```

```ts title="src/server.ts"
import { definePlugin } from '@imperiumpanel/sdk/server'

export default definePlugin({
  migrations: [
    'create table notes (id serial primary key, server text not null, player text not null, body text not null, author text not null, at timestamptz not null default now())',
    'create index on notes (server, player)',
  ],

  routes(r) {
    r.get('/notes', async (c) => {
      const rows = await c.db.query('select id, player, body, author, at from notes where server = $1 order by at desc limit 100', [c.query('server')])
      return c.json(rows)
    })

    r.post('/notes', async (c) => {
      const body = await c.req.json<{ server: string; player: string; text: string }>()
      if (!body.text?.trim()) return c.json({ error: { code: 'invalid', message: 'Write something first.' } }, 422)
      await c.panel.servers.get(body.server)
      await c.db.query('insert into notes (server, player, body, author) values ($1, $2, $3, $4)', [body.server, body.player, body.text.trim(), c.user!.username])
      return c.json({ ok: true }, 201)
    })

    r.post('/greet/:player', async (c) => {
      const greeting = await c.settings.get<string>('greeting')
      await c.panel.console.send(c.query('server')!, `say ${greeting}, ${c.param('player')}`)
      return c.json({ ok: true })
    })
  },

  jobs: [
    {
      id: 'cleanup',
      every: '1d',
      run: async (ctx) => {
        await ctx.db.query("delete from notes where at < now() - interval '180 days'")
        ctx.log.info('old notes removed')
      },
    },
  ],

  events: {
    'server.started': async (e, ctx) => {
      const webhook = await ctx.settings.get<string>('webhook')
      if (!webhook) return
      await ctx.fetch(webhook, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ content: `${e.name} is starting` }),
      })
    },
  },
})
```

Build it into one file, then pack it:

```sh title="Terminal"
bun build src/server.ts --outfile server.js --target bun --format esm
imperium-plugin pack .
```

The server module must be a single ES module with everything bundled in. There is no `node_modules` next to it when it runs.

## definePlugin {#define}

```ts
definePlugin({
  routes?: (r) => void,
  migrations?: string[],
  jobs?: { id: string; every: string; run: (ctx) => unknown }[],
  events?: { [event: string]: (payload, ctx) => unknown },
  schedule?: (run, ctx) => unknown,
  players?: { list, actions?, action? },
  start?: (ctx) => unknown,
})
```

`definePlugin` only returns what you give it, with types. Make it the module's default export.

`start` runs once each time the process starts, after your migrations. Like a job, it runs without a signed-in user.

## The context {#context}

Route handlers get `c`. Jobs, events and `start` get `ctx`. Both have:

- `plugin`: `{ id, version }`.
- `user`: `{ id, username, admin }` in routes, and `null` in jobs, events and `start`.
- `db`: your own database schema. Needs `storage`.
- `kv`: your own key-value store. Needs `storage`.
- `settings`: your settings, secrets included.
- `panel`: panel calls, checked against your permissions.
- `schedules`: per-server schedules your plugin keeps. Needs `jobs`.
- `fetch`: outbound HTTP through the panel. Needs `network`.
- `log`: `debug`, `info`, `warn` and `error`.

## Routes {#routes}

Needs `routes`. Your routes live under `/api/plugins/<id>/`, so a route registered as `/notes` answers at `/api/plugins/acme.player-notes/notes`.

```ts
routes(r) {
  r.get('/items/:item', (c) => c.json({ item: c.param('item'), page: c.query('page') }))
  r.post('/items', async (c) => c.json(await c.req.json(), 201))
  r.put('/items/:item', (c) => c.text('saved'))
  r.patch('/items/:item', (c) => c.body(null, 204))
  r.delete('/items/:item', (c) => c.json({ ok: true }))
  r.all('/files/*', (c) => c.json({ path: c.param('*') }))
}
```

What `c` has:

- `c.req.method`, `c.req.path`, `c.req.url` and `c.req.headers`: the request.
- `c.req.header(name)`: one header, with the name in any case.
- `c.req.json()`, `c.req.text()` and `c.req.bytes()`: the body.
- `c.param(name)` and `c.query(name)`: path and query values. `c.req.param` and `c.req.query` are the same.
- `c.json(value, status?, headers?)`: a JSON response.
- `c.text(value, status?, headers?)`: a plain text response.
- `c.body(value, status?, headers?)`: any body, or `null`.

Handlers can also return any `Response`. To send an error your client code can show, reply with `{ "error": { "code": "...", "message": "..." } }`, and `imperium.fetch` uses the message.

## Rules for routes {#route-rules}

- Only signed-in users reach your routes, so `c.user` is always set.
- Requests carry `accept`, `accept-language`, `content-type`, `user-agent`, `if-none-match`, `if-modified-since` and your own `x-` headers. Cookies and `authorization` never reach you.
- Request bodies are limited to 1 MB, and you have 30 seconds to answer.
- Keep replies your client reads with `imperium.fetch` under 1 MB. Bigger ones are refused in the browser with `too_big`.
- `set-cookie` and CORS headers from your response are dropped.
- Every response gets `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; sandbox` and `X-Content-Type-Options: nosniff`, so HTML you return can never run script on the panel's address. Return JSON and draw it in your client code.
- Each person can make 1200 requests a minute to each plugin.

## Database and migrations {#database}

Needs `storage`. Your plugin gets a Postgres schema called `plugin_<id>`, where dots become `_` and hyphens become `__`. So `acme.player-notes` gets `plugin_acme_player__notes`. It also gets its own database role that can only use that schema. Table names without a schema land in yours.

`migrations` is a list of SQL strings. Each one runs once, in order, inside a transaction, the first time the plugin starts with it. Add new steps to the end. Never change or remove a step that has shipped: it already ran on someone's panel and will not run again. A migration that fails turns the plugin off straight away, with the database error as the reason.

```ts
const rows = await ctx.db.query<{ id: number; body: string }>('select id, body from notes where player = $1', [player])
```

Always pass values as `$1`, `$2` parameters, never by joining strings.

- Up to 100 KB of SQL per query.
- Up to 1000 parameters per query.
- Up to 10,000 rows back per query.
- Up to 10 seconds per statement.

Your role cannot read panel tables or other plugins' schemas, and cannot create anything outside your own. Uninstalling the plugin drops the schema and the role.

## Key-value store {#kv}

Needs `storage`. For small values when a table is too much.

```ts
await ctx.kv.set('last-run', { at: Date.now(), count: 3 })
const last = await ctx.kv.get<{ at: number; count: number }>('last-run')
const all = await ctx.kv.list('last-')
await ctx.kv.delete('last-run')
```

`get` returns `null` for a missing key. `list(prefix)` returns up to 1000 `{ key, value }` pairs in key order. Keys are 1 to 200 characters. Values are any JSON under 64 KB. A plugin can keep up to 10,000 keys.

The backend's store is shared by the whole plugin. The browser's `imperium.storage` is a separate store, one per person.

## Settings and secrets {#settings}

Settings are declared in the manifest and edited by admins in **Admin, Plugins**.

```ts
const all = await ctx.settings.all()
const webhook = await ctx.settings.get<string>('webhook')
```

Unset settings come back as their `default`, or `null`. Settings are read fresh on every call, so a change applies right away, with no restart.

Secret settings are sealed in the database with the panel's key. Your backend gets them in clear text through `ctx.settings`. They never go to the browser: the client SDK does not get secret keys at all, and admin screens only see `{ set: true }` or `{ set: false }`. Never log a secret.

## Per-server data {#server-data}

`ctx.server` holds data that belongs to one server. Every call takes the server's short id, and fails with `plugin_scope` if the server is outside your `games` and `match`.

```ts
const game = await ctx.server.game('rust0001')
const all = await ctx.server.settings.all('rust0001')
const key = await ctx.server.settings.get<string>('rust0001', 'licenseKey')
await ctx.server.kv.set('rust0001', 'last-wipe', { at: Date.now() })
const last = await ctx.server.kv.get('rust0001', 'last-wipe')
const keys = await ctx.server.kv.list('rust0001', 'wipe-')
await ctx.server.kv.delete('rust0001', 'last-wipe')
```

- `game` needs `servers.read` and returns `{ server, game, inScope }`.
- `settings` reads the settings with `scope: "server"`, secrets in clear text.
- `kv` needs `storage`. Up to 1000 keys per server, values under 64 KB.

Deleting a server deletes its data.

## Jobs {#jobs}

Needs `jobs`.

```ts
jobs: [{ id: 'sync', every: '15m', run: async (ctx) => {} }]
```

```ts
jobs: [{ id: 'wipe', cron: '0 18 * * 4', timezone: 'Europe/Berlin', run: async (ctx) => {} }]
```

- `id`: lowercase letters, digits, `_` and `-`, up to 40 characters.
- `every`: a number and a unit, `s`, `m`, `h` or `d`, from `1m` to `30d`.
- `cron`: instead of `every`, the usual 5 parts (minute, hour, day of month, month, day of week), or `@hourly`, `@daily`, `@weekly`, `@monthly` or `@yearly`.
- `timezone`: only with `cron`, an IANA name like `Europe/Berlin`. Without it, cron runs in UTC.

Give each job either `every` or `cron`, not both. A plugin with an invalid schedule does not start. An `every` job first runs one interval after the plugin first starts. The panel checks for due jobs about once a minute, so timing is to the minute. A run may take up to 5 minutes. The last error is kept and shown to admins.

## Schedules {#schedules}

Needs `jobs`. Jobs run on one timetable for the whole plugin. Schedules belong to one server and are made while the plugin runs, for things like a weekly wipe an owner picks.

```ts
await c.schedules.set('rust0001', 'wipe', { cron: '0 18 * * 4', timezone: 'Europe/London', permission: 'files.write', payload: { type: 'map' } })
const one = await ctx.schedules.get('rust0001', 'wipe')
const all = await ctx.schedules.list()
await c.schedules.delete('rust0001', 'wipe')
```

```ts
definePlugin({
  schedule: async (run, ctx) => {
    if (run.key === 'wipe') await wipe(ctx, run.server, run.payload)
  },
})
```

- A key is 1 to 40 lowercase letters, digits, `.`, `-` or `_`. Setting the same key again changes that schedule.
- `cron` and `timezone` work as they do for jobs.
- A plugin keeps at most 20 schedules on one server, and only on servers in its scope.
- `payload` is any JSON up to 16 KB. It comes back in `run.payload`.
- `run` is `{ server, key, payload, createdBy, at }`. The handler runs as the plugin, like a job, for up to 5 minutes.

When a person makes a schedule from a route, the panel remembers who. Each time it is due, the panel checks that this person still has an account, is not suspended, can still reach the server, and still has `permission` there if you gave one. If not, the run is skipped, `lastStatus` becomes `skipped`, `lastError` says why, and the server's activity log records it. Schedules made in jobs, events or `start` have no person to check.

Pass the permission that matches what the schedule does, so a co-owner who loses access cannot keep a wipe running.

## Events {#events}

Needs `events`, plus the read permission for that event:

- `server.started`, also needs `servers.read`: someone starts a server from the panel and the node accepts it. The payload is `{ server, uuid, name, at }`.
- `server.stopped`, also needs `servers.read`: someone stops or kills a server from the panel. The payload is `{ server, uuid, name, signal, at }`, where `signal` is `stop` or `kill`.
- `server.installed`, also needs `servers.read`: a node reports an install or reinstall finished or failed. The payload is `{ server, uuid, name, ok, reinstall, error, at }`.
- `server.crashed`, also needs `servers.read`: a node reports a new crash. The payload is `{ server, uuid, name, report, file, reason, exitCode, oomKilled, at }`, where `report` is the crash report id.
- `backup.finished`, also needs `servers.read`: a backup finished or failed. With backup storage it fires once the copy there is confirmed, or with `ok: false` when sending is given up and only the node has it. The payload is `{ server, uuid, name, backup, backupName, ok, bytes, error, at }`.
- `user.created`, also needs `users.read`: someone registers, signs up with Discord, GitHub or Google, or an admin creates a user. The payload is `{ user, username, at }`.

A restart sends neither `server.started` nor `server.stopped`. `server` is the server's short id, the one used in panel addresses and panel calls. `at` is an ISO time. Handlers have 30 seconds. Events are delivered once, while your plugin is running, and are not replayed. Server events only reach plugins whose `games` and `match` fit that server.

## Panel calls {#panel}

Panel calls go through the same routes the panel itself uses, so every normal check still applies.

```ts
const servers = await c.panel.servers.list()
const server = await c.panel.servers.get('smp00001')
await c.panel.servers.power('smp00001', 'restart')
await c.panel.console.send('smp00001', 'say hello')
const { lines } = await c.panel.console.logs('smp00001', 50)
const listing = await c.panel.files.list('smp00001', '/plugins')
const file = await c.panel.files.read('smp00001', 'server.properties')
await c.panel.files.write('smp00001', 'motd.txt', 'Hello')
const players = await c.panel.players.list('smp00001')
const player = await c.panel.players.get('smp00001', 'Notch')
await c.panel.players.action('smp00001', 'Notch', { action: 'kick', reason: 'AFK' })
const users = await c.panel.users.list({ q: 'sam', limit: 20 })
const nodes = await c.panel.nodes.list()
const lists = await c.panel.call('players.lists', { server: 'smp00001' })
const status = await c.panel.game.query('rust0001')
const { output } = await c.panel.game.rcon('rust0001', { command: 'status' })
```

Each call needs a permission:

- `servers.list`, `servers.get`: `servers.read`.
- `servers.power`: `servers.power`.
- `console.logs`, `console.socket`: `console.read`.
- `console.send`: `console.write`.
- `files.list`, `files.read`, `files.readBytes`, `files.stat`, `files.search`: `files.read`.
- `files.write`, `files.writeBytes`, `files.mkdir`, `files.rename`, `files.copy`, `files.delete`, `files.compress`, `files.decompress`: `files.write`.
- `files.pull`: `files.write` and `network`.
- `files.task.start`, `files.task.get`, `files.task.wait`: `files.write`.
- `servers.startup.get`, `servers.variables.get`, `servers.variables.set`, `servers.startup.images`, `servers.startup.setImage`, `servers.setSoftware`: `servers.startup`.
- `servers.backups.create`, `servers.backups.list`, `servers.backups.get`, `servers.backups.wait`: `servers.backups`.
- `servers.content.export`: `servers.content`.
- `databases.list`: `databases.read`, and `databases.passwords` for passwords.
- `servers.reinstall`: `servers.reinstall`.
- `servers.waitFor`: `servers.read`.
- `players.list`, `players.get`, `players.lists`: `players.read`.
- `players.action`: `players.manage`.
- `users.list`: `users.read`.
- `nodes.list`: `nodes.read`.
- `game.query`: `servers.read`.
- `game.rcon`: `game.rcon`.

`console.socket` (a live console connection) and `players.lists` (ops and whitelist) are only available here, through `c.panel.call`, not in the browser.

Failed calls throw an error with a `code` and `message`, for example `plugin_permission` when your plugin lacks the permission, or `plugin_scope` for a server outside its scope.

## Files {#files}

```ts
const info = await c.panel.files.stat('rust0001', 'oxide/plugins/Kits.cs')
await c.panel.files.mkdir('rust0001', 'oxide/data')
await c.panel.files.rename('rust0001', 'old.cfg', 'cfg/server.cfg')
await c.panel.files.copy('rust0001', 'cfg/server.cfg')
await c.panel.files.delete('rust0001', ['logs/old.log'])
await c.panel.files.compress('rust0001', ['oxide'], { format: 'tar.gz' })
await c.panel.files.decompress('rust0001', 'oxide/pack.zip')
const hits = await c.panel.files.search('rust0001', 'Kits', { dir: 'oxide' })
await c.panel.files.writeBytes('rust0001', 'maps/custom.map', bytes)
const got = await c.panel.files.pull('rust0001', { url: 'https://umod.org/plugins/Kits.cs', dir: 'oxide/plugins', sha256: '...' })
```

- `stat` returns `null` for a missing path.
- `delete` moves files to the server's trash unless you pass `{ trash: false }`.
- `delete` works through the paths folder by folder. If a later folder fails, the error is `partly_deleted` and says what was removed and what was not tried.
- `readBytes(server, path, { offset, length })` returns `{ data, offset, length, size, end }` with `data` as a `Uint8Array`, at most 4 MB a read. Read a bigger file in parts until `end` is `true`.
- `writeBytes` takes a `Uint8Array`. One message to the panel is at most 8 MB, which leaves room for about 5.5 MB of data. Use `pull` for more.
- `pull` downloads a file on the node. The URL must be `https` with no user name or password, and its host must be in your manifest's `network` list. The panel checks this before the node sees the URL.
- Pass `sha256` or `sha512` as hex to `pull` so the node checks the file. A file that does not match is deleted and the call fails. `verified` is `true` only when a digest was checked.
- `pull` follows up to 5 redirects on the panel first. Every hop must be `https`, public and in your `network` list. Once `github.com` or `api.github.com` is allowed, GitHub's download hosts (`objects.githubusercontent.com`, `release-assets.githubusercontent.com` and `codeload.github.com`) are allowed right after them.
- The node gets the final address and your digest. The result is `{ path, bytes, verified, url, redirects }`, where `url` is the address the node downloaded.

## File tasks {#tasks}

```ts
const t = await c.panel.files.tasks.start('rust0001', { kind: 'pull', url: 'https://cdn.example.net/map.zip', dir: 'maps' })
const now = await c.panel.files.tasks.get('rust0001', t.id)
const end = await c.panel.files.tasks.wait('rust0001', t.id, 240_000)
```

`pull`, `compress` and `decompress` wait for the node for up to an hour. A route has 30 seconds and a job 5 minutes, so for big files start the work as a task, keep its `id`, and ask again from a later request or job. `kind` is `pull`, `compress` or `decompress`, with the same options as the plain call. A task is `{ id, kind, state, result, error }`, and `state` is `running`, `done` or `failed`. Work that is over at once comes back `done` with an empty `id`. The node keeps a finished task for an hour and forgets them all when it restarts. One server can have 8 tasks running.

## Backups {#backups}

```ts
const b = await c.panel.servers.backups.create('rust0001', { name: 'Before the wipe', ignored: ['logs'] })
const { backup, finished } = await c.panel.servers.backups.wait('rust0001', b.id, 240_000)
const all = await c.panel.servers.backups.list('rust0001')
```

These need `servers.backups` and use the panel's own backups, so they show on the Backups page and count towards the server's limit. `create` answers within a few seconds, often while the backup is still being made. A backup is `{ id, name, bytes, ok, locked, error, createdAt, completedAt }`: `ok` is `null` while it runs, then `true` or `false`. `offsite` is `true` once a copy is confirmed in the panel's backup storage; until then `ok` only means the node has it. `wait` returns `{ backup, finished }` and waits 10 minutes unless you pass another time, up to an hour. The `backup.finished` event fires too. A full server answers 409, and so does one that is busy with a [long job](#busy). Plugins cannot restore, delete or download backups.

## Busy servers {#busy}

Only one long job runs on a server at a time: a reinstall, a game switch, a version change, a modpack install, a restore or a move to another node. While one runs, `servers.reinstall`, `servers.backups.create`, `servers.setSoftware`, `files.tasks.start`, every call that changes files, and `servers.power` with `start` or `restart` answer 409 with a message that says what is running. While the install script runs you can still write files and call `servers.setSoftware`, but not start file tasks. Catch the 409 and try again later, or wait with `servers.waitFor(server, 'installed')`.

## Startup and reinstall {#startup}

```ts
const s = await c.panel.servers.startup.get('rust0001')
const vars = await c.panel.servers.variables.get('rust0001')
await c.panel.servers.variables.set('rust0001', { WORLD_SIZE: '4000' })
await c.panel.servers.reinstall('rust0001')
const r = await c.panel.servers.waitFor('rust0001', 'running', 120_000)
```

`startup.get` also returns `install: { image, entrypoint, script, readOnly }`, the template's install script. Plugins can read it but not change it.

`variables.set` only changes variables the owner may edit. Variables that are hidden or locked for owners also need `servers.startup.admin`, and even then only work in jobs, events and `start`, or in a route used by an admin.

`waitFor` waits for `running`, `offline`, `starting`, `stopping` or `installed`, for up to 5 minutes, and returns `{ state, reached }`. It stops early if an install fails.

## Images and software {#images}

```ts
const { image, images, listed } = await c.panel.servers.startup.images('smp00001')
await c.panel.servers.startup.setImage('smp00001', 'Java 21')
await c.panel.servers.setSoftware('smp00001', { software: 'paper', version: '1.21.4' })
```

`images` lists what the server's template offers, for example one image per Java version, and `listed` says whether the current one is on that list. `setImage` takes an image or its label, and the server uses it from its next start. An image outside the list needs `servers.startup.admin`, and an admin when a person is using the plugin.

`setSoftware` tells the panel what your plugin installed, so the server card and the version show it. It only changes what is shown. It fails with `wrong_game` when the name would make the panel treat the server as another game. All of these need `servers.startup`, and the person needs to be allowed to change startup settings.

## Databases {#databases}

```ts
const { items } = await c.panel.databases.list('fivem001')
```

`items` holds `{ id, name, username, host, port, password }`. This needs `databases.read`. `password` is `null` unless your plugin also has `databases.passwords` and the person may see database passwords on that server. Never log it or send it to the browser when it is not needed there.

## Taking over the content list {#content}

```ts
const { items, closesAt } = await c.panel.servers.content.export('rust0001')
```

The panel keeps a list of the plugins, mods and resources it installed. A plugin that takes this over for its game can read that list once per server, with `servers.content`. The manifest must name the game in `games`; `match` alone is not enough. Items hold `id`, `kind`, `source`, `projectId`, `versionId`, `versionName`, `name`, `path`, `world`, `enabled`, `sort`, `sha512`, `files`, `dependsOn` and `installedAt`. The first read starts one hour in which you can read again, in case your import fails halfway. After that it fails with `already_exported`. The panel's own list is not changed.

## Game query and RCON {#game}

```ts
const q = await ctx.panel.game.query('rust0001', { protocol: 'source', port: 28016 })
const r = await ctx.panel.game.rcon('rust0001', { command: 'say Wipe in 10 minutes' })
```

`game.query` asks the node to query the game, like the panel's own status card. `protocol` is `minecraft`, `bedrock`, `source`, `cfx` or `tcp`, and `port` must be one of the server's own ports.

`game.rcon` needs the `game.rcon` permission and an [RCON profile](/docs/plugins-manifest#rcon) in the manifest. The panel reads the port and password from the server's startup variables, signs in, runs one command and returns `{ output, truncated, protocol }`. Your plugin never sees the password.

- Protocols: `source`, `webrcon` (Rust), `telnet` (7 Days to Die, Unturned) and `battleye` (DayZ, Arma).
- The panel only connects to the server's own ports, and the caller also needs the `console.send` server permission, except inside a [player provider](#players).
- 5 seconds to connect, 10 seconds in all, 1000 characters per command, 64 KB of output.
- At most 120 commands a minute per server, and 8 at once per plugin.
- Every command is written to the server's activity log.

Games that keep the RCON password in a config file instead of a startup variable are not supported yet.

## Who a call runs as {#runs-as}

- **In a route**, as the signed-in user. A plugin can never do more than that person. Someone who cannot see a server gets "not found", and a non-admin calling `users.list` gets "forbidden".
- **In jobs, events and start**, as the plugin itself. This identity has exactly the plugin's granted permissions and only reaches the servers in its scope. It does not borrow any admin's access, so it keeps working when the admin who turned the plugin on leaves, and it can never do more than its grants.

The activity log shows the plugin's id as the actor for background calls. `console.send` works in the background too, with `console.write`, only on servers in scope. A live console connection is only available in routes.

Plugins without `jobs` or `events` cannot make calls outside a route at all.

## Outbound HTTP {#fetch}

Needs `network`, and every domain you call listed in the manifest's `network`. `*.example.net` covers the subdomains of `example.net`, but not `example.net` itself.

```ts
const res = await ctx.fetch('https://api.example.net/v1/status', { method: 'GET', headers: { accept: 'application/json' } })
const data = await res.json()
```

`ctx.fetch(url, { method, headers, body })` returns a normal `Response`. The panel makes the request for you:

- Only `http` and `https`, only listed domains, and never private or local addresses. A trusted plugin may reach any public domain, but still needs `network`.
- Methods are `GET`, `HEAD`, `POST`, `PUT`, `PATCH` and `DELETE`.
- The body can be up to 1 MB, as a string or `Uint8Array`. The response can be up to 5 MB. The whole request has 15 seconds.
- `GET` and `HEAD` follow up to 5 redirects. Every hop passes the same checks as the first address, GitHub's download hosts are allowed after an allowed GitHub origin as for `files.pull`, a redirect may not go from `https` to `http`, and `authorization` is dropped once the host changes. `res.url` is the final address.
- Pass `redirect: 'manual'` to get the 3xx response instead. Other methods never follow redirects.
- `cookie` and `host` headers you set are dropped, and so is `set-cookie` on the way back.

The global `fetch`, `WebSocket` and Bun's socket APIs are switched off for sandboxed plugins. Use `ctx.fetch`.

## Player providers {#players}

Needs `players.read`, and `players.manage` for actions. A plugin can answer the core **Players** page and the `players.*` calls for servers in its scope, for games the panel cannot query well on its own.

```ts
definePlugin({
  players: {
    list: async (server, ctx) => {
      const { output } = await ctx.panel.game.rcon(server, { command: 'playerlist' })
      return parse(output).map((p) => ({ name: p.name, id: p.steamId, ping: p.ping, identifiers: { steam: p.steamId } }))
    },
    actions: ['kick', 'ban', 'message'],
    action: async (server, input, ctx) => {
      await ctx.panel.game.rcon(server, { command: `kick ${input.player.identifiers.steam}` })
      return { command: 'kick' }
    },
  },
})
```

- `list` returns up to 1000 players as `{ name, id?, ping?, time?, x?, y?, z?, world?, identifiers? }`. `x` and `z` put them on the live map.
- `action` gets `{ action, player, reason?, text?, duration? }`, where `player` is `{ name, gameId, identifiers }`. Return `{ command }` to record what ran.
- Only the actions you list in `actions` come to you. The rest use the panel's built-in commands.
- An input has `key`, `label`, `type`, and optionally `required`, `placeholder`, `min` and `max` for numbers, and `options` for a select. One action can have 8.
- Types are `text`, `number`, `toggle`, `select`, `player` and `destination`. They arrive in `input.inputs`. A `player` is `{ name, gameId, identifiers }`, and a `destination` is `{ x, y?, z }` or `{ player }`.
- `input.target` holds the destination picked in the panel's own teleport dialog, in the same shape, with or without inputs. `duration` is in minutes.
- Action names must be ones the panel knows, such as `kick`, `ban`, `message`, `teleport`, `freeze` or `revive`.
- The panel still writes actions, bans and warnings to its own history, so bans and notes work as usual.
- Calls run as the person using the page and have 10 seconds. If `list` fails, the panel falls back to its own query.
- Your own `players.*` calls inside the provider skip it, so they reach the panel's built-in data.

An action can ask for typed inputs. The panel shows the fields, checks them and hands you clean values:

```ts
actions: ['kick', {
  id: 'teleport',
  inputs: [
    { key: 'to', label: 'Destination', type: 'destination', required: true },
    { key: 'freeze', label: 'Freeze them there', type: 'toggle' },
  ],
}],
```

Inside a provider, `console.send` and `game.rcon` need the player permission that matches what the person is doing, not `console.send`. Reading the list needs `players.read`, a kick needs `players.kick`, a teleport needs `map.teleport`, and so on. This way a moderator without console access can still use the Players page. It holds only for the server the call is about and only until your handler returns, and your plugin still needs `console.write` or `game.rcon`. Everywhere else both keep asking for `console.send`, because there the command could be anything. Build commands from the checked input only, and never pass a person's text on as a command of its own.

For FiveM, send `identifiers.license`. The panel then keys players by their licence instead of their name, so two people with one name stay apart and a new name keeps its history. An older row under the name moves over when a licence, Discord, Steam or Cfx id proves it is the same person, or when the row has no ids at all and no notes, bans or actions. In every other case it stays as it is.

## Logging {#logging}

```ts
ctx.log.info('synced', { servers: 4 })
ctx.log.warn('rate limited, trying later')
ctx.log.error(err)
```

`console.log` and friends work too and end up in the same place. Admins see the latest lines on the plugin's page in **Admin, Plugins**.

## Limits and crashes {#limits}

- Start up: 20 seconds to load your module.
- Route answer: 30 seconds.
- Event handler: 30 seconds.
- Job run: 5 minutes.
- Schedule run: 5 minutes.
- Player provider call: 10 seconds.
- Calls waiting at once: 256.
- One message to or from the panel: 8 MB.

If the process exits or crashes, the panel restarts it after 1 second, then 2, 4, 8 and so on, up to a minute. After 5 crashes within 10 minutes the panel turns the plugin off, tells every admin and writes it to the audit log. An admin turns it back on after reading the logs. Requests that were waiting when the process died get a 503.
