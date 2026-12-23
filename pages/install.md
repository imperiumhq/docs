---
title: Install
lede: "One command installs the panel, the API and the daemon, or any one or two of them. Imperium is in beta."
---

## Before you start {#before}

Imperium 0.5 is a beta. It works, it is tested on the systems in [Requirements](/docs/requirements), and it still has rough edges. Keep a backup of anything you care about, and tell us what breaks on [Discord](https://discord.gg/gamepanel).

You need a fresh 64-bit Linux server with root or sudo. See [Requirements](/docs/requirements) for the systems, memory and ports.

## Install {#script}

Run this on the server:

```sh title="Terminal"
curl -fsSL https://rcon.sh | sh
```

No curl? Use wget instead:

```sh title="Terminal"
wget -qO- https://rcon.sh | sh
```

The installer asks for sudo when it needs it, then asks a few short questions:

1. What this machine runs: the panel, the API and the daemon, or only some of them. Everything on one machine is the default.
2. The panel's address: a domain name, or the server's IP address, which it finds for you.
3. HTTPS: a free certificate from Let's Encrypt, your own certificate, or none. With an IP address, plain HTTP is the default, because Let's Encrypt needs a domain name.
4. The first admin account: email, username and password. Leave the password empty and the installer makes a strong one and shows it once at the end.

It shows a short plan and asks once before it changes anything. Then it installs Docker if it is missing, starts the panel, the API and Postgres, makes your admin account, and pairs the daemon with the panel when they share the machine.

It ends by printing the panel's address and your admin login. Sign in there to finish setting up: mail, backups and everything else live in the panel.

## Without questions {#flags}

Every question is also a flag, so you can install from a script. This installs everything on one machine with HTTPS from Let's Encrypt:

```sh title="Terminal"
export IMPERIUM_ADMIN_PASSWORD='a long password'
curl -fsSL https://rcon.sh | sh -s -- --domain panel.example.com --tls letsencrypt \
  --le-email you@example.com --admin-email you@example.com --yes
```

Passing the password in `IMPERIUM_ADMIN_PASSWORD` keeps it out of your shell history. See [Installer options](/docs/install-options) for every flag.

## Add a node {#node}

To run game servers on another machine, open **Admin**, then **Nodes**, and choose **Add node** in the panel. It shows a command with a one-time token that lasts an hour. Run it on the new machine:

```sh title="On the new machine"
curl -fsSL https://rcon.sh | sudo sh -s -- --token=TOKEN --panel=https://panel.example.com
```

That command installs only the daemon, with no questions. See [Add a node](/docs/nodes).

## What it changes {#files}

- `/opt/imperium` holds `compose.yml`, the `Caddyfile` and `.env`. The `.env` file is readable by root only and holds the database password and the `APP_KEY` that unlocks every secret in the database. Back it up.
- `/etc/imperium` holds the daemon's settings, its node key and the installer's answers, which it reuses when you run it again.
- `/usr/local/bin/imperiumd` is the daemon, run by the `imperiumd` systemd service.
- `/var/lib/imperium` holds game server files.
- `/var/log/imperium-install.log` is the install log. Passwords and keys never go in it.

It opens the ports it needs in ufw or firewalld when either is on. Pass `--no-firewall` to leave them alone.

## Check the script {#verify}

The installer is a plain POSIX shell script that runs under sh, dash and busybox. Read it before you run it:

```sh title="Terminal"
curl -fsSL https://rcon.sh/install.sh -o install.sh
less install.sh
sh install.sh
```

The installer for 0.5.0-beta.2.1 has this SHA-256 checksum. Compare it with `sha256sum install.sh`:

```text title="SHA-256"
31dcc564d965f01cc448b8abc67624b1ab8e3ab34994d58c069f19ffbc08bb40
```

Each version of the script is kept in the [rcon.sh repository](https://github.com/luckyz-z/rcon.sh) under `installer/install.sh`. It only installs versions from Imperium's signed list of releases, and checks every image and the daemon against that list first. The checksums of 0.5.0-beta.1 and 0.5.0-beta.2 are in the script itself, because both came out before the list.
