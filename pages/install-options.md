---
title: Installer options
lede: Every question the installer asks is also a flag, for scripted installs.
---

## Running with flags {#running}

Put flags after `sh -s --`:

```sh title="Terminal"
curl -fsSL https://rcon.sh | sh -s -- --components panel,api --ip 203.0.113.10 --admin-email you@example.com --yes
```

Flags work as `--flag value` or `--flag=value`. With `--yes`, or when no terminal is attached, the installer asks nothing and uses the flags and defaults. It still stops with a clear message when something it needs is missing.

## What to install {#components}

- `--components panel,api,daemon` picks the parts, comma separated, or `all`. The default is all three. See [Splitting it up](/docs/install-split).

## Address and HTTPS {#address}

- `--domain panel.example.com` serves the panel on a domain name.
- `--ip 203.0.113.10` serves it on an IP address instead. Without either, the installer uses this machine's public IP.
- `--tls letsencrypt` gets a free certificate. It needs a domain that already points at the machine, and `--le-email` for expiry notices.
- `--tls custom --cert /path/fullchain.pem --key /path/key.pem` uses your own certificate. The installer checks both files exist and belong together, and copies them to `/opt/imperium/certs`.
- `--tls none` serves plain HTTP on port 80. This is the default with an IP address.

## The admin account {#admin}

- `--admin-email you@example.com` is required when the API is installed.
- `--admin-username admin` is the default username.
- `--admin-password` sets the password. Set `IMPERIUM_ADMIN_PASSWORD` instead to keep it out of your shell history. Leave both out and a strong password is generated and printed once.

## Nodes and split installs {#nodes}

- `--token TOKEN` and `--panel URL` pair the daemon with a panel. Together, with nothing else, they install only the daemon. `--panel-url` is the same as `--panel`.
- `--api-url https://api.example.com` tells a panel-only install where the API is.
- `--panel-url https://panel.example.com` tells an API-only install where the panel is.
- `--node-address 198.51.100.7` is the address the panel uses to reach this node. The installer finds it on its own, so you only need it behind NAT or with more than one network.

## Everything else {#other}

- `--version 0.5.0-beta.2.1` installs a given version. The default is the latest beta. A version that was withdrawn is refused.
- `--channel beta` picks the release channel. Only beta exists for now.
- `--dry-run` checks the machine and prints the plan without changing anything.
- `--no-firewall` leaves ufw and firewalld alone.
- `--uninstall` removes Imperium and keeps its data. Add `--purge` to delete the data too. With a terminal it asks you to type `delete` first. See [Upgrading and removing](/docs/upgrading).
- `--help` lists the flags.
