---
title: Upgrading and removing
lede: Run the installer again to upgrade or repair. It keeps your data.
---

## Upgrading {#upgrade}

Run the same command again:

```sh title="Terminal"
curl -fsSL https://rcon.sh | sh
```

The installer finds the earlier install, reuses its answers, and asks once whether to upgrade or repair with the same settings. It checks the release, backs up the database to `/opt/imperium/backups`, pulls the new images, migrates the database, swaps the daemon binary if its checksum changed, and restarts what changed. Your database, files, admin account and node pairing are kept. Nothing is asked again unless you say no to reusing the settings.

Always upgrade this way. Changing the version in `/opt/imperium/.env` yourself skips the check and the backup, and it leaves the daemon and new parts of the panel out.

To change the domain or the certificate, run it again with the new `--domain`, or with `--cert` and `--key`. The web server starts again with them.

To move to a given version:

```sh title="Terminal"
curl -fsSL https://rcon.sh | sh -s -- --version 0.5.0-beta.2.1
```

## From beta.1 to beta.2 {#beta-2}

Beta.2 is a security update for beta.1. Update the panel first, then every node, soon. It also changes how servers run on a node. Read these points before you start. They apply to servers you already have, from their next start:

- **The system folder is read-only.** Games can write to their own files and to `/tmp`, and nowhere else in the container.
- **Servers run as an ordinary user** instead of root: 988, or the one the image brings. The node hands the files over by itself. The first start can take a little longer with many files.
- **Servers have their own network** and no longer reach each other directly on one machine. A Velocity or BungeeCord proxy has to use the machine's own address, not `127.0.0.1` or a container address. To allow it again, set `servers_can_reach_each_other` in the [node's settings](/docs/nodes#settings).
- **Processes are limited** to 2048 per server.
- **The disk limit now counts**, with the trash. Servers that are over it get 7 days once the panel shows how much they use. After that, a server that stays over it for a minute is stopped.
- **Trash older than 7 days is removed**, also what is in it today. Put back what you still need before you update.
- **API keys are stricter.** A key only does what it was given. Check the keys of your scripts and billing system.

Servers that are on keep running while the daemon is updated. One that stops in the few seconds while the daemon restarts stays off, so look at your servers afterwards.

The [settings on the machine](/docs/nodes#settings) under `[servers]` are new too. Add them after the update, never before: the older daemon does not know them and does not start. The first clean-up of the trash runs an hour after the new daemon started. To keep old trash, update the node first, then set `trash_days = 0` and restart the daemon within that hour.

## Removing {#uninstall}

```sh title="Terminal"
curl -fsSL https://rcon.sh | sh -s -- --uninstall
```

This stops and removes the panel containers and the daemon. It keeps the database, `/opt/imperium/.env`, the game server files in `/var/lib/imperium` and the node's settings, so installing again brings everything back.

To delete everything, including the database and every game server's files:

```sh title="Terminal"
curl -fsSL https://rcon.sh | sh -s -- --uninstall --purge
```

Docker and firewall rules are left in place either way.
