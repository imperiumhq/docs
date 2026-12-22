---
title: Add a node
lede: Run game servers on more machines than the one the panel lives on.
---

## Add a machine {#add}

1. In the panel, open **Admin**, then **Nodes**, and choose **Add node**.
2. Give it a name and its address.
3. Copy the command the panel shows you and run it on the new machine.

```sh title="On the new machine"
curl -fsSL https://rcon.sh | sudo sh -s -- --token=TOKEN --panel=https://panel.example.com
```

The command installs Docker if the machine has none, installs the daemon and pairs it with your panel, without asking anything. The token works once and lasts an hour. The node shows up as online within a minute, and you can create servers on it.

## Ports {#ports}

Give each node a range of ports for game servers, such as 25565 to 25665. The panel hands them out as you create servers, so two servers never fight over the same port. Open the same range in the node's firewall.

The panel reaches the node on port 8080, and SFTP listens on 2022.

## How the connection is protected {#encryption}

Each node makes its own certificate on its first start, and pairing tells the panel which one it is. From then on the panel talks to that certificate only, encrypted, on the same port 8080. You need no domain and no certificate for a node.

The node's page under **Admin**, **Nodes** says whether the connection is encrypted and shows the fingerprint. `sudo imperiumd games fingerprint` prints it on the machine, and both have to be the same.

Give the panel itself HTTPS too. Without it, others on the way can read what a node reports, and nodes refuse SFTP passwords. SSH keys always work.

## Maintenance {#maintenance}

Turn on maintenance on the node's page before you work on a machine. Nobody but admins can start a server there, and new servers go to other nodes. Servers that run keep running, and the console and files keep working. Stop the servers yourself if the machine has to go down.

After a restart of the machine, the servers that were on start again by themselves, a few at a time.

## Settings on the machine {#settings}

A node works without any settings. To change something, add it under `[servers]` in `/etc/imperium/games.toml` and restart the daemon:

```toml title="/etc/imperium/games.toml"
[servers]
allowed_mounts = ["/srv/shared/maps"]
servers_can_reach_each_other = false
trash_days = 7
over_disk = "stop"
pids_limit = 2048
```

```sh title="On the node"
sudo systemctl restart imperiumd
```

- `allowed_mounts` are the folders that servers may get as a mount. Without it, no server gets any.
- `servers_can_reach_each_other` lets servers on this machine talk to each other directly. See [Limits](/docs/servers#limits) before you turn it on.
- `trash_days` is how long deleted files stay in the trash. `0` keeps them until someone empties it, or until a server at its disk limit needs the room.
- `over_disk` is `stop` or `warn`, for servers that use more disk than they may. Servers that are over their limit when they first get one have 7 days.
- `pids_limit` is how many processes and threads a server may have when it has no limit of its own.

These settings are new in 0.5.0-beta.2, so update the node before you add them. The daemon does not start with a name it does not know, so check the spelling. `sudo journalctl -u imperiumd -n 20` says which line is wrong.

## Mounts {#mounts}

A mount gives servers a folder of the node, such as maps they all share.

1. Make the folder on the node and add it to `allowed_mounts`, as above.
2. In the panel, open **Admin**, then **Mounts**, and choose **Add mount**. The form says which nodes allow the folder.
3. Pick the nodes and the templates that get it. Servers have it after their next start.

Folders of the system and of Imperium itself are never given to a server.

## Database hosts {#databases}

Imperium makes databases on a MySQL or MariaDB server that you run. Add it under **Admin**, **Database hosts**, with a login that may create databases and users and has the grant option. The panel tries it by making a small database and removing it again. Without a host, people are not offered databases.

## Upgrading a node {#upgrade}

Run the installer again on the node. It keeps the pairing and swaps in the new daemon:

```sh title="On the node"
curl -fsSL https://rcon.sh | sudo sh
```
