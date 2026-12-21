---
title: Create a server
lede: "Pick a game, size it, and it installs itself."
---

## New server {#new}

1. Choose New server from the servers page.
2. Pick a game, then the version or framework you want.
3. Set memory, CPU and disk, or pick one of the presets.
4. Choose a node, or let the panel pick the emptiest one.

The server installs in the background and starts when it is ready. You can watch every step in the console.

## Bring an existing server {#import}

Already have the files? Open **Settings**, then **Import**:

- **From a link** downloads a file and unpacks it. Zip, tar, 7z and gz work, rar does not.
- **Another host** copies a folder straight from your old host over SFTP, FTPS or FTP. The node does the work, so you can close the page. Your password is used for this import and not saved.

The first time you connect to an SFTP host, the panel shows the fingerprint of its key and sends nothing until you accept it. If the host shows another key later, the import is refused. That happens when the old host set up its server again, but ask them before you choose **Forget the old key**.

You choose whether files that are there already are replaced or stay.

## Limits {#limits}

- **Memory** is what the game gets. The node adds 5 to 15% on top for the game's runtime, so Java servers are not killed at their limit. A new memory or CPU limit works at once, also on a running server.
- **Disk** counts everything the server stores, the trash too. At the limit, uploads and downloads from links stop, and a server that stays over it for a minute is stopped. Deleting files makes room again. The node removes old trash first when space is needed.
- **Processes** are limited to 2048 per server unless an admin sets another number.
- Servers on the same machine can't reach each other directly. A Velocity or BungeeCord proxy has to use the address of the machine and the port of the other server.

## Suspended servers {#suspend}

An admin can suspend a server. It stops and can't be started by anyone, a schedule or a restart of the machine. Commands, SFTP and uploads are closed too. The files stay as they are, and lifting the suspension opens everything again.

## Databases {#databases}

Make databases under **Settings**, then **Databases**, if your plan has any. You get a host, a name, a user and a password that work in your plugins right away. A new password stops the old one at once. Your admin first has to add a [database host](/docs/nodes#databases).

## Delete a server {#delete}

Only the owner and admins can delete a server, under **Settings**, then **Danger zone**. The panel lists what goes with it: the files, databases, addresses and every backup, on the nodes and in backup storage. Locked backups need an extra tick, because someone locked them to keep them. Download what you still need first.
