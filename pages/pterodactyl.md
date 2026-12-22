---
title: From Pterodactyl
lede: "Move a whole hosting company from Pterodactyl or Pelican: people, servers, files and schedules, with a way back at every step."
---

## How it works {#how}

The move has two halves. First the import copies the data of the old panel into Imperium, while every server keeps running where it is. Then you move the machines, one at a time. Files stay on their disk, and each running server restarts once.

Imperium only reads from the old panel. It never writes to it, so you can stop halfway and keep using it.

- **Players** notice one restart per server. Addresses and ports stay the same.
- **Customers** sign in to the new panel with the password they have. SFTP names stay the same too, and SSH keys keep working. SFTP passwords work once the panel has https.
- **You** can undo the import, and send a machine back to Wings, for as long as Wings is installed on it.

## What comes over {#what}

- Locations, nodes and their ports, with aliases and notes.
- Eggs with their variables, images and install scripts. They become templates.
- People with their name, email, password, two-step sign-in, SSH keys and admin rights.
- Servers with their id, name, description, limits, variables, startup command, image and suspension.
- Subusers, with their rights translated.
- Schedules with their tasks, database hosts, databases, mounts and finished backups.
- What people did on servers in the last 90 days, if you turn that on.

These stay behind, and the panel lists them before you start:

- **API keys.** Imperium has a different API, so old keys would not work with it.
- **Two-step recovery codes.** Authenticator apps keep working, and people can make new codes.
- **Schedules with task types Imperium does not have**, and eggs without an image or a startup command.
- **Rights that are only partly given.** Imperium has one right to change files where Pterodactyl has two. A subuser gets it only if they had both, so nobody can do more than before.
- Themes, addons and everything they added to the old database. Extra tables are ignored.

## Pick a source {#source}

- **Database** brings everything, and you can sync again whenever you want. Best for a hosting company.
- **SQL dump** brings the same, without opening the old network. To sync again you upload a new dump.
- **Application API** is the light option. It has no passwords, two-step sign-in, SSH keys, schedules, databases, mounts or backups, so everyone has to set a new password.

For the database, make a user that can only read. Run this on the old database server, with the address of the Imperium panel and a password of your own:

```sql title="On the old database"
CREATE USER 'imperium_read'@'PANEL_IP' IDENTIFIED BY 'A_LONG_PASSWORD';
GRANT SELECT ON panel.* TO 'imperium_read'@'PANEL_IP';
```

MySQL often listens on `127.0.0.1` only. Set `bind-address` so the panel can reach it, and let only the panel through the firewall.

For a dump, run this on the old panel:

```sh title="On the old panel"
mysqldump --single-transaction panel | gzip > panel.sql.gz
```

The activity tables are often the biggest part. Add `--ignore-table=panel.activity_logs --ignore-table=panel.activity_log_subjects` to leave them out.

You also need the `APP_KEY` line from the `.env` file of the old panel. It opens two-step sign-in, database passwords and the keys of the nodes.

## Before you start {#before}

1. Install Imperium on a machine of its own. Do not put it on the old panel's machine.
2. Set up email, so people can reset a password if they have to.
3. Back up the old database, and check that you have recent backups of the servers.
4. Give the panel the address your customers will use, with https.
5. Tell your customers when their servers restart.

If you have several machines, start with the one that has the fewest servers.

## Import the data {#import}

1. In the panel, open **Admin**, then **Import from Pterodactyl**.
2. Pick the source, fill in the details and the `APP_KEY`, and choose **Connect and check**. The panel asks for your password or passkey first.
3. Read **Good to know before you start**. It names every server, person and schedule that needs attention, and why.
4. Choose what to bring, and set the time zone the old panel used, so schedules run at the right hour.
5. Choose **Import**. You can close the page. It goes on after a restart of the panel too.
6. Read the report, then look at a few servers and accounts.

Nothing runs on Imperium yet. The servers show as offline there, because their machines still belong to Wings.

You can import as often as you like. Nothing is added twice, and only what changed in the old panel is updated.

## Move a machine {#machine}

Turn on maintenance mode in the old panel first, then choose **Sync again** in the import, so the latest changes come along.

1. Under **Move the machines**, choose **Move to Imperium** next to the machine. The panel shows two commands.
2. Run the first one on that machine. It checks everything and changes nothing.
3. Open port `8090` on the machine, for the address of the panel only. The panel talks to the daemon over it.
4. Run the second command. It lists what will happen and asks before it goes on.

Then it does this, and shows it in the panel as well:

- It installs `imperiumd` next to Wings, and checks that the panel can reach it. If not, it stops there.
- It takes the servers one by one: Wings stops the server, and Imperium starts it on the same files. Servers that were off stay off.
- A server that does not start on Imperium goes back to Wings, and the command moves on.
- When every server has moved, it stops Wings and takes over its SFTP port and key.

If some servers stayed on Wings, both keep running. Fix the reason and run the same command again. It goes on where it stopped.

To try a single server first, add `--only` with the first eight characters of its id. Add `--port` if something else uses `8090`.

The folders of the servers stay in `/var/lib/pterodactyl/volumes`. Do not delete that folder, and do not uninstall Wings with a script that does.

## Move servers to a new machine {#new-machine}

1. Add the new machine under **Admin**, **Nodes**, and give it enough ports.
2. In the import, open the servers of the old machine and choose **Send to another node**.
3. Pick the new node. Wings stops the server, sends its files, and the server starts on the new node if it was running.

This needs the `APP_KEY`, because it holds the key of the old node. The address of the server changes, so update DNS records and tell your players. The old files stay on the old machine.

**Put back** deletes the copy on the new node and uses the old files again. Restart Wings on the old machine afterwards with `systemctl restart wings`, because it locks a server it has sent. The server can be off afterwards, so start it in the old panel.

## Go back to Wings {#rollback}

To send a whole machine back, run this on it:

```sh title="On the machine"
sudo imperiumd wings rollback
```

Wings starts again, takes back its SFTP port, and gets every server one by one, with everything that changed since the move. Then Imperium's service stops, and the old panel is in charge again. The `imperiumd` program, its certificate and the folder `/var/lib/imperium/games` stay on the machine. Your servers don't need that folder any more, but backups you made on Imperium can still be in it. Save those before you delete anything. Turn its maintenance mode off.

Servers you made on Imperium after the move are not known to Wings. The command names them and stops. Move them to another node first, or add `--leave-new` to stop them and keep only their files.

**Undo the import** in the panel deletes everything the import made. It works until a server runs on Imperium, and again after you rolled its machine back. Accounts and servers that were there before stay.

## Finish {#finish}

1. Wait a few days, and keep the old panel in maintenance mode.
2. In the import, choose **Finish**. This deletes the connection, the `APP_KEY` and everything that was read. You can not undo the import after this, but machines can still go back to Wings.
3. Point your billing system and other programs at Imperium, with new API keys.
4. Turn off the old panel and delete the read-only database user. Keep a last dump somewhere safe.

## If something is wrong {#trouble}

- **The APP_KEY does not fit.** It belongs to another panel, or the key was changed. Several keys work too, separated by commas.
- **The panel can't reach imperiumd.** Port `8090` is closed, or the machine is behind a proxy. Pass the address the panel should use with `--address`.
- **A server did not stop within 3 minutes.** Stop it by hand in the old panel, then run the command again.
- **Someone can not sign in.** They had two-step sign-in and the key was missing, or their password is longer than 72 characters. They use **Forgot password**.
- **Files belong to another user.** Imperium gives each server its files when it starts, and Wings does the same when you go back.

## Eggs {#eggs}

You can also bring single eggs. Under **Admin**, **Templates**, choose **Import** and pick the egg file. Pterodactyl and Pelican eggs keep their variables and install scripts.
