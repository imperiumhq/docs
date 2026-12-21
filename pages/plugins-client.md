---
title: The browser API
lede: "Everything a plugin does in the browser goes through one object: imperium."
---

## How your client file runs {#how}

```ts title="src/client.ts"
import { imperium } from '@imperiumpanel/sdk'

imperium.sidebar.add({ id: 'notes', label: 'Notes', icon: 'note', area: 'server', after: 'Players', page: 'notes' })
```

The `client` file in your manifest runs when the panel loads. It registers things: sidebar items, pages, cards and so on. The panel shows them in the right place and calls your code back when it needs to draw them.

Every call that touches panel data is checked against your plugin's permissions by the API, and runs as the signed-in user. If a call is not allowed, the promise rejects. You never get a quiet empty result.

## Sandboxed and trusted {#sandbox}

A plugin runs in one of two ways. The API is the same in both.

**Sandboxed** is the default. Your file is loaded into hidden frames on an opaque origin, with a strict Content Security Policy:

- One background frame runs your file once, so your `add` calls register things and your `run` handlers have somewhere to live.
- Every page, card and settings section you draw gets its own visible frame, which runs your file again and calls only the matching `render`.

So register everything at the top level, the same way every time, and keep page state inside `render`. Two frames do not share variables. Use [storage](#storage) or your own routes when they need to agree on something.

Inside the sandbox you cannot reach the network directly, read cookies, touch the panel's page or see other plugins. `imperium.fetch` is how you talk to your backend. Your bundle must be a single ES module file, because there is nothing to load extra chunks from. `bun build --format esm` without `--splitting` does this.

**Trusted** plugins load into the panel itself as an ES module. An admin turns this on per plugin, after a warning that the plugin can do anything they can. A trusted plugin gets the same object plus [imperium.vue](#vue). Permissions still apply to every call that reaches the API.

```ts
if (imperium.plugin.trusted) imperium.toast('Running inside the panel')
```

`imperium.plugin` also has `id`, `name` and `version`.

## Areas and slots {#areas}

There are three areas. Each needs its permission in the manifest:

- `server`: inside a server, in the sidebar, pages and server settings. Needs `ui.server`.
- `admin`: in Admin, its sidebar, pages and **Admin, Settings**. Needs `ui.admin`.
- `account`: in Account, its menu and sections. Needs `ui.account`.

Cards, called widgets, go into slots:

- `server.overview`: the server's Overview page, next to the built-in cards.
- `server.header`: under the server header, on every server page.
- `server.console.side`: next to the console.
- `admin.overview`: the Admin overview.
- `account.settings`: Account, under Profile.

Actions go into `player.menu`, the menu on each row of the Players page.

## Placing things next to built-ins {#placing}

The panel adds its own items through the same registries plugins use. Pass `before` or `after` with the id or label of something already there. Matching ignores case. These are the built-ins you can place next to:

- Server sidebar: `Overview`, `Console`, `Files`, `Content`, `Players`, `Map`, `Performance`, `Tools`, `Backups`, `Automation`, `Usage`, `Settings`, `Activity`.
- Server sidebar groups: `server`, `manage`.
- Admin sidebar: `nodes`, `locations`, `databases`, `mounts`, `storage`, `servers`, `templates`, `store`, `import`, `users`, `roles`, `settings`, `domains`, `integrations`, `api`, `announcements`, `updates`, `plugins`, `themes`, `audit`, `license`.
- Admin sidebar groups: `overview`, `infra`, `servers`, `people`, `platform`.
- `server.overview` cards: `stats`, `performance`, `activity`.
- `player.menu`: `op`, `whitelist`, `uuid`, `kick`, `ban`.
- Server settings sections: `General`, `Minecraft`, `FiveM`, `Steam`, `Game`, `Startup`, `Network`, `Databases`, `People`, `SFTP`, `GitHub`, `Split`, `Import`, `Danger zone`.
- Account sections: `profile`, `security`, `api`, `ssh`, `connections`, `notifications`, `appearance`, `activity`.

If the anchor is missing, for example a game that hides that page, your item goes at the end. With no `before` or `after` it goes at the end too. Player actions with neither go just before `ban`.

Every `add` returns a function that removes what it added:

```ts
const off = imperium.palette.add({ id: 'hello', label: 'Say hello', run: () => imperium.toast('Hello') })
off()
```

Ids only need to be unique inside your plugin. The panel keeps each plugin's ids apart, so `notes` in yours never clashes with `notes` in another. Use lowercase letters, numbers and dashes.

## Sidebar {#sidebar}

```ts
imperium.sidebar.add({ id: 'notes', label: 'Notes', icon: 'note', area: 'server', after: 'Players', page: 'notes' })
```

- `id`: your id for the item.
- `label`: up to 40 characters.
- `icon`: an icon name, see below.
- `area`: `server`, `admin` or `account`.
- `group`: a sidebar group id. Without it, the item joins its anchor's group.
- `before`, `after`: where to put it.
- `page`: one of your page ids. The item opens that page.
- `href`: an `https://` link to open instead. Use `page` or `href`, not both.

Icons come from the panel's own set, so they follow the icon style the person picked in Customize. Use names like `players`, `console`, `files`, `backups`, `settings`, `activity`, `shield`, `key`, `bell`, `star`, `edit`, `trash`, `network` and `docs`. A few aliases work too: `note`, `notes`, `pencil`, `user`, `person`, `chart`, `gear`, `cog`, `bolt`, `globe`, `book` and `heart`. Anything else shows a plug.

## Pages {#pages}

```ts
imperium.pages.add({
  id: 'notes',
  area: 'server',
  title: 'Player notes',
  icon: 'note',
  render: (root, ctx) => {
    root.append(Object.assign(document.createElement('h1'), { textContent: `Notes for ${ctx.server?.name}` }))
  },
})
```

A page fills the content area. On `server` pages the server header stays on top. `render` gets `root`, an empty element to draw into, and `ctx`:

```ts
type RenderContext = {
  plugin: string
  area: 'server' | 'admin' | 'account'
  server: { id: string; name: string; game: string } | null
  target: string
  params: Record<string, string>
}
```

`params` are the ones passed to [imperium.nav.go](#navigation). They last while the panel is open, not across a full reload, so treat them as a hint and fall back to something sensible.

`render` may be async, and may return a cleanup function. In a sandbox the frame is thrown away when the person leaves, so cleanup matters most for trusted plugins.

`admin` pages show under Admin and need a full admin. `account` pages show as a section in Account once a sidebar item with `area: 'account'` and `page` points at them.

## Widgets {#widgets}

```ts
imperium.widgets.add({
  id: 'recent',
  slot: 'server.overview',
  title: 'Recent notes',
  size: 'full',
  after: 'performance',
  render: async (root, ctx) => {
    root.textContent = `Open on ${ctx.server?.name}`
  },
})
```

- `slot`: one of the [slots](#areas).
- `title`: the card's heading. Leave it out to draw your own.
- `size`: `full` or `half`. Two half cards sit side by side on wide screens.
- `before`, `after`: order among the slot's cards.
- `render`: the same as for pages.

The panel draws the card around your widget, so do not add your own border or background at the top level.

A widget with nothing to show can hide its card:

```ts
if (!notes.length) imperium.frame.hide()
else imperium.frame.show()
```

A sandboxed widget whose content is 0 pixels tall is hidden the same way, and so is a trusted widget whose root element is. The card comes back once it has height again, or when you call `show()`. `frame.hide()` only affects widgets. In trusted code, use the 0 height instead.

## Actions {#actions}

```ts
imperium.actions.add({
  id: 'note-player',
  where: 'player.menu',
  label: 'Add note',
  icon: 'note',
  after: 'uuid',
  run: (ctx) => imperium.nav.go('notes', ctx.player ? { player: ctx.player.name } : undefined),
})
```

`run` gets this context:

```ts
type ActionContext = {
  plugin: string
  server: { id: string; name: string; game: string } | null
  player: { name: string; id: string | null; online: boolean } | null
}
```

Set `danger: true` to show the item in red. In a sandbox `run` has 10 seconds. If it throws, the person sees a toast with your message.

## Palette {#palette}

```ts
imperium.palette.add({ id: 'open-notes', label: 'Open player notes', hint: 'Notes', icon: 'note', run: () => imperium.nav.go('notes') })
```

Adds a command to the command palette (Ctrl K or Cmd K), under your plugin's name. Needs at least one `ui.*` permission.

## Settings {#settings}

Admins set your manifest's `settings` in **Admin, Plugins**. Read the ones that are not secret with:

```ts
const values = await imperium.settings.values()
```

Secret settings never reach the browser. Read them in your [backend](/docs/plugins-server#settings).

You can also add a section to a settings page:

```ts
imperium.settings.section({
  id: 'notes',
  area: 'server',
  title: 'Notes',
  icon: 'note',
  before: 'Danger zone',
  render: (root) => {
    root.textContent = 'Your settings here'
  },
})
```

With `area: 'server'` it shows on the server's **Settings** page, with `admin` in **Admin, Settings**, and with `account` in Account. For a choice that belongs to one person, save it with [storage](#storage), which is per user.

## Navigation {#navigation}

```ts
await imperium.nav.go('notes', { player: 'Notch' })
await imperium.nav.go('Console')
const where = await imperium.nav.current()
```

`go` opens one of your own pages by id, in whichever area you registered it, or a built-in server page by name. Anything else rejects with `not_found`.

`current()` returns `{ area, page, server }`, where `area` can also be `home`.

## Servers {#servers}

Needs `servers.read`. Power needs `servers.power`.

```ts
const open = await imperium.server.current()
const all = await imperium.server.list()
const one = await imperium.server.get('srv1')
await imperium.server.power('restart')
await imperium.server.power('start', 'srv2')
```

`current()` is `null` outside a server. Servers look like this:

```ts
type ServerInfo = {
  id: string
  name: string
  game: string
  software: string
  version: string
  power: 'running' | 'starting' | 'stopping' | 'offline'
  status: string
  players: number
  slots: number
  address: string
  node: string
}
```

`power` is the live state from the node, or `offline` when the node cannot be reached. `players` is always `0` here: call `players.list` for who is online. The power signals are `start`, `stop`, `restart` and `kill`.

Every method that takes a server as its last argument uses the open server when you leave it out.

## Scope, startup and server settings {#server-extras}

```ts
const { game, inScope } = await imperium.server.scope()
const startup = await imperium.server.startup()
const vars = await imperium.server.variables.get()
await imperium.server.variables.set({ WORLD_SIZE: '4000' })
await imperium.server.reinstall()
const mine = await imperium.server.settings.get()
await imperium.server.settings.set({ wipeDay: 'friday' })
```

- `scope(server?)`: no permission. Returns the server's game and whether your plugin applies to it.
- `startup(server?)`, `variables.get(server?)`, `variables.set(values, server?)`: need `servers.startup`.
- `reinstall(server?)`: needs `servers.reinstall`.
- `settings.get(server?)`: the person must be able to see the server.
- `settings.set(values, server?)`: the person must own the server or be an admin.

Server pages, widgets, sidebar items and actions of a plugin with `games` or `match` are hidden on servers outside its scope, so you rarely need `scope`. In the browser, `variables.set` only changes variables the person may edit. `settings` only covers settings with `scope: "server"`. Secrets come back as `{ set: true }` or `{ set: false }`. Set one by passing the new text, or `null` to clear it.

```ts
const b = await imperium.server.backups.create({ name: 'Before the wipe' })
const { backup, finished } = await imperium.server.backups.wait(b.id)
const { images, image } = await imperium.server.images()
await imperium.server.setImage('Java 21')
await imperium.server.setSoftware({ software: 'paper', version: '1.21.4' })
const databases = await imperium.server.databases()
```

- `images`, `setImage` and `setSoftware` need `servers.startup`.
- `backups.create`, `backups.list`, `backups.get` and `backups.wait` need `servers.backups`.
- `databases` needs `databases.read`, and `databases.passwords` for passwords.

These work like the backend calls, see [Backups](/docs/plugins-server#backups), [Images and software](/docs/plugins-server#images) and [Databases](/docs/plugins-server#databases). The person using the page needs the matching right on the server.

## Console {#console}

```ts
const off = imperium.console.onLine((line) => {
  if (line.level === 'ERROR') imperium.toast({ text: 'Something broke', body: line.text, tone: 'bad' })
})
await imperium.console.send('say Restarting in 5 minutes')
const last = await imperium.console.logs(100)
```

- `onLine(fn)`: needs `console.read`.
- `logs(lines?, server?)`: needs `console.read`.
- `send(command, server?)`: needs `console.write`.

`onLine` follows the open server. The panel already holds a live connection to it and passes lines on, so your plugin does not open a second one. Lines look like `{ t, text, level }`, with `level` one of `INFO`, `WARN`, `ERROR` or `CMD`. To read another server, use `logs`.

## Files {#files}

```ts
const entries = await imperium.files.list('plugins')
const text = await imperium.files.read('server.properties')
await imperium.files.write('motd.txt', 'Welcome back')
```

`list` and `read` need `files.read`. `write` needs `files.write`. Entries have `name`, `directory`, `size` and `modified`.

```ts
const info = await imperium.files.stat('oxide/plugins/Kits.cs')
const hits = await imperium.files.search('Kits', { dir: 'oxide' })
await imperium.files.mkdir('oxide/data')
await imperium.files.rename('a.cfg', 'cfg/a.cfg')
const copy = await imperium.files.copy('cfg/a.cfg')
await imperium.files.delete(['logs/old.log'])
const archive = await imperium.files.compress(['oxide'], { format: 'zip' })
await imperium.files.decompress('oxide/pack.zip')
await imperium.files.writeBytes('maps/custom.map', bytes)
const got = await imperium.files.pull({ url: 'https://umod.org/plugins/Kits.cs', dir: 'oxide/plugins', sha256: '...' })
```

- `stat` and `search` need `files.read`. The rest need `files.write`.
- `stat` returns `null` for a missing path.
- `delete` moves files to the trash unless you pass `{ trash: false }`.
- `writeBytes` takes a `Uint8Array` or base64 text.
- `pull` also needs `network`. The URL must be `https` and its host must be in your manifest's `network` list. Pass a `sha256` or `sha512` hex digest when you can.
- `readBytes(path, { offset, length })` returns `{ data, offset, length, size, end }` with `data` as a `Uint8Array`. One read is at most 4 MB, so read a bigger file in parts until `end` is `true`. It needs `files.read`, and the person needs to be allowed to open files.
- `pull`, `compress` and `decompress` wait for the node for up to an hour, so large files work.
- A `pull` that does not match its digest fails and the file is deleted. `verified` is `true` only when the node checked a digest.
- One message from the browser is at most 1 MB, so `writeBytes` fits about 700 KB there. Write bigger files from your backend, or use `pull`.

## Players {#players}

```ts
const players = await imperium.players.list()
const notch = await imperium.players.get('Notch')
await imperium.players.kick('Notch', 'Back in a minute')
await imperium.players.ban('Griefer', { reason: 'Griefing spawn', duration: 1440 })
await imperium.players.action('Notch', 'message', { text: 'Hi from the panel' })
```

`list` and `get` need `players.read`. `kick`, `ban` and `action` need `players.manage`. `duration` is in minutes, up to 525600, which is a year. Leave it out for a ban without an end.

`action` takes `kick`, `ban`, `unban`, `warn`, `op`, `deop`, `whitelist`, `unwhitelist`, `message`, `teleport`, or another action the game supports. `target` is where a teleport goes: `'10,64,-20'`, `{ x, y, z }`, `'player:<id>'` or `'place:<id>'`. `inputs` holds the typed inputs a [player provider](/docs/plugins-server#players) asks for.

## Users and nodes {#users}

For admin plugins:

```ts
const page = await imperium.users.list({ q: 'mara', limit: 20 })
const nodes = await imperium.nodes.list()
```

These need `users.read` and `nodes.read`. The person only sees what their own role allows. `users.list` returns `{ items, next }`, where `next` is a cursor for the next page.

## Events {#events}

```ts
const off = imperium.events.on('server.started', (data) => {
  imperium.toast('The server is up')
})
```

- `server.started`: the open server finishes starting. Needs `servers.read`.
- `server.stopped`: the open server stops. Needs `servers.read`.
- `player.joined`: someone joins the open server. Needs `players.read`.
- `player.left`: someone leaves the open server. Needs `players.read`.
- `nav.changed`: the person moves to another page. Needs nothing.
- `theme.changed`: light or dark mode, or the theme, changes. Needs nothing.

These are what the browser sees while the panel is open. For anything that must not be missed, like a backup finishing at 3am, handle the event in your [backend](/docs/plugins-server#events), which hears every event whether anyone is looking or not.

## Storage {#storage}

Needs `storage`. Each plugin gets its own key-value store, and in the browser it is per user: one person's values never reach another.

```ts
await imperium.storage.set('confirmDelete', false)
const ask = (await imperium.storage.get<boolean>('confirmDelete')) ?? true
const all = await imperium.storage.list('draft:')
await imperium.storage.delete('confirmDelete')
```

`get` returns `null` for a key that was never set. Values are anything JSON can hold. For data the whole team shares, write a route and keep it in your database.

## Your own routes {#routes}

Needs `routes`. Your backend's routes live under `/api/plugins/<id>/`. Call them by path:

```ts
const notes = await imperium.fetch<Note[]>('/notes', { query: { server: 'srv1' } })
await imperium.fetch('/notes', { method: 'POST', body: { server: 'srv1', player: 'Notch', body: 'Nice build' } })
await imperium.fetch('/notes/12', { method: 'DELETE' })
```

The panel makes the request with the person's session, so your route knows who is asking. `body` is sent as JSON. `method` is `GET`, `POST`, `PUT`, `PATCH` or `DELETE`.

`fetch` throws when the status is not 2xx. The error's message comes from `{ "error": { "message": "..." } }` in the response if you send that shape, and the error has `status` and `body` on it. To handle statuses yourself, use `request`, which never throws on a status:

```ts
const res = await imperium.request('/notes/12')
if (res.status === 404) imperium.toast('That note is gone')
```

`res` is `{ status, ok, type, body }`. JSON arrives parsed and text arrives as a string.

Paths cannot leave your plugin's prefix. `..`, full URLs, `rpc` and `asset/` are refused with `bad_path`. Other methods are refused with `bad_method`. A reply over 1 MB is refused with `too_big`.

## Toasts and dialogs {#toasts}

```ts
imperium.toast('Saved')
imperium.toast({ text: 'Could not save', body: 'The server did not answer.', tone: 'bad' })

const sure = await imperium.dialog.confirm({
  title: 'Delete the note on Notch?',
  body: 'Nobody can get it back.',
  confirm: 'Delete',
  danger: true,
})
```

Ask for a line of text with `prompt`:

```ts
const name = await imperium.dialog.prompt({
  title: 'Rename the kit',
  label: 'Name',
  value: kit.name,
  required: true,
  maxLength: 32,
  pattern: '[A-Za-z0-9 _-]+',
  patternHint: 'Letters, digits, spaces, _ and -.',
})
if (name !== null) await save(name)
```

- `prompt` resolves to the text, or `null` when the person cancels.
- The panel checks `required`, `minLength`, `maxLength` (up to 2000) and `pattern` (up to 200 characters, matched against the whole value) before the person can confirm, and shows `patternHint` under the field.
- `secret: true` masks the input, for a password or token.
- `multiline: true` gives a larger box.
- One dialog per plugin can be open at a time.

`tone` is `good`, `bad` or `info`. The panel draws toasts and dialogs, so they look native and sit above everything, even from inside a small card's frame. A dialog always names your plugin, so the person knows who is asking.

## Links {#links}

```ts
button.addEventListener('click', () => imperium.openLink('https://github.com/acme/mod'))
```

`openLink` asks the panel to open an `http` or `https` address in a new tab, because sandboxed frames cannot open tabs themselves. It needs no permission and only works right after a click. An `https` address on a host in your manifest (`network`, `images` or `homepage`) opens at once when the click was inside your frame. For anything else, and for calls from the background such as an action or a palette entry, the panel shows the full address first and the person opens it from there. It resolves to `true` when the link was opened and `false` when the person cancelled. Links outside a click fail with `no_click`.

## Pictures from other sites {#images}

```ts
const src = await imperium.images.url('https://avatars.steamstatic.com/abc_full.jpg')
const list = await imperium.images.urls(players.map((p) => p.avatar))
```

Sandboxed frames cannot load pictures from the internet. List the hosts in the manifest's [images](/docs/plugins-manifest#images) field, then ask for proxied addresses. `urls` takes up to 100 at a time and returns `null` for any it cannot proxy. The addresses work for about an hour.

## Game query and RCON {#game}

```ts
const q = await imperium.game.query()
const r = await imperium.game.rcon('status')
```

- `query(opts?, server?)` needs `servers.read`. `opts` can name a `protocol` and one of the server's `port`s.
- `rcon(command, server?)` needs `game.rcon` and an [RCON profile](/docs/plugins-manifest#rcon), and the person needs `console.send` on the server.
- Both use the open server unless you pass one. See [the backend docs](/docs/plugins-server#game) for the limits.

## Theme tokens {#tokens}

```ts
const t = imperium.theme.tokens()
const off = imperium.theme.onChange((t) => chart.recolor(t.colors.accent))
```

```ts
type Tokens = {
  mode: 'light' | 'dark'
  colors: Record<'accent' | 'accent-deep' | 'accent-tint' | 'bg' | 'surface' | 'inset' | 'well' | 'line' | 'edge' | 'ink' | 'ink-2' | 'ink-3' | 'good' | 'warn' | 'bad', string>
  radius: { control: number; card: number; inner: number; small: number }
  font: { sans: string; mono: string }
}
```

In a sandbox the same values are on the frame's root as CSS variables, and they update live:

- `--imp-accent`, `--imp-accent-deep`, `--imp-accent-tint`: the accent.
- `--imp-bg`, `--imp-surface`, `--imp-inset`, `--imp-well`: backgrounds, from the page down to the deepest well.
- `--imp-line`, `--imp-edge`: borders.
- `--imp-ink`, `--imp-ink-2`, `--imp-ink-3`: text, from strongest to faintest.
- `--imp-good`, `--imp-warn`, `--imp-bad`: status colors.
- `--imp-r-ctl`, `--imp-r-card`, `--imp-r-inner`, `--imp-r-sm`: corner radii.
- `--imp-font`, `--imp-mono`: fonts.

The root also has `data-mode="light"` or `data-mode="dark"`. [The UI kit](/docs/plugins-ui) has ready-made styles that use all of these.

## imperium.vue {#vue}

Only for trusted plugins. In a sandbox `imperium.vue` is `undefined`.

```ts
import { imperium } from '@imperiumpanel/sdk'

const vue = imperium.vue
if (vue) {
  const { defineComponent, h, ref } = vue.lib as typeof import('vue')
  const Counter = defineComponent({
    props: { ctx: Object },
    setup(props) {
      const n = ref(0)
      return () => h('button', { class: 'btn', onClick: () => n.value++ }, `Clicked ${n.value} times`)
    },
  })
  vue.widget({ id: 'counter', slot: 'server.overview', title: 'Counter', size: 'half', component: Counter })
}
```

- `vue.widget({ id, slot, title?, size?, before?, after?, component })`: like `widgets.add`.
- `vue.page({ id, area, title, icon?, component })`: like `pages.add`.
- `vue.settings({ id, area, title, icon?, before?, after?, component })`: like `settings.section`.

Your component gets the render context as its `ctx` prop. Use `vue.lib`, the panel's own copy of Vue, instead of bundling another one: two copies of Vue do not share reactivity.

A trusted plugin's module may also export a default function. The panel calls it with the `imperium` object once the module has loaded.

## Frame sizing {#sizing}

In a sandbox the panel watches your frame's content and sets the frame's height to match, up to 20,000 pixels. You do not need to do anything. A widget at 0 pixels hides its card, see [Widgets](#widgets). Keep the top-level element in normal flow, not `position: fixed` or `absolute`, so its height can be measured. A widget that was hidden comes back with `imperium.frame.show()`, whatever its height was. Width follows the space the panel gives you, down to 390 pixels on phones.

## Errors {#errors}

Calls reject with an error that has a `code` and a plain message. In a sandbox it is a `CallError`. In a trusted plugin it is the panel's own error with the same `code`, so check the code, not the class:

```ts
import { imperium, type CallError } from '@imperiumpanel/sdk'

try {
  await imperium.console.send('stop')
} catch (e) {
  if ((e as CallError).code === 'permission') imperium.toast('This plugin cannot use the console')
}
```

- `permission`: the plugin lacks the permission. The message names it.
- `plugin_permission`: the same, from the API.
- `invalid`: a field is missing or wrong. The message says which.
- `not_found`: the page, server or player does not exist.
- `timeout`: no answer in 15 seconds.
- `busy`: too many calls waiting at once, or a dialog from this plugin is already open.
- `rate_limited`: over 600 API calls a minute for one person.
- `stopped`: the plugin was turned off while the call was waiting.

The panel keeps a plugin's problems inside the plugin:

- If your file throws while loading, or does not finish starting in 8 seconds, the plugin is marked **Failed**, with the reason, in **Admin, Plugins**. Nothing else in the panel changes.
- If a page or card throws in `render`, that spot shows that your plugin failed to load, your message, and a **Try again** button.
- A link to a page of a plugin that is off or removed shows "This page is not here" instead of a blank screen.

Messages you throw are shown to people, so write them for people.

## Limits {#limits}

- Calls per minute: 600 per person, counting calls that reach the API. Toasts and navigation do not count.
- Calls waiting at once: 256.
- One message: 1 MB.
- Time for a call: 15 seconds, or an hour for `files.pull`, `files.compress` and `files.decompress`.
- Time for a dialog: 10 minutes.
- Time for an action's `run`: 10 seconds in a sandbox.
- Time to start: 8 seconds.
- Frame height: 20,000 pixels.
