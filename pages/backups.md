---
title: Backups and schedules
lede: "Keep copies you can restore in one click, and let routine work run itself."
---

## Backups {#backups}

Take a backup any time from the Backups page. Each server keeps a set number, and the oldest are removed as new ones come in. Restoring stops the server, puts the files back and starts it again.

![The Backups page with a size chart, the schedule and recent backups](../images/backups.webp "Scheduled backups go offsite to Backblaze B2, so a dead node loses nothing.")

Version changes, wipes and framework installs take a backup first, so a bad update is never more than one click from undone.

## Schedules {#schedules}

Automation runs tasks on a timer: restarts, backups, commands and messages to players. Chain steps together, such as a warning in chat, a five minute wait, then a restart.

![The Automation page with scheduled restarts and backups](../images/automation.webp)
