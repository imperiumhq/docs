---
title: Plugins and themes
lede: "Add pages, cards and tools to the panel, or change how it looks, without touching its code."
---

## What they are {#what}

Imperium can be extended with two kinds of package:

- **Plugins** add things: sidebar items, pages, cards on a server's overview, entries in the player menu, commands in the palette and settings sections. A plugin can also have its own backend with routes, a database, scheduled jobs and event handlers.
- **Themes** change how the panel looks: colors for light and dark, default Customize options, fonts, a logo and a stylesheet. A theme never runs code.

Both come as a single `.imp` file. You install plugins in **Admin, Plugins** and themes in **Admin, Themes**.

This page is for admins installing them. To make your own, start with [Make your first plugin](/docs/plugins-quickstart).

## Installing a plugin {#install}

1. Go to **Admin, Plugins** and press **Install plugin**.
2. Pick a `.imp` file, paste an https link to one, or type a plugin id and version from the Imperium registry.
3. The panel checks the package, its manifest and its signature before anything runs. A package with a broken signature is refused right there.
4. You see the review screen. Read what the plugin asks for.
5. Press **Turn on** to approve exactly those permissions. New plugins always install turned off.

Once it is on, every user's browser loads the plugin's page code, and its backend starts in its own process on the panel host.

You can also install with the API, using an admin API key:

```sh title="Terminal"
curl -X POST https://panel.example.net/api/admin/plugins \
  -H "Authorization: Bearer $TOKEN" \
  -F file=@acme.player-notes-1.2.0.imp \
  -F signature=@acme.player-notes-1.2.0.imp.sig
```

Send JSON instead to install from a link or from the registry:

```sh title="Terminal"
curl -X POST https://panel.example.net/api/admin/plugins \
  -H "Authorization: Bearer $TOKEN" \
  -H "content-type: application/json" \
  -d '{"registry":"acme.player-notes","version":"1.2.0"}'
```

Use `{"url":"https://..."}` for a link. Links must be https and on a public address. The panel also fetches `<link>.sig` and uses it if it is there. Registry installs fetch the package and its signature together.

## What the review shows {#review}

Before anything runs, the review screen shows:

- the name, id, version, author and description
- whether it is **Verified by Imperium**, and if so which key signed it and when
- every permission it asks for, in plain words
- every outside domain its backend may contact
- the package's SHA-256

A plugin can only do what it asked for here. The panel checks the permissions on every call, on the server, not in the browser. And a plugin always acts as the person using it, so it never sees more than they can.

## Permissions {#permissions}

These are the permissions a plugin can ask for:

- `ui.server`: add sidebar items, pages, cards and settings inside servers.
- `ui.admin`: the same in the Admin area.
- `ui.account`: the same in the Account area.
- `servers.read`: see servers and their status.
- `servers.power`: start, stop, restart and kill servers.
- `console.read`: read the console.
- `console.write`: send console commands.
- `files.read`: list and read server files.
- `files.write`: change server files.
- `players.read`: see players, and ops and whitelists.
- `players.manage`: message, kick, ban and whitelist players.
- `users.read`: list panel users. Only works for admins.
- `nodes.read`: list nodes. Only works for admins.
- `storage`: its own key-value store and its own database.
- `routes`: its own web routes under `/api/plugins/<id>/`.
- `jobs`: run scheduled jobs.
- `events`: hear panel events, such as a server starting or a backup finishing.
- `network`: call the outside domains it lists.

The panel's own rules still apply underneath. A plugin with `console.write`, used by someone who cannot use that server's console, is refused exactly like the person would be. The full details are on [The manifest](/docs/plugins-manifest#permissions).

## Sandboxed and trusted {#trusted}

Every plugin starts **sandboxed**. Its page code runs in a locked-down frame that cannot read cookies, the panel's page or other plugins. Its backend runs in an OS sandbox with no network of its own.

You can mark one plugin **trusted** from its menu, after a warning. A trusted plugin loads into the panel itself and can draw real panel components, and its backend gets the host's network. It still only has the permissions you approved, and still acts as the signed-in user.

Only trust code you would run on your own machine. A trusted plugin's page code can do anything you can do in the panel.

## Verified and unverified {#verified}

Next to every plugin the panel shows one of three things:

- **Verified by Imperium**, with who signed it and when. Imperium maintainers read the source of that exact version, and the registry signed the exact package built from it.
- **Unverified, not reviewed by Imperium.** There is no registry signature. Nobody from Imperium has looked at it. It may be fine. Install it only if you trust where it came from.
- **Signature invalid.** The package changed after it was signed, or it was signed by a key the panel does not know. The panel refuses it.

Verified does not mean bug free or supported by Imperium. It means someone other than the author read it, and the bytes were not swapped afterwards. How review works is on [Getting verified](/docs/plugins-verified).

## Only allow verified plugins {#verified-only}

Turn on **Only allow verified plugins** in **Admin, Plugins** to refuse anything unverified. It is off by default on self-hosted panels.

With it on, unverified packages cannot be installed or turned on, and any unverified plugin or theme that is running is turned off. The page lists them before it does. Hosts can force the setting on with `PLUGINS_VERIFIED_ONLY=1`, and then admins cannot turn it off. Imperium Cloud does this.

## Revocations {#revocations}

If Imperium finds a problem in a verified version, it goes on a signed revocation list. Your panel fetches the list once a day. If a plugin you have is on it, the panel turns it off at once and tells every admin why.

A revoked version cannot be installed or turned back on. Install a fixed version instead.

**Admin, Plugins** shows when the list was last checked, and the error if the last try failed. Panels with no internet access can turn the daily check off with `PLUGIN_REVOCATION_URL=off`. Signatures are still checked, since that needs no network.

## Updating {#updates}

Use **Update** in the plugin's menu and pick the new `.imp`. It must have the same id, and the same or a higher version. Settings, stored data and approvals are kept. The trusted switch is kept too, unless the update is not signed like the version before it.

- If the new version asks for nothing new, it replaces the old one and keeps running.
- If it asks for a new permission or a new site, or is not signed like the version before it, it is turned off until you approve it again. The notice says why.
- An older version is refused. Uninstall first to go back.
- The exact same package twice is refused.

## Settings, logs and crashes {#running}

A plugin's settings are in its menu in **Admin, Plugins**. Secret settings, such as a webhook address, are sealed with the panel's key. Only the plugin's backend can read them, and the admin screens only show whether one is set.

Each plugin's page shows whether it runs sandboxed or as a plain process, its state, and its latest log lines.

- If a plugin crashes, the panel restarts it after 1 second, then 2, 4 and so on, up to a minute.
- After 5 crashes in 10 minutes it is turned off and every admin gets a notification.
- If its page code fails to load, it is marked **Failed** with the reason. Nothing else in the panel changes.
- Every time it starts, the panel checks its files against the hashes from install and checks the signature again. If anything changed, it is turned off and admins are told why.

Uninstalling a plugin removes its files and drops its database.

## Themes {#themes}

Install a theme from **Admin, Themes** the same way. Themes contain no code, so there is nothing to trust and no permissions to approve.

- Each installed theme has a switch. A theme that is on can be picked by anyone.
- **Default theme** sets what everyone sees unless they pick something else. "Imperium" means no theme.
- In **Account, Appearance**, under **Panel theme**, each person can choose "Panel default", any theme that is on, or plain Imperium.

Turning a theme off also stops it being the default, and people who picked it go back to the default. A theme sets defaults for Customize options, but anything a person changed themselves stays as they left it. If you uploaded your own logo in **Admin, Settings**, it wins over a theme's logo.

## The audit log {#audit}

Every admin action on plugins and themes is in the audit log with who did it and when: install, update, turn on, turn off, trust, permission grants, setting changes, default theme changes and uninstall. Secret settings only show as set or not set.

Refused installs, the **Only allow verified plugins** setting, revocation checks, and automatic shutdowns after crashes, failed checks or revocations are logged too.

## Settings for hosts {#host-settings}

These environment variables are read by the panel's API:

- `PLUGIN_SANDBOX`: `auto` (the default) uses the plugin container when there is one, then bubblewrap when it works, and otherwise only runs trusted plugins' backends. `bwrap` requires bubblewrap for every plugin. `off` runs backends as plain processes, for development only.
- `PLUGIN_RUNNER_SOCKET`: the socket of the plugin container. The installer sets it.
- `PLUGINS_VERIFIED_ONLY`: `1` or `true` forces **Only allow verified plugins** on.
- `PLUGIN_REVOCATION_URL`: where the signed revocation list comes from. Defaults to the Imperium registry. `off` turns the daily check off.
- `PLUGIN_REGISTRY_URL`: where registry installs download from. Defaults to the releases of the Imperium registry, shown below.
- `PLUGIN_RESTART_MS`: the first wait before restarting a crashed backend, in milliseconds. Defaults to `1000` and doubles each time, up to a minute.
- `PLUGIN_MAX_CRASHES`: crashes in 10 minutes before a plugin is turned off. Defaults to `5`.
- `DATA_DIR`: where installed packages are kept. Defaults to `data` in the folder the API runs from.
- `IMPERIUM_VERSION`: the panel version that a package's `engine` range is checked against.

```txt title="Default PLUGIN_REGISTRY_URL"
https://github.com/imperiumhq/registry/releases/download
```

The installer sets the sandbox up for you. If you installed 0.5.0-beta.1, run the installer again to add it. Check on it with `docker logs imperium-plugins`.

If you run the API yourself, install bubblewrap with your package manager, for example `sudo apt install bubblewrap`. Without a sandbox, sandboxed backends do not run and the panel tells you why.
