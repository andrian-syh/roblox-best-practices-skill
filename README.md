<div align="center">

# roblox-best-practices-skill

Roblox and Luau coding standards packaged as one Agent Skill for AI coding assistants.

[![version](https://img.shields.io/github/package-json/v/andrian-syh/roblox-best-practices-skill?color=CB3837&label=version)](CHANGELOG.md)
[![CI](https://github.com/andrian-syh/roblox-best-practices-skill/actions/workflows/ci.yml/badge.svg)](https://github.com/andrian-syh/roblox-best-practices-skill/actions/workflows/ci.yml)
[![skills.sh](https://skills.sh/b/andrian-syh/roblox-best-practices-skill)](https://skills.sh/andrian-syh/roblox-best-practices-skill/roblox-best-practices)
[![standard](https://img.shields.io/badge/standard-Agent%20Skills-informational)](https://agentskills.io)
[![license](https://img.shields.io/github/license/andrian-syh/roblox-best-practices-skill?color=blue)](LICENSE)

</div>

Your agent loads the skill when you ask it to write, change, review, or fix Luau. The skill tells it how to lay out a script, what the server has to check, how player data is saved without losing it, and which Roblox limits apply. It assumes no framework, folder layout, or genre, and works in Claude Code, Cursor, Codex, Gemini CLI, Antigravity, Windsurf, Cline, Zed, and any other tool that reads the [Agent Skills](https://agentskills.io) format.

## Contents

- [Install](#install)
- [Usage](#usage)
- [What the skill covers](#what-the-skill-covers)
- [This skill or roblox-optimum](#this-skill-or-roblox-optimum)
- [Development](#development)
- [Contributing](#contributing)
- [Security](#security)
- [Acceptable use and disclaimer](#acceptable-use-and-disclaimer)
- [License](#license)

## Install

Windows PowerShell:

```powershell
irm https://raw.githubusercontent.com/andrian-syh/roblox-best-practices-skill/main/install.ps1 | iex
```

macOS and Linux:

```bash
curl -fsSL https://raw.githubusercontent.com/andrian-syh/roblox-best-practices-skill/main/install.sh | bash
```

[INSTALL.md](INSTALL.md) covers requirements, options, install locations, updates, and removal.

## Usage

Ask for what you want, for example "add a daily reward" or "coins reset when players rejoin". You can also call the skill by name, as in `/roblox-best-practices` in Claude Code.

A supervision level sets how often the agent stops to ask. Give it when you call the skill, or anywhere in a message:

| Argument | In a message | The agent |
|---|---|---|
| `ask` | `!ask` | Confirms every decision that matters |
| `bal` | `!bal` | Goes ahead and stops only for real ambiguity or wide changes. This is the default |
| `go` | `!go` | Decides by itself and lists its assumptions |

New files follow the conventions of the skill. In a project that has its own, the agent studies them first and proposes a standard that fits. Safety rules stay the same either way.

## What the skill covers

- **Script layout:** three sections in a fixed order, `VARIABLES`, `FUNCTIONS`, and `INITIALIZATION`, with less ceremony for small scripts.
- **Runtime rules:** the server checks every remote argument, every connection has an owner that cleans it up, saves survive a shutdown, and a purchase cannot pay twice.
- **22 blueprints for known systems:** player data, inventory, trading, products, daily rewards, combat, rounds, placement, pets, and more. Each gives the order of assembly, the ways it fails, and how to prove it works.
- **Reviews without false alarms:** three severities, a confidence gate, and a catalog of correct code that looks wrong.
- **Diagnosis before a fix:** a reported symptom is narrowed and confirmed before anything changes.
- **Studio and Open Cloud:** which tool to use, which calls have no undo, and how to classify an Open Cloud call before it is sent.
- **Sync and teams:** Script Sync, Rojo, Argon, Azul, and Lync, which side holds the source, and Git beside a place file.
- **Release and live game:** the check before publishing, the store page, age tiers, analytics, ads, and events.

[`SKILL.md`](roblox-best-practices/SKILL.md) is the only file an agent loads at the start, at about 4,100 tokens. It points to one of 53 references for each task. Dated facts about the engine and Luau stay in [`references/currency/`](roblox-best-practices/references/currency/), with the versions they were checked against.

## This skill or roblox-optimum

[roblox-optimum](https://github.com/andrian-syh/roblox-optimum) is the plugin these references come from. Install one of the two. Both together give an agent two copies of the same standard.

| | This skill | roblox-optimum |
|---|---|---|
| Runs in | Any agent that reads Agent Skills | Claude Code, Antigravity, Codex, and OpenCode as a plugin, others through portable files |
| Luau standards, blueprints, review, diagnosis, Studio, Open Cloud | Yes | Yes, released there first |
| Skills for UI design, 2D and 3D art, game economy, and production | No | Yes |
| Luau checker that runs after each edit | No | Yes |
| Hook that stops a dangerous Open Cloud call | No, the agent follows the written rules | Yes |
| Contents | Markdown only | Markdown, scripts, hooks, and an MCP server |

New guidance arrives here in batches. The [changelog](CHANGELOG.md) names the roblox-optimum version of each port, and says so when a pass finds that the skill was wrong.

## Development

```bash
npm test
```

This checks links and anchors, the size of `SKILL.md`, tables of contents, frontmatter, dates, and versions, and needs Python 3. CI runs the same check. [Evaluations](evaluations/README.md) describes the scenarios to run with a real agent, and [Maintaining](MAINTAINING.md) the port and release steps.

## Contributing

Issues and pull requests are welcome in the [issue tracker](https://github.com/andrian-syh/roblox-best-practices-skill/issues). Reports that the skill states something the engine no longer does are especially useful. File a wrong fact in the [roblox-optimum tracker](https://github.com/andrian-syh/roblox-optimum/issues) when you can, because the references are written there and arrive here with the next port.

## Security

The skill is text only: `SKILL.md` and Markdown references. It contains no binaries, scripts that the agent runs, or network calls. The installer only copies that folder into skills directories, and downloads come only from this GitHub repository. [SECURITY.md](SECURITY.md) lists exactly what the installer does, the official sources, and how to report a vulnerability or a malicious copy.

> [!WARNING]
> **This skill never asks you to download or run an executable.** It is plain Markdown, installed only from this repository. A copy that links to an `.exe`, a ZIP on a separate website, or a "release page" outside `github.com/andrian-syh` is not this project. Do not run it, and see [SECURITY.md](SECURITY.md#report-impersonation-or-malicious-copies).

## Acceptable use and disclaimer

This skill teaches AI agents to write correct, secure, and policy-compliant Roblox games. Do not use it, or any modified copy, to:

- build or distribute exploits, cheats, or tools that bypass Roblox security or anti-cheat systems;
- collect credentials, cookies, or personal data, or deliver malware;
- breach the [Roblox Terms of Use](https://en.help.roblox.com/hc/en-us/articles/115004647846) or [Community Standards](https://about.roblox.com/community-standards), or any law;
- impersonate this project or its author, or redistribute it with harmful content added.

The maintainer does not endorse, support, or accept responsibility for such use, or for any copy, fork, or package not published from the [official sources](SECURITY.md#official-sources). The software is provided "as is", without warranty of any kind, as stated in the [LICENSE](LICENSE). Output that an AI agent produces with this skill is the responsibility of the person who runs the agent: review it before you ship it.

This project is not affiliated with, endorsed by, or sponsored by Roblox Corporation. Roblox is a trademark of Roblox Corporation.

## License

MIT © Muhammad Andriansyah. See [LICENSE](LICENSE).
