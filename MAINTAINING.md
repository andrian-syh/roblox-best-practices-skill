# Maintaining

How guidance moves into this repository, and how a release is cut. For contributors, see [Contributing](README.md#contributing).

## Where the content comes from

The references are written in [roblox-optimum](https://github.com/andrian-syh/roblox-optimum), in the skills `eng-luau` and `studio-ops`, and arrive here in batches. A port is a one-way copy. Nothing here reads roblox-optimum when a user installs or runs the skill.

## Port from roblox-optimum

1. Check out roblox-optimum at the version you port, next to this repository, and create a branch here.
2. Run the port:

   ```bash
   node scripts/port-from-optimum.mjs ../roblox-optimum
   ```

   It replaces `roblox-best-practices/references/`, turns pointers to sibling skills into links, adds tables of contents, and rewrites the sentences listed in `REWRITES` that need a tool of the plugin.
3. Clear what the script reports. It exits with `1` when a line still needs the plugin, or when a sentence in `REWRITES` changed upstream. Fix a wrong or unclear line in roblox-optimum, and add only a plugin-specific sentence to `REWRITES`. Never edit a file in `references/`, because the next port replaces it.
4. Merge `SKILL.md` by hand. Take the invariant card from `AGENTS.md` of roblox-optimum, except the line on tool directives, which names no roblox-optimum directive here. Link every new reference.
5. Run `npm test`, then the [evaluations](evaluations/README.md). Update a scenario whose expected behavior changed.
6. Update the number of references in the README.

On Windows, compare `git diff --name-only` with `git diff --ignore-cr-at-eol --name-only`, and restore a file whose only change is its line endings.

## Dates and engine versions

Only `references/currency/` may hold a year. Each page there starts with a `Snapshot:` line that names the engine and Luau versions it was checked against. The weekly [Staleness workflow](.github/workflows/staleness.yml) reads those lines and the "Ported from roblox-optimum" line in the changelog, and opens an issue when upstream is newer. Refresh a fact in roblox-optimum, so that both repositories agree.

## Release

1. Choose the version by [Semantic Versioning](https://semver.org/spec/v2.0.0.html): major for a change to the invariant card or to required behavior, minor for new guidance, patch for corrections.
2. Set it with `npm version X.Y.Z --no-git-tag-version`, which also updates the lock file. Set it in the `*Skill version*` line and `metadata.version` of `SKILL.md`, and in the supported versions of [SECURITY.md](SECURITY.md). `npm test` fails when `SKILL.md` differs.
3. Move `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md) to a dated section, start it with "Ported from roblox-optimum X.Y.Z", and add the compare link.
4. Merge to `main`, wait for CI, tag `vX.Y.Z`, and push the tag. The installers download the newest tag, so users receive it at once.
