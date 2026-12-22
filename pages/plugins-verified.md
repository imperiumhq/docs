---
title: Getting verified
lede: "How Imperium reviews and signs plugins, how to submit yours, and how revocations work."
---

## What verified means {#meaning}

Anyone can make a plugin and anyone can install one. **Verified by Imperium** next to a plugin means:

- a maintainer read the source at a specific commit, plus the permissions and network domains it asks for
- the registry built that commit itself, with no secrets around, and got a package with a known SHA-256
- the registry signed that hash, and the package the admin installed has the same hash

It does not mean the plugin is bug free, or that Imperium supports it. It means someone other than the author looked at it, and the bytes were not swapped afterwards.

**Unverified, not reviewed by Imperium** means there is no registry signature. The plugin may be perfectly fine. Nobody from Imperium has looked at it.

A signature that does not check out is **invalid**, and the panel refuses the package.

## The registry {#registry}

The registry is the public repo [imperiumhq/registry](https://github.com/imperiumhq/registry). It holds no code and no binaries, only small files that point at your source.

1. You open a pull request that adds `plugins/<id>/<version>.json`.
2. CI checks out your commit in a job with no secrets, runs your build command and packs the result with `imperium-plugin pack --reproducible`. It validates the manifest, then comments with the permissions, network domains, package hash, and a diff of the source against your last verified version.
3. Maintainers review the source and the permissions.
4. On merge, a workflow in the protected `signing` environment rebuilds from the same commit, checks the hash matches the one that was reviewed, and signs it.
5. It publishes `<id>-<version>.imp` and `<id>-<version>.imp.sig` on a release named `<id>-<version>`, and updates the signed `index.json` and `revoked.json` on the release named `registry`, which is always marked latest.

A new plugin, a new permission or a new network domain needs two maintainer approvals. A version that adds nothing new needs one. Imperium's own plugins, with an id that starts with `imperium.`, need one approval too. The registry only takes those at the commit that the version's tag in the imperiumhq repo points at.

The signing key only lives as a secret in the `signing` environment, and only maintainers can approve a run.

## Before you submit {#prepare}

- Put your source in a public git repo.
- Make your build reproducible. Pin your dependencies with a lockfile, and do not write timestamps or random values into the bundle.
- Run the same pack the registry runs, twice, and check you get the same hash both times.

```sh title="Terminal"
imperium-plugin pack . --reproducible -o /tmp/a.imp
imperium-plugin pack . --reproducible -o /tmp/b.imp
```

## Submitting {#submit}

Add `plugins/acme.player-notes/1.2.0.json` to the registry. The folder is the `id` from `imperium.json`, and the file name is its `version`:

```json title="plugins/acme.player-notes/1.2.0.json"
{
  "$schema": "../../schema/submission.schema.json",
  "repo": "https://github.com/acme/player-notes",
  "commit": "3f9c2a1d8e7b6c5a4f3e2d1c0b9a8f7e6d5c4b3a",
  "build": "bun install --frozen-lockfile && bun run build",
  "sha256": "5f1c0e7d3b2a19f8e6c4d2b0a9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a190",
  "changelog": "Notes can now be pinned to the top."
}
```

- `repo`, required: a public https git address, without credentials.
- `commit`, required: the full 40 character commit hash, not a branch or tag.
- `sha256`, required: the SHA-256 that `imperium-plugin pack --reproducible` prints for that commit. If the review build gets a different hash, CI fails and prints the one it got.
- `path`: the folder that holds `imperium.json`, if it is not the repo root.
- `build`: one shell command, run from the repo root before packing. It must leave the files `imperium.json` points at in place. Leave it out if nothing needs building.
- `changelog`, required: keep it short. Say plainly if this version asks for a new permission or domain, and why.

CI also checks that the id and version in the path match the built package, that the version is higher than every version already in the registry, and that the pull request only touches that one file.

If review finds a problem, push a fix to your repo and update `commit` and `sha256` in the same pull request. Merged submission files never change. To fix a mistake after merge, submit a new version, or ask for a revocation.

## What the panel checks {#panel}

The panel has the registry's public keys built in, each under a `keyId` such as `imp-2026-1`. A new key ships in a panel release before it is ever used.

- **On install and on every start**, it checks the package hash against the signature and the built-in keys. On start it also checks every file on disk against the hashes from install. If something does not match, the plugin is turned off and admins get a notice.
- **Once a day**, it fetches the registry's signed `revoked.json`. If a plugin you have is on it, the panel turns it off at once and tells every admin why. A revoked version cannot be installed or turned back on.
- **Only allow verified plugins** is an admin setting, off by default on self-hosted panels. With it on, unverified packages cannot be installed or turned on, and any unverified plugin or theme that is on gets turned off. Hosts can force it with `PLUGINS_VERIFIED_ONLY=1`. Imperium Cloud does.

## First-party packages {#first-party}

A registry signature may name the package's source repo in a `source` field, covered by the signature. The panel installs a package whose id starts with `imperium.` only when:

- the signature checks out against a built-in Imperium key
- `source` is a repo under `https://github.com/imperiumhq/`

Anything else with such an id is refused with `reserved_id`, sideloaded or not. Signatures without `source` keep working for every other id.

## Revocations {#revocations}

`revoked.json` is signed with the same keys:

```json title="revoked.json"
{
  "keyId": "imp-2026-1",
  "payload": "{\"issuedAt\":\"2026-12-20T00:00:00.000Z\",\"entries\":[{\"id\":\"acme.player-notes\",\"versions\":\"<1.2.1\",\"reason\":\"Leaked the console to a third party.\"}]}",
  "sig": "base64..."
}
```

`sig` signs the UTF-8 text `imperium-revoked-v1`, a newline, then `payload` exactly as written. Each entry has a `reason` that admins see, and names one of:

- a package `sha256`
- an `id`, with an optional `versions` range such as `<1.2.1`
- a retired `keyId`, which revokes everything signed with it

Panels ignore a list that is not signed by a built-in key, or that is older than the one they already have.

## The registry index {#index}

The `registry` release also holds `index.json`, a signed list of every verified version. Panels and the tool read it from:

```txt title="Index address"
https://github.com/imperiumhq/registry/releases/latest/download/index.json
```

It uses the same envelope as `revoked.json`, but `sig` signs `imperium-index-v1`, a newline, then `payload`:

```json title="index.json"
{
  "keyId": "imp-2026-1",
  "payload": "{\"generatedAt\":\"2026-12-20T18:00:00.000Z\",\"plugins\":[{\"id\":\"acme.player-notes\",\"version\":\"1.2.0\",\"kind\":\"plugin\",\"sha256\":\"5f1c0e...\",\"permissions\":[\"servers.read\",\"players.read\",\"storage\",\"routes\",\"ui.server\"],\"network\":[],\"keyId\":\"imp-2026-1\",\"signedAt\":\"2026-12-20T18:00:00.000Z\",\"repo\":\"https://github.com/acme/player-notes\",\"commit\":\"3f9c2a1d8e7b6c5a4f3e2d1c0b9a8f7e6d5c4b3a\",\"url\":\"https://github.com/imperiumhq/registry/releases/download/acme.player-notes-1.2.0/acme.player-notes-1.2.0.imp\"}]}",
  "sig": "base64..."
}
```

Each entry has the package `sha256`, its `permissions` and `network` domains, the `keyId` and `signedAt` of its signature, the source `repo` and `commit`, and the download `url`. A revoked version stays in the list with a `revoked` reason.

## Reporting a problem {#report}

If you find a security problem in a verified plugin, report it privately to the Imperium maintainers, not in a public issue, so it can be revoked before it is widely known. See the [security policy](https://github.com/imperiumhq/.github/blob/main/SECURITY.md).
