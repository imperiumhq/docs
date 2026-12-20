# Imperium docs

The documentation for [Imperium](https://github.com/imperiumhq), the open-source game server panel. Everything here is published on the docs site.

Spotted something wrong or missing? Every page has an **Edit this page** link that opens the file here, so you can fix it in a pull request without cloning anything.

## Layout

```
nav.json        the sidebar: groups, and the pages in each, in order
pages/*.md      one file per page
scripts/        the checker the site and pull requests run
```

## Check your change

You need Node 20 or newer.

```sh
node scripts/build.mjs
```

It prints `12 pages ok`, or a list of what to fix.

See [CONTRIBUTING.md](CONTRIBUTING.md) for how pages are written.

## Licence

The docs are licensed under [CC BY 4.0](LICENSE). The panel and daemon have their own licence, AGPL-3.0.
