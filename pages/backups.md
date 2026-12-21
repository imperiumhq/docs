---
title: Backups and schedules
lede: "Keep copies you can restore in one click, and let routine work run itself."
---

## Backups {#backups}

Take a backup any time from the Backups page. Each server keeps a set number. The oldest scheduled ones are removed as new ones come in, and the ones you made or locked stay. To restore one, stop the server first, then start it again when the files are back. While a restore, a game switch, a version change, a modpack install or a reinstall runs, the server can't be started and its files can't be changed. You can close the page, it goes on without you.

Each backup says where it is: on the node, on its way, or in your [backup storage](/docs/backup-storage).

![The Backups page with a size chart, the schedule and recent backups](../images/backups.webp "Scheduled backups go offsite to Backblaze B2, so a dead node loses nothing.")

Version changes, wipes and framework installs take a backup first, so a bad update is never more than one click from undone.

## Schedules {#schedules}

Automation runs tasks on a timer: restarts, backups, commands and messages to players. Chain steps together, such as a warning in chat, a five minute wait, then a restart.

![The Automation page with scheduled restarts and backups](../images/automation.webp)
