# Contributing to the docs

Thanks for helping. Small fixes are just as welcome as new pages.

## Making a change

1. Fork the repo, or use **Edit this page** on the docs site.
2. Make your change on a new branch.
3. Run `node scripts/build.mjs` and make sure it passes.
4. Open a pull request. Say what you changed and why.

A maintainer reviews every pull request before it goes live.

## How a page is written

Each page starts with a title and a lede, the one-line summary under the title:

```md
---
title: Backups
lede: Take a backup by hand or on a schedule, and restore one in a click.
---
```

After that, a page is made of sections. Each section starts with a `##` heading. The part in braces is the link anchor; leave it out and one is made from the heading.

```md
## Restoring {#restore}
```

Inside a section you can use:

- Paragraphs, separated by a blank line.
- Bullet lists, with `- ` at the start of each line.
- Numbered steps, with `1. `, `2. ` and so on.
- Code blocks, with an optional label shown above them:

````md
```sh title="Terminal"
curl -fsSL rcon.sh | sh
```
````

There is no `#` heading in the page body: the title comes from the top block.

## Adding a page

1. Add `pages/your-page.md`.
2. Add `your-page` to a group in `nav.json`, where you want it in the sidebar.

The file name becomes the address: `pages/backups.md` is `/docs/backups`.

## Style

- Write for someone running their first server. Explain what a step does, not only what to type.
- Short sentences. Plain words.
- Use real commands that work. Never put real tokens, passwords or IP addresses in examples.
- Name things the way the panel names them, such as **Settings** or **Backups**.

## Questions

Open an issue, or ask in our Discord.
