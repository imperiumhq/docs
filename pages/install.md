---
title: Install
lede: "One command installs the panel, the database and everything else it needs. It takes about a minute."
---

## With the install script {#script}

Run this on a fresh server as a user with sudo:

```sh title="Terminal"
curl -fsSL rcon.sh | sh
```

The script checks the machine, sets up the database and cache, installs the panel and the daemon, and prints the address to open.

## With Docker {#docker}

If you already run Docker, start the panel as a container instead:

```sh title="Terminal"
docker run -d -p 80:80 ghcr.io/imperiumhq/panel
```

## First run {#first-run}

Open the address the installer printed. A short setup walks you through the rest:

1. Create the admin account.
2. Turn on HTTPS for your domain. Certificates renew on their own.
3. Add email so you can invite people.
4. Choose where backups go, such as Backblaze B2 or any S3 storage.
