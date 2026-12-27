#!/usr/bin/env node
/**
 * @file One-way port of the roblox-optimum references into this skill.
 *
 * roblox-optimum spreads the standard over several skills. This script joins the references of
 * `eng-luau` and `studio-ops` in `roblox-best-practices/references/`, turns each pointer to a
 * sibling skill into a local link, adds a table of contents to long files, and rewrites the few
 * sentences that need a tool of the plugin. SKILL.md is merged by hand. The roblox-optimum
 * checkout is only read, never written.
 *
 * Usage, from this repository's root:
 *   node scripts/port-from-optimum.mjs <path-to-roblox-optimum>
 *
 * Exit codes: 0 after a clean port, 1 when a line still needs the plugin, 2 on a wrong argument.
 * Procedure: MAINTAINING.md.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";

const SOURCES = ["packs/engineering/skills/eng-luau/references", "packs/core/skills/studio-ops/references"];
const TARGET = "roblox-best-practices";

/** Headings of the source skills, and the heading that holds the same text in this SKILL.md. */
const SKILL_ANCHORS = {
  "user-authority-and-session-defaults": "user-authority",
  "before-the-first-tool-call": "session-setup-decide-once-then-cache",
};

/** Sentences that rely on a plugin tool: file, text in roblox-optimum, text here. */
const REWRITES = [
  ["currency/cloud-data-publishing.md", " (or confirm via `roblox-optimum://references/live-currency.md` refreshed by `roblox-optimum sync`)", ""],
  ["luau-runtime.md", "the checker reports it as discouraged", "report it as Advisory"],
  ["patterns/network.md", " The checker reports `InvokeClient` on sight.", ""],
  ["style-rules.md", "**the checker reports one that has neither**", "**one that has neither is a finding**"],
  ["ui-design.md", ", as `check_ui_spec` applies", ""],
  ["ui-design.md", "check each token pair once with `check_ui_spec`", "check each token pair once with `Color3:GetContrastRatio`"],
  ["ui-design.md", "the same floor `check_ui_spec` uses", "the floor in the table above"],
  ["open-cloud.md", "How to read a call (the hook reads it the same way):", "How to read a call:"],
  ["open-cloud-workflows.md", "The hook sees only `open_cloud_invoke`, never `curl`. Before a shell call, pass its method, path, scopes, and `files` to `classify_open_cloud_call` (without the file or `universe:publish`, a place publish looks like an ordinary asset update), or read the table in", "A shell call with `curl` needs the same care as `open_cloud_invoke`. Read its method, path, scopes, and files against the table in"],
  ["open-cloud-workflows.md", "hand it to `data-analytics`", "read the funnels and retention next ([live-ops.md](live-ops.md))"],
  ["open-cloud-workflows.md", "Take the largest change to the skill that owns it: `data-analytics` for funnels and retention, `eng-debug` for errors and crashes.", "Take the largest change to the page that owns it: [live-ops.md](live-ops.md) for retention and funnels, [diagnosis.md](diagnosis.md) for errors and crashes."],
];

const SIBLING = /([\w/-]+\.md) \((?:see|in) `(?:studio-ops|eng-luau)`(?: (?:or|\/) `eng-review`)?\)/g;
const PLUGIN_ONLY = /`(?:eng|ugc|art|ui-ux|design|economy|growth|data|pm)-(?:luau|review|debug|3d|world|2d|systems|design|monetization|publishing|analytics|production)`|`(?:studio-ops|build-game|scout|auditor)`|roblox-optimum|\bcheck_(?:luau|ui_spec|asset_spec)\b|classify_open_cloud_call|get_standards|explain_finding|skill:\/\/|\$\{user_config/;
const OPTIONAL = /where \[?roblox-optimum\b.*\binstalled\b|roblox-optimum --check` where installed/i;
const CONTENTS_ABOVE_LINES = 100;

/** Stops with a message and exit code 2. */
function refuse(message) {
  console.error(message);
  process.exit(2);
}

/** Returns the anchor GitHub gives a heading, as validate-skill.py computes it. */
function slug(heading) {
  return heading.replace(/[`*]/g, "").trim().toLowerCase().replace(/[^\p{L}\p{N}_\s-]/gu, "").replaceAll(" ", "-");
}

/** Lists the level 2 headings of a page outside code blocks. */
function headings(text) {
  let fenced = false;
  return text.split("\n").filter((line) => {
    if (/^\s*```/.test(line)) fenced = !fenced;
    return !fenced && line.startsWith("## ");
  }).map((line) => line.slice(3).trim());
}

/** Puts a table of contents before the first section of a long page, replacing an older one. */
function withContents(text) {
  const bare = text.replace(/^## Contents\n[\s\S]*?(?=^## )/m, "");
  const sections = headings(bare);
  if (bare.split("\n").length <= CONTENTS_ABOVE_LINES || sections.length === 0) return bare;
  const list = sections.map((name) => `- [${name.replace(/`/g, "")}](#${slug(name)})`).join("\n");
  return bare.replace(/^## /m, `## Contents\n\n${list}\n\n## `);
}

const source = process.argv[2];
if (!source) refuse("usage: node scripts/port-from-optimum.mjs <path-to-roblox-optimum>");
for (const dir of SOURCES) if (!existsSync(join(source, dir))) refuse(`error: ${join(source, dir)} not found; is this a roblox-optimum 2.x checkout?`);
if (!existsSync(join(TARGET, "SKILL.md"))) refuse("error: run from this repository's root");

const pages = new Map();
for (const dir of SOURCES) {
  for (const entry of readdirSync(join(source, dir), { recursive: true })) {
    const name = String(entry).replaceAll("\\", "/");
    if (!name.endsWith(".md")) continue;
    if (pages.has(name)) refuse(`error: two source skills have a page named ${name}`);
    pages.set(name, readFileSync(join(source, dir, name), "utf8").replaceAll("\r\n", "\n"));
  }
}

const problems = [];
for (const [name, original] of pages) {
  let text = original.replace(SIBLING, (whole, page) => {
    const path = pages.has(page) ? page : posix.normalize(posix.join(posix.dirname(name), page));
    if (!pages.has(path)) problems.push(`${name}: points to ${page}, which is not ported`);
    return `[${page}](${posix.relative(posix.dirname(name), path)})`;
  });
  text = text.replace(/(SKILL\.md#)([\w-]+)/g, (whole, file, anchor) => file + (SKILL_ANCHORS[anchor] ?? anchor));
  for (const [file, from, to] of REWRITES.filter(([file]) => file === name)) {
    if (!text.includes(from)) problems.push(`${file}: the text to rewrite is gone: ${from.slice(0, 60)}`);
    text = text.replaceAll(from, to);
  }
  text.split("\n").forEach((line, index) => {
    if (PLUGIN_ONLY.test(line) && !OPTIONAL.test(line)) problems.push(`${name}:${index + 1}: needs the plugin: ${line.trim().slice(0, 140)}`);
  });
  pages.set(name, withContents(text));
}

rmSync(join(TARGET, "references"), { recursive: true, force: true });
for (const [name, text] of pages) {
  const path = join(TARGET, "references", name);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

const { version } = JSON.parse(readFileSync(join(source, "package.json"), "utf8"));
console.log(`ported ${pages.size} references from roblox-optimum ${version}`);
for (const problem of problems) console.log(`  - ${problem}`);
if (problems.length > 0) console.log("Fix the page in roblox-optimum, or add the sentence to REWRITES, and port again.");
process.exit(problems.length > 0 ? 1 : 0);
