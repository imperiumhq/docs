---
title: Troubleshooting
lede: What to check when the installer stops, or the panel or a node does not come up.
---

## Read the log {#log}

Every step the installer runs goes to `/var/log/imperium-install.log`, without passwords or keys. Start there:

```sh title="Terminal"
sudo tail -n 50 /var/log/imperium-install.log
```

Running the installer again is safe. It repairs what is missing and keeps what is there.

## The panel does not load {#panel}

Check the containers:

```sh title="Terminal"
cd /opt/imperium
sudo docker compose ps
sudo docker compose logs --tail 50 api caddy
```

- With Let's Encrypt, the domain has to point at this machine and ports 80 and 443 have to be open before the certificate arrives. Caddy keeps trying on its own.
- A port already in use stops the installer before it changes anything. It names the program using it.

## A node shows offline {#node-offline}

- On the node, check the daemon with `sudo systemctl status imperiumd` and `sudo journalctl -u imperiumd -n 50`.
- The API has to reach the node on port 8080. Open it in the node's firewall for the API machine's address.
- The node's page under **Admin**, **Nodes** says when something else answers in the node's place. Compare the fingerprint with `sudo imperiumd games fingerprint` on the machine.
- The panel checks each node once a minute, so give it a minute after pairing.

## The node token was refused {#token}

Node tokens work once and last one hour. Make a new one under **Admin**, **Nodes**, **Add node**, and run the new command.

## The panel URL cannot be reached {#unreachable}

The node calls the panel at the address in the command. Check it opens from the node:

```sh title="On the node"
curl -s https://panel.example.com/api/health
```

It should print `{"ok":true,...}`. If it does not, check DNS and the panel's firewall.

## No public IP was found {#ip}

The panel needs an address to reach the node. Behind NAT or with more than one network, tell the installer which one to use:

```sh title="On the node"
curl -fsSL https://rcon.sh | sudo sh -s -- --token=TOKEN --panel=https://panel.example.com --node-address 198.51.100.7
```

## Unsupported system {#os}

The installer supports the systems in [Requirements](/docs/requirements). On anything else it stops before changing anything. You can set `IMPERIUM_SKIP_OS_CHECK=1` to try anyway, but Docker may not install on its own.
