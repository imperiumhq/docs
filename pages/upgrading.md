---
title: Upgrading and removing
lede: Run the installer again to upgrade or repair. It keeps your data.
---

## Upgrading {#upgrade}

Run the same command again:

```sh title="Terminal"
curl -fsSL https://rcon.sh | sh
```

The installer finds the earlier install, reuses its answers, and asks once whether to upgrade or repair with the same settings. It pulls the new images, migrates the database, swaps the daemon binary if its checksum changed, and restarts what changed. Your database, files, admin account and node pairing are kept. Nothing is asked again unless you say no to reusing the settings.

To move to a given version:

```sh title="Terminal"
curl -fsSL https://rcon.sh | sh -s -- --version 0.5.0-beta.2
```

## From beta.1 to beta.2 {#beta-2}

Beta.2 changes how servers run on a node. Update every node, then read these points. They apply to servers you already have, from their next start:

- **The system folder is read-only.** Games can write to their own files and to `/tmp`, and nowhere else in the container.
- **Servers run as user 988** instead of root. The node hands the files over by itself. The first start can take a little longer with many files.
- **Servers have their own network** and no longer reach each other directly on one machine. A Velocity or BungeeCord proxy has to use the machine's own address, not `127.0.0.1` or a container address. To allow it again, set `servers_can_reach_each_other` in the [node's settings](/docs/nodes#settings).
- **Processes are limited** to 2048 per server.
- **The disk limit now counts.** A server that stays over it for a minute is stopped.
- **Trash older than 7 days is removed**, also what is in it today. Put back what you still need before you update, or set `trash_days = 0` first.
- **API keys are stricter.** A key only does what it was given. Check the keys of your scripts and billing system.

## Upgrading by hand {#by-hand}

The version lives in `/opt/imperium/.env` as `IMPERIUM_VERSION`, and `compose.yml` uses it for every image. To change it yourself:

```sh title="Terminal"
cd /opt/imperium
sudo sed -i 's/^IMPERIUM_VERSION=.*/IMPERIUM_VERSION=0.5.0-beta.2/' .env
sudo docker compose pull
sudo docker compose up -d
```

The API migrates the database when it starts.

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
