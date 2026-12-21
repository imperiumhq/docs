---
title: Upgrading and removing
lede: Run the installer again to upgrade or repair. It keeps your data.
---

## Upgrading {#upgrade}

Run the same command again:

```sh title="Terminal"
curl -fsSL rcon.sh | sh
```

The installer finds the earlier install, reuses its answers, and asks once whether to upgrade or repair with the same settings. It pulls the new images, migrates the database, swaps the daemon binary if its checksum changed, and restarts what changed. Your database, files, admin account and node pairing are kept. Nothing is asked again unless you say no to reusing the settings.

To move to a given version:

```sh title="Terminal"
curl -fsSL rcon.sh | sh -s -- --version 0.5.0-beta.2
```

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
curl -fsSL rcon.sh | sh -s -- --uninstall
```

This stops and removes the panel containers and the daemon. It keeps the database, `/opt/imperium/.env`, the game server files in `/var/lib/imperium` and the node's settings, so installing again brings everything back.

To delete everything, including the database and every game server's files:

```sh title="Terminal"
curl -fsSL rcon.sh | sh -s -- --uninstall --purge
```

Docker and firewall rules are left in place either way.
