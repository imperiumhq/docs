---
title: Console and files
lede: "Everything you would SSH in for, in the browser."
---

## Console {#console}

The console streams live and keeps its history. Filter to chat or warnings, search past lines, and use `Tab` to complete commands. When a server fails to start, Imperium reads the error and tells you what to fix, like a missing FiveM license key or the wrong Java version.

![The live console of a Minecraft server with usage graphs beside it](../images/console.webp)

## Files and SFTP {#files}

Edit configs in the file manager, upload by dragging files in, and unzip archives where they land. Big files go up in parts. When your connection drops, the upload goes on by itself, and picking the same file again within a day carries on where it stopped.

Deleted files go to the trash for 7 days, unless your host picked another number. You can put them back, delete one for good or empty it.

![The file manager showing a Minecraft server folder](../images/files.webp)

## SFTP {#sftp}

**Settings**, then **SFTP**, shows the host, port and user name. The user name is your panel name, a dot and the id of the server, such as `steve.a1b2c3d4`. Each server has its own, and you see only the files of that one.

Sign in with your panel password or with an SSH key from your account.. When the panel has no HTTPS, a node can refuse passwords. The SFTP page says so, and an SSH key works then.

SFTP follows your permissions on the server. When someone takes your access away, open connections close within seconds.
