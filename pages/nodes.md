---
title: Add a node
lede: Run game servers on more machines than the one the panel lives on.
---

## Add a machine {#add}

1. In the panel, open **Admin**, then **Nodes**, and choose **Add node**.
2. Give it a name and its address.
3. Copy the command the panel shows you and run it on the new machine.

```sh title="On the new machine"
curl -fsSL rcon.sh | sudo sh -s -- --token=TOKEN --panel=https://panel.example.com
```

The command installs Docker if the machine has none, installs the daemon and pairs it with your panel, without asking anything. The token works once and lasts an hour. The node shows up as online within a minute, and you can create servers on it.

## Ports {#ports}

Give each node a range of ports for game servers, such as 25565 to 25665. The panel hands them out as you create servers, so two servers never fight over the same port. Open the same range in the node's firewall.

The panel reaches the node on port 8080, and SFTP listens on 2022.

## Upgrading a node {#upgrade}

Run the installer again on the node. It keeps the pairing and swaps in the new daemon:

```sh title="On the node"
curl -fsSL rcon.sh | sudo sh
```
