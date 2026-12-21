---
title: Packing and signing
lede: "Check, pack and sign an .imp file with the imperium-plugin command line tool."
---

## The .imp file {#imp}

A plugin or theme ships as one `.imp` file. It is a zip with `imperium.json` at its root and your files next to it:

```txt title="acme.player-notes-1.2.0.imp"
imperium.json
icon.svg
client.js
server.js
```

Build your client and server bundles before packing. The tool zips what is in the folder. It does not compile anything.

## The command line tool {#cli}

`imperium-plugin` comes in `@imperiumpanel/plugin-cli`. Projects made with `create-imperium-plugin` already have it, so `bun run validate` and `bun run pack` work straight away, and `bunx imperium-plugin` runs any other command. The source is in [imperiumhq/plugins](https://github.com/imperiumhq/plugins/tree/main/cli).

- `validate <folder or file.imp>`: check the manifest and every file.
- `pack <folder> [-o out.imp] [--reproducible]`: zip the folder into an `.imp` and print its SHA-256. Add `--key key.pem --key-id id` to sign it too.
- `sign <file.imp> --key key.pem --key-id id`: write `file.imp.sig`.
- `verify <file.imp> <public key> [--key-id id]`: check `file.imp.sig` against a base64 public key.
- `keygen [name]`: make an Ed25519 signing key, `name.pem`, and print its public key. The name defaults to `imperium-signing`.

## Validate {#validate}

```sh title="Terminal"
imperium-plugin validate .
imperium-plugin validate acme.player-notes-1.2.0.imp
```

This checks `imperium.json` against [the manifest rules](/docs/plugins-manifest), checks that every path in it exists and, for an `.imp`, checks every package rule below. It prints each problem with the field it belongs to:

```txt title="Output"
error: imperium.json has problems:
  permissions.2: files.rw is not a permission. Use one of ui.server, ui.admin, ...
  network: The network permission needs at least one domain in network.
```

## Pack {#pack}

```sh title="Terminal"
imperium-plugin pack .
imperium-plugin pack . -o dist/notes.imp
imperium-plugin pack . --reproducible
```

`pack` validates the folder, then zips it. It skips `node_modules`, `.git`, `.DS_Store`, `Thumbs.db`, other `.imp` and `.imp.sig` files and `.pem` keys. It refuses symlinks. Entries are always sorted by path.

Without `-o`, the file is written next to the folder as `<id>-<version>.imp`. It prints the package's SHA-256:

```txt title="Output"
packed acme.player-notes 1.2.0: 4 files, 18342 bytes, reproducible
file    /home/dev/acme.player-notes-1.2.0.imp
sha256  5f1c0e...
unsigned (panels will show it as unverified)
```

## Reproducible packs {#reproducible}

With `--reproducible`, every entry gets the same timestamp, 1980-01-01, and the same file mode, `0644`. So the same source always gives the same bytes and the same SHA-256, on any machine. Without it, files keep their real modified time and mode.

The registry packs this way. Use it whenever you want your hash to match the one the registry builds, which you need to [get verified](/docs/plugins-verified).

## What the panel accepts {#limits}

The panel is strict about packages:

- Package size: up to 20 MB.
- Files: up to 1000.
- One file, unpacked: up to 16 MB.
- Everything, unpacked: up to 64 MB.
- Compression: stored or deflate only.

It also refuses packages with:

- paths that leave the package, such as `..`, absolute paths, `\` or `C:`
- symlinks or other special files
- encrypted entries, Zip64 or split archives
- the same name twice, ignoring case, or a file inside another file
- files that unpack to a different size than they claim
- files over 1 MB that compress more than 100 to 1

Nothing is written to disk until the whole package has passed.

## Signature files {#signatures}

A signature is a small JSON file that sits next to the package as `<file>.imp.sig`, never inside it:

```json title="acme.player-notes-1.2.0.imp.sig"
{
  "keyId": "imp-2026-1",
  "id": "acme.player-notes",
  "version": "1.2.0",
  "sha256": "5f1c0e...",
  "sig": "base64...",
  "signedAt": "2026-12-20T18:00:00.000Z"
}
```

`sig` is an Ed25519 signature over this UTF-8 text. Lines end in `\n` and there is nothing after the hash:

```txt title="Signed text"
imperium-plugin-v1
acme.player-notes
1.2.0
5f1c0e...
```

Panels only trust the Imperium registry's keys, which are built into the panel. So the only signatures that make a plugin **Verified by Imperium** are the ones the registry makes after review.

## Signing with your own key {#own-key}

You can still sign with your own key, for example to test your release pipeline, or for a panel fork that pins your key:

```sh title="Terminal"
imperium-plugin keygen acme
imperium-plugin sign acme.player-notes-1.2.0.imp --key acme.pem --key-id acme-1
imperium-plugin verify acme.player-notes-1.2.0.imp <public key>
```

`keygen` writes `acme.pem`, readable only by you, and prints the public key. Keep the `.pem` file secret and out of git. `pack . --key acme.pem --key-id acme-1` packs and signs in one step.

A stock panel shows a package signed with an unknown key as invalid and refuses it. So do not ship your own `.imp.sig` to people. Ship the package alone, or with the registry's signature.

## Checking a signature by hand {#verify}

You do not have to take the panel's word for it. With the tool, pass the registry's public key for the signature's `keyId`. It is listed in the [registry's README](https://github.com/imperiumhq/registry) and in the panel source.

```sh title="Terminal"
imperium-plugin verify acme.player-notes-1.2.0.imp <registry public key>
```

```txt title="Output"
signature ok: acme.player-notes 1.2.0, key imp-2026-1, signed 2026-12-20T18:00:00.000Z
```

Without the tool, check the same two things:

1. The SHA-256 of the `.imp` equals `sha256` in the signature file. Run `sha256sum acme.player-notes-1.2.0.imp` to see it.
2. `sig` is a valid Ed25519 signature, by the registry key, over the signed text above.

For example, with Bun or Node:

```ts title="verify.ts"
import { createPublicKey, verify } from 'node:crypto'
import { readFileSync } from 'node:fs'

const sig = JSON.parse(readFileSync('acme.player-notes-1.2.0.imp.sig', 'utf8'))
const key = createPublicKey({ key: Buffer.from(process.argv[2], 'base64'), format: 'der', type: 'spki' })
const message = Buffer.from(`imperium-plugin-v1\n${sig.id}\n${sig.version}\n${sig.sha256}`)
console.log(verify(null, message, key, Buffer.from(sig.sig, 'base64')))
```

Run it with `bun verify.ts <registry public key>`. It prints `true` when the signature is good.

You can also rebuild the package yourself: check out the commit from the registry's submission file, run its build command, run `imperium-plugin pack --reproducible`, and compare the hash with `sha256` in the signature.
