---
title: Splitting it up
lede: Run the panel, the API and the daemon on one machine, or spread them over several.
---

## The three parts {#parts}

- The **panel** is the web interface. It is a set of files served by a small web server.
- The **API** holds accounts, servers and settings in Postgres. The panel talks to it under `/api` on the panel's own address.
- The **daemon**, `imperiumd`, runs game servers in Docker on each node.

Most people run all three on one machine, then add more nodes as they grow.

## Panel and API on one machine, nodes elsewhere {#nodes}

Install the panel and the API on the first machine:

```sh title="On the panel machine"
curl -fsSL https://rcon.sh | sh -s -- --components panel,api
```

Then add each game machine from the panel, under **Admin**, **Nodes**, **Add node**. See [Add a node](/docs/nodes).

## Panel and API on different machines {#split}

Install the API first, and tell it where the panel will be:

```sh title="On the API machine"
curl -fsSL https://rcon.sh | sh -s -- --components api --domain api.example.com \
  --tls letsencrypt --le-email you@example.com \
  --panel-url https://panel.example.com --admin-email you@example.com
```

Then install the panel and point it at the API:

```sh title="On the panel machine"
curl -fsSL https://rcon.sh | sh -s -- --components panel --domain panel.example.com \
  --tls letsencrypt --le-email you@example.com --api-url https://api.example.com
```

The panel's web server passes `/api` on to the API, so your browser only ever talks to the panel's address and sign-in cookies stay on one domain.

## Ports between machines {#ports}

- The panel machine needs 80 and 443 open to everyone.
- An API on its own machine needs 80 and 443 open to the panel machine.
- Each node needs 8080 open to the API machine, 2022 for SFTP, and the game ports you give it.

The connection to a node is [encrypted](/docs/nodes#encryption) with a certificate the node makes itself. Still limit port 8080 to the API machine's address in your firewall, because nobody else needs it. Browsers never connect to it: consoles, downloads and uploads go through the panel's own address.
