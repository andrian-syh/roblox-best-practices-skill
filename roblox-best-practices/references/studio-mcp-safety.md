# Operating the Roblox Studio MCP: preflight and safety

MCP preflight, DataModel routing, irreversible operations, silent-failure read-backs, and token discipline. For recipes and capability maps, see [studio-mcp.md](studio-mcp.md).

## Contents

- [MCP preflight](#mcp-preflight)
- [Which DataModel a call reaches](#which-datamodel-a-call-reaches)
- [Irreversible operations](#irreversible-operations)
- [Calls that report success but change nothing](#calls-that-report-success-but-change-nothing)
- [Errors and when to stop](#errors-and-when-to-stop)
- [Running Luau through the tool](#running-luau-through-the-tool)
- [The Edit-context VM trap](#the-edit-context-vm-trap)
- [Roblox skills over MCP](#roblox-skills-over-mcp)
- [Token discipline](#token-discipline)
- [Auditing an existing place](#auditing-an-existing-place)
- [Snapshot note](#snapshot-note)

## MCP preflight

Run these four before the **first write or execute** of a session. Each is one cheap call that prevents an expensive mistake. The [session-start recipe](studio-mcp.md#recipes) is the short form.

1. **Which Studio?** Enumerate connected instances with the listing tool. One client can hold several Studio windows at once, and the documented way to target one is the **`studio_id` argument on each call**, not a separate "set active" tool (some older builds exposed one). The default target may not be the place the user means. Confirm before the first write.
2. **Which mode?** Query the Studio state. **`Edit` changes persist; `Server` and `Client` changes are discarded when play stops.** Never begin authoring work without knowing which one you are in.
3. **Does the target exist?** Before an edit, confirm the script path by reading or searching for it. Do not let an edit call be the thing that discovers a typo.
4. **Is this destructive?** If the operation deletes, overwrites broadly, publishes, or saves, confirm with the user first.

A call through `open_cloud_invoke` reaches the experience in the cloud, not the open place, so it has a preflight of its own ([open-cloud.md](open-cloud.md#preflight-for-a-cloud-call)).

When a sync tool owns the files, an MCP edit in Studio is not the end of the change. Under a filesystem-first tool (Rojo, Argon with two-way sync off) the next sync overwrites it, so edit the file instead. Under Azul, a git checkout while connected rewrites the place ([external-editors.md](external-editors.md)).

## Which DataModel a call reaches

Tools that take `datamodel_type` reach one DataModel per call. Read the allowed values from the schema; the table below is how to choose.

| You want to | Mode | Use |
|---|---|---|
| Edit a script, or create one that must persist | Edit | `multi_edit`, or `execute_luau` in `Edit` |
| Read or compile source, count, sweep the tree | Edit | `execute_luau` in `Edit` |
| Read what the running server or client holds | Play | `execute_luau` or `search_game_tree` in `Server` or `Client` |
| Reach a module's live state (services, registries) | Play | A probe Script in `ServerScriptService` or a LocalScript in `PlayerGui` ([verification.md](verification.md#studio-native--mcp-environments)) |
| Drive input or move the character | Play | Input and navigation tools in `Client` |

- `Edit` writes made while play runs stay in the place after play stops, and the place can be saved only once the playtest ends. Where a build still rejects `Edit` during play, stop play first, or use `Server` or `Client`.
- Only one Server and one Client DataModel are addressable, so a multi-client test cannot pick a second client window.
- Tools without a `datamodel_type` parameter, such as the script readers, read the edit place.

## Irreversible operations

MCP writes into a live place. Treat every write as permanent unless you have proven otherwise.

- **`Server` and `Client` work is discarded.** Anything created or edited in those DataModels disappears when play stops. Author in `Edit`. If you must change something on the running server or client, treat it as throwaway and re-apply it in `Edit` afterwards.
- **Confirm the active Studio instance before writing.** Writing to the wrong connected place is silent and easy.
- **A mistyped script path can create a new script instead of editing the intended one**, leaving an orphan and leaving the real bug unfixed. Verify the path first; treat script creation as a deliberate, announced act.
- **Undo after arbitrary Luau is a safety net, never the plan.** The official server runs each `execute_luau` call inside its own change-history recording, so one call is one undo step for the user, and `ChangeHistoryService:TryBeginRecording` inside the call returns `nil`. Other servers and other tools may not do this, and headless Studio has no undo at all, because `ChangeHistoryService` is off there: copy the file and save often. `Destroy`, `ClearAllChildren`, and mass property writes still count as permanent until an undo has been shown to restore them. Before a destructive run, count the affected instances and report the number, then get confirmation. Prefer a dry run that only reports what *would* change.
- **Inserted assets can contain malicious scripts.** After inserting anything from the Creator Store or an unknown source, inspect its descendants for scripts before playtesting. This is a long-standing Roblox attack vector, not a hypothetical.
- **Input simulation drives the real session.** Keyboard, mouse, and navigation calls act on the live Studio window; do not fire them speculatively.
- **Ask the user to save before wide-reaching changes.** The place is the user's working file, and a large refactor is worth a save point.
- **Never publish on your own initiative.** Publishing is outward-facing and affects live players.

## Calls that report success but change nothing

These return without an error while the place is unchanged or wrong. Each has a read-back that catches it.

| Call | What goes wrong | Do instead |
|---|---|---|
| `multi_edit` with `replace_all` | `old_string` is read as a Lua pattern. `?`, `.`, `-`, `%`, `(`, `[` are special, so `Icon: string?,` matches nothing. A `%` in `new_string` is special too | Escape those characters with `%`, or edit without `replace_all` using enough context to be unique |
| `multi_edit` on a path that does not exist | Creates a new script | Find the path first |
| `multi_edit` on a script named like a member of its parent (`Workspace.Remove`) | The call fails on the name lookup | Rename the script, or edit its `Source` through `execute_luau` |
| Assigning `.Source` from `execute_luau` | The change may not reach the script editor or a sync tool | `ScriptEditorService:UpdateSourceAsync(script, function(old) return new end)`, then read `#Source` in a second call |
| A bulk find-and-replace in Luau | A pattern slightly too narrow skips files without an error | Use plain find (`string.find(s, text, 1, true)`), log every miss, return the misses |
| A LocalScript put in `StarterPlayerScripts` during Play | Never runs: that folder is copied only when a player spawns | During play, parent a client probe to the player's `PlayerGui`, or create it in Edit before play |
| `script_read` or `script_grep` after an edit | Can return the old text | Confirm with `execute_luau` reading `.Source`, or `ScriptEditorService:GetEditorSource` for a script open in the editor |

## Errors and when to stop

| You see | It means | Do |
|---|---|---|
| A missing or invalid `studio_id` error | The call did not name a Studio | List the Studio instances and pass the id |
| The Studio listing is empty | The MCP toggle is off, the built-in plugin failed to load (common after joining a Team Create session), or the client failed to authenticate | Stop. Tell the user to restart Studio and check Manage MCP Servers. Do not retry in a loop |
| `Target is not reachable` during Play | A platform fault with Play-mode tools; it has come and gone between builds | Stop the playtest work and report it. Edit-mode calls may still work |
| `Edit` rejected | Play is running on a build that does not accept `Edit` writes during play | Stop play, or target `Server` or `Client` |
| `execute_luau` cannot `require`, or `_G` is nil | The execution thread is capability-restricted in this build | Read `.Source` and compile with `loadstring` instead, or use a probe Script in play |
| A scope "has not been granted", or 403 "Scope not authorized." from `open_cloud_invoke` | The user's MCP Permissions for this game withhold that scope | Stop. Ask the user to grant the one scope named. Never retry or route around it ([open-cloud.md](open-cloud.md#errors-and-when-to-stop)) |
| 401 from `open_cloud_invoke`, or 403 with the scope enabled | A 401 may be a stale token; a repeat, or a 403 with the scope on, means the endpoint does not accept the MCP token | Retry a 401 once. Otherwise stop and suggest the Creator Dashboard or the user's own API key |
| The same error twice in a row | The call or the environment is wrong, not unlucky | Stop and report. Never send the same failing call a third time |

## Running Luau through the tool

- **Studio freezes until the code yields.** No unbounded loop. A wait loop calls `task.wait()` inside it. Split heavy work into batches of about 1000 items with one `task.wait()` per batch.
- **Return the answer.** End the code with `return` and a short value: a count, a list of names, at most about 50 lines. Print only from scripts that run inside the game, and read those prints with the console tool.
- **Compile-check edits.** `loadstring(script.Source, script.Name)` compiles without running and catches a broken edit. One call can check several scripts.
- **Probe the thread once per session** before relying on `require` or `_G`: run `return typeof(_G), pcall(require, someModule)`. What the thread may do has changed between builds.
- **Line numbers:** split with `Source:split("\n")`. A `gmatch("[^\n]*")` loop yields an extra empty match per line.
- **Long source as a string:** pick a long-bracket level the text cannot close, such as `[==[ ... ]==]`. The first newline after the opening bracket is dropped.

## The Edit-context VM trap

The Edit-mode Luau execution context runs in a **separate VM from game scripts**. `require()` there produces a *fresh* module instance with empty state.

- Asserting on that state tells you nothing about the running game.
- Calling a module's init or setup function from that context can **double-register** handlers on real shared resources such as remotes and tags.
- The `Server` and `Client` execution contexts during play have their own module cache too. Reading and writing instances there is safe; asking a live service for its state is not.
- To assert on live game state, run a real `Script` or `LocalScript` inside the session, so it shares the game's module registry.

Full workflow and the injection pattern: [verification.md](verification.md#studio-native--mcp-environments).

## Roblox skills over MCP

Roblox skills are Markdown guides served by the official server: Roblox's own (named `rbx-`) and any the user wrote. The user can switch each one off in Studio, so the list differs per machine.

- Call `list_roblox_skills` once per session, after the session-start recipe. Before a task in a listed skill's area, load it with `get_roblox_skill` and follow its procedure. Never load a skill the task does not need: each one costs several thousand tokens.
- Areas seen in the 748 list: device testing (`rbx-device-simulator-lua`), runtime debugging (`rbx-debug`), profiling (`rbx-perf-profiling`, `rbx-luau-heap-profiling`), scene cost (`rbx-scene-analysis`), network conditions (`rbx-network-simulator`), unit tests (`rbx-unit-test`), analytics (`rbx-instrument-analytics`), live config (`rbx-configs-experimentation`), docs lookup (`rbx-docs-search`), streaming migration (`rbx-convert-to-streaming`), input (`rbx-input-action-system`), receipts (`rbx-process-receipt-misuse`), and Open Cloud (`rbx-open-cloud-usage`, `rbx-permissions`, `rbx-import-asset`, [open-cloud.md](open-cloud.md#what-the-tool-is)). Use the names the live list returns, not these.
- A Roblox skill gives procedure and current API names; it can still be wrong about what a tool reaches. In 748, `rbx-device-simulator-lua` said `execute_luau` cannot read `PlayerGui` during Play, and a probe showed it can. Probe a claim before building on it. The user's project conventions and this package win where they disagree.
- A skill is one Markdown file whose frontmatter holds `name`, `description` (what Assistant matches a request against), and `enabled`. The `rbx-` prefix is reserved for Roblox. Skills belong to the user's account, so one enabled skill applies in every place they open.
- A duplicated or copied skill stops receiving Roblox's updates.
- `create_skill` and `edit_skill` publish to the user's account immediately and apply in every place the user opens. Call them only when the user asks.

## Token discipline

Each of these is a common way to spend the user's budget without gaining information.

- **Grep before reading.** Locate the lines, then read that range. Reading a whole large script to find one function is the single biggest waste.
- **Filter every tree query.** Pass a start `path`, `max_depth`, and `head_limit`. An unfiltered walk from the root on a large place returns an enormous payload.
- **Do not poll.** If a wait or job-completion capability exists, use it. Repeatedly querying state or console output in a loop burns tokens and tells you little.
- **Respect truncation limits.** Search results cap out (commonly 10 names, 50 matches). A broad query silently hides matches and tempts a re-query. Narrow it instead. A whole-place sweep belongs in one `execute_luau` call over `GetDescendants`.
- **Know the host's ceiling.** Clients cap a single tool result, some near 25,000 tokens and some near 1 MB for images. Keep every result far below that: return counts and short lists, not dumps.
- **Batch reads.** One `execute_luau` call can concatenate several scripts' sources, or answer a question directly (a count, a match list), instead of one read per file.
- **Screenshots are a last resort.** Console output answers most verification questions far more cheaply. Capture the viewport only when the question is genuinely visual.
- **Reserve autonomous sub-tasks.** A subagent-style tool runs a whole sub-session. Do not use it for something a single inspect or grep answers.
- **Do not re-read what you already read.** Track what you have loaded this session.
- **Scope console reads.** Pull output around the action you just took, rather than an entire long session's log.
- **Generation jobs cost real resources.** Refine the prompt between attempts instead of regenerating repeatedly.

## Auditing an existing place

1. Scope it to named systems, not the whole place ([evaluation-matrix.md](evaluation-matrix.md)).
2. Answer what static reads can answer first: grep the remote handlers, the connection sites, and the store calls. Four of the six dimensions need no session at all.
3. Only then start a playtest, and only for the dimensions that require one.
4. Report which systems were skipped and which dimensions the evidence could not support.

## Snapshot note

Tool names and limits here reflect a **point-in-time snapshot** (dated in [currency/cloud-data-publishing.md](currency/cloud-data-publishing.md)) of the official built-in server as documented at `create.roblox.com/docs/studio/mcp` and as its live schemas showed, plus the known standalone lineage. They are an aid to interpretation, never an authority: the connected tool list and each tool's own schema always take precedence ([currency/cloud-data-publishing.md](currency/cloud-data-publishing.md)).

