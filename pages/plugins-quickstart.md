---
title: Make your first plugin
lede: "Start from the template, build it, pack it and see it in your panel in about five minutes."
---

## What you need {#need}

- [Bun](https://bun.sh) 1.1 or newer.
- A panel where you are an admin. A test panel is best while you learn.

The SDK, the command line tool and two full examples are open source, under the MIT licence, at [imperiumhq/plugins](https://github.com/imperiumhq/plugins).

## Make the project {#scaffold}

```sh title="Terminal"
bunx create-imperium-plugin hello-panel
```

It asks for a name, an author and an id. The id is yours for good, so use your name or team and the plugin's name, like `yourname.hello-panel`. You can also pass them straight away with `--name`, `--author` and `--id`. The folder must be empty.

You get this:

```txt title="hello-panel"
imperium.json
icon.svg
package.json
tsconfig.json
.gitignore
README.md
src/client.ts
src/server.ts
```

- `imperium.json` is the manifest: the plugin's id, name, version, the permissions it asks for and its settings. It asks for `ui.server`, `servers.read`, `storage` and `routes`, and has one setting, **Greeting**.
- `src/client.ts` runs in the browser. It adds a sidebar item and a page to every server.
- `src/server.ts` runs on the panel host. It adds two routes that the page calls, and keeps a list of visits in the plugin's own key-value store.

To make a theme instead, add `--theme`. See [Make a theme](/docs/themes).

## Build it {#build}

```sh title="Terminal"
cd hello-panel
bun install
bun run build
bun run validate
```

`build` bundles `src/client.ts` and `src/server.ts` into `dist/client.js` and `dist/server.js`, which is where the manifest points. `validate` checks the manifest and the files it points at, and names the exact field if something is wrong.

## Pack it {#pack}

```sh title="Terminal"
bun run pack
```

This builds again and writes `yourname.hello-panel-0.1.0.imp` next to the project folder. It prints the file's SHA-256 and notes that it is unsigned, which panels show as unverified. That is fine for your own plugins.

## Install it {#install}

1. Open your panel and go to **Admin, Plugins**.
2. Press **Install plugin** and pick the `.imp` file.
3. Read the review. It shows that the plugin is unverified, the four permissions it asks for, and no outside domains.
4. Press **Turn on**.

## Try it {#try}

Open any server. The plugin's item is at the end of the sidebar. Open it and press **Say hello**. The page calls your `POST /visits` route, which checks you can see the server, adds a visit to the plugin's store and sends back the list.

Change the greeting in the plugin's settings in **Admin, Plugins** and reload the page. The heading changes, with no restart.

## Change it {#change}

1. Edit `src/client.ts` or `src/server.ts`.
2. Raise `version` in `imperium.json`, for example to `0.2.0`.
3. Run `bun run pack` again.
4. Use **Update** in the plugin's menu in **Admin, Plugins** and pick the new file.

If the new version asks for a permission the old one did not, the panel turns the plugin off until an admin approves it again. Otherwise it keeps running.

## A bigger example {#example}

[Player notes](https://github.com/imperiumhq/plugins/tree/main/examples/player-notes) uses most of the API. Staff write notes about players, and the notes show up in the sidebar, on the server overview, in each player's menu, in the command palette and in server settings. Its backend keeps notes in its own table, posts new ones to a Discord webhook and clears old ones every night.

```sh title="Terminal"
git clone https://github.com/imperiumhq/plugins
cd plugins/examples/player-notes
bun run build
bun ../../cli/imperium-plugin.ts validate .
bun ../../cli/imperium-plugin.ts pack .
```

Install `acme.player-notes-1.2.0.imp`, turn it on and open a server.

## Where next {#next}

- [The browser API](/docs/plugins-client): sidebar items, pages, cards, actions and panel data.
- [The UI kit](/docs/plugins-ui): make your pages look like the panel.
- [The backend](/docs/plugins-server): routes, a database, jobs and events.
- [The manifest](/docs/plugins-manifest): every field in `imperium.json` and every permission.
- [Packing and signing](/docs/plugins-packaging): `.imp` files and the command line tool.
