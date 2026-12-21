---
title: Requirements
lede: What a machine needs before you install the panel or add it as a node.
---

## Systems {#systems}

The installer is tested on fresh cloud images of:

- Ubuntu 22.04 and 24.04
- Debian 12 and 13
- Rocky Linux 9 and AlmaLinux 10
- Fedora 45

It also accepts Ubuntu 26.04, Rocky and AlmaLinux 9 and 10, RHEL 9 and 10, and Fedora 42 or newer. Machines need systemd and a 64-bit CPU, amd64 or arm64. SELinux can stay on.

## For the panel and API {#panel}

- 1 GB of memory at the least, 2 GB or more if game servers run on the same machine.
- 4 GB of free disk, plus room for backups.
- Ports 80 and 443 free and open.
- A domain pointing at the server if you want HTTPS from Let's Encrypt. An IP address works too, over plain HTTP or with your own certificate.

## For game nodes {#nodes}

- Root or sudo, and a public IP address the panel can reach, or a private one on the same network as the panel.
- Ports 8080 for the panel and 2022 for SFTP, plus the ports of your game servers.
- Docker. The installer installs it when it is missing.

A node needs enough CPU, memory and disk for the games you plan to run on it. As a rough guide, a small Minecraft server is happy with 2 GB, a modded one wants 6 GB or more, and a FiveM or Rust server with real players wants 8 GB.
