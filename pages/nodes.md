---
title: Add a node
lede: Run game servers on more machines than the one the panel lives on.
---

## Add a machine {#add}

1. In the panel, open Admin, then Nodes, and choose Add node.
2. Give it a name and its address.
3. Copy the command the panel shows you and run it on the new machine.

```sh title="On the new machine"
curl -fsSL https://panel.example.com/install/node | sudo sh -s -- --token <token>
```

The token works once. When the daemon connects, the node shows up as online and you can create servers on it.

## Ports {#ports}

Give each node a range of ports for game servers, such as 25565 to 25665. The panel hands them out as you create servers, so two servers never fight over the same port.
