# Operating the Roblox Studio MCP: capabilities and recipes

How to drive a Studio MCP connection safely. For preflight checks, DataModel routing, irreversible operations, and token discipline, see [studio-mcp-safety.md](studio-mcp-safety.md).

## Contents

- [Ground truth rules](#ground-truth-rules)
- [Recipes](#recipes)
- [When no MCP tools are present](#when-no-mcp-tools-are-present)
- [Identify the variant once per session](#identify-the-variant-once-per-session)
- [Capability map](#capability-map)

## Ground truth rules

**1. The connected tool list wins over this document.** Whatever tools are actually available in the session are the authority. This file helps you interpret them; it never decides what exists.

**2. Never call a tool you have not confirmed is present, and never invent parameters.** Read the tool's schema before the first call. Some harnesses list tool names first and load schemas on request, so a visible name is not a known signature. Copy parameter names from the schema: `old_string` is not `old_str`.

**3. Safety attaches to the capability, not the tool name.** "Execute arbitrary Luau" is equally dangerous whether the tool is called `execute_luau` or `run_code`. Classify by what a tool *does*, then apply the matching rule below.

**4. Never tell the user a tool does not exist** because it is missing from this file. Roblox ships continuously and the MCP ecosystem includes forks and custom servers. Absence here is not evidence of absence.

**5. Check what you actually have, every session, before the first call.** Tool sets change between Studio builds and between servers, and a session inherits nothing from the last one. Enumerate the connected tools, classify them ([below](studio-mcp.md#identify-the-variant-once-per-session)), and cache that for the session. Never assume the set from memory, from this file, or from a previous conversation.

**6. The connection is a real permission grant.** Roblox states it plainly: an MCP client can read and modify content in any place the user can open in Studio, not only the open one, so only trusted clients should be connected. That is the user's decision to make, not something to encourage; what it means for you is that every write lands in the user's actual working file ([Irreversible operations](studio-mcp-safety.md#irreversible-operations)). The MCP Permissions page in Assistant Settings gates `open_cloud_invoke`, plus `DataStoreService`, `MemoryStoreService`, and `HttpService` reached from `execute_luau`; it does not gate edits to the open place or other Luau ([open-cloud.md](open-cloud.md#what-the-permissions-do-and-do-not-gate)).

**7. A write is not done until a read shows it.** Several calls return success while nothing changed ([list](studio-mcp-safety.md#calls-that-report-success-but-change-nothing)). After every write, read the result back in a separate call.

## Recipes

Follow these in order. Each step is one call unless it says otherwise. Stop at the stop condition; do not improvise around it.

**Session start** (once, at most four calls)
1. List the connected Studio instances. Note the `studio_id` of the place the user means. If several match or none does, ask.
2. Read the Studio state: Edit or Play.
3. Know who owns the files: a sync tool (Rojo, Argon, Script Sync, Azul) or Studio alone ([external-editors.md](external-editors.md)).
4. Write these three facts down in your reply. Write them again after any context compaction, before the next write.

Stop if the listing is empty or the place is unclear. Go to [Errors and when to stop](studio-mcp-safety.md#errors-and-when-to-stop).

**Read a script**
1. Grep or search for the symbol.
2. Read only the lines around the match.

Stop when you have the lines you need. Never read a whole large script to find one function.

**Edit a script**
1. Confirm the mode is Edit.
2. Read the exact lines you will change. Copy `old_string` from that read, including tabs.
3. Send one edit call with every change to that script.
4. Read the changed lines back. Compile-check with `loadstring` when the tool allows ([below](studio-mcp-safety.md#running-luau-through-the-tool)).

Stop if the read-back differs from what you sent. Report it; do not retry the same call.

**Change many scripts or instances**
1. Dry run: return the count and the list of what would change. Change nothing.
2. Show the count to the user. Get confirmation when anything is deleted or overwritten.
3. Write in one call, so the whole change is one undo step ([below](studio-mcp-safety.md#irreversible-operations)).
4. Read back: return the count that changed and every miss.

Stop if the miss list is not empty. Do not delete the old thing until the miss list is empty.

**Playtest**
1. Decide where the probe runs: a Script made in Edit before play, or one parented during play to `ServerScriptService` (Server) or the player's `PlayerGui` (Client).
2. Write down the console line that will settle the question.
3. Start play. Read console output once. Stop play.
4. Remove any probe scripts made in Edit mode. Scripts made in `Server` or `Client` vanish when play stops.

Stop after one run answers or refuses to answer. Do not poll a property to catch an animation.

**Generate an asset**
1. Call the generator once.
2. If it returned a job id, call the wait tool once.

Stop after one result. Change the prompt before generating again.

## When no MCP tools are present

If the user expects a Studio connection and no MCP tools are in your session, the server is probably off rather than broken. It ships **inside Studio**: **Assistant > … > Manage MCP Servers > Enable Studio as MCP server**. Quick connect covers Claude Code, Claude Desktop, Codex CLI, Cursor, Gemini CLI, VS Code, and Antigravity, and any client speaking `stdio` transport can attach.

Say that once, then continue in whatever environment you actually have. A filesystem or Rojo project needs no MCP at all, and the file-based tools are usually the better path when one exists.

## Identify the variant once per session

Read the available tools and classify. Cache the result for the session, the same way the community-library and Server Authority checks are cached ([SKILL.md](../SKILL.md#session-setup-decide-once-then-cache)).

| Variant | Signature tools | Treatment |
|---|---|---|
| **Official built-in Studio MCP** (assume this by default) | Scripts: `script_read`, `multi_edit`, `script_search`, `script_grep` · Exploration: `search_game_tree`, `inspect_instance`, `subagent` · Execution: `execute_luau` · Playtest: `get_studio_state`, `start_stop_play`, `get_console_output`, `screen_capture`, `video_capture` · Input: `character_navigation`, `user_keyboard_input`, `user_mouse_input` · Generation: `generate_animation`, `generate_mesh`, `generate_material`, `generate_procedural_model`, `generate_texture`, `generate_scene`, `generate_avatar`, `auto_setup_avatar`, `segment_mesh`, `wait_job_finished`, `search_asset`, `insert_asset`, `upload_image`, `store_image` · Cloud: `open_cloud_invoke` · Reference: `http_get`, `list_roblox_skills`, `get_roblox_skill` (the docs and earlier builds: `list_skills`, `skill`) · Skills: `create_skill`, `edit_skill` · Session: `list_roblox_studios`, `list_place`, `open_place`, `close_place`, `save_place` · Permissions: `get_permissions`, `request_permission_change` · Feedback: `submit_feedback`. The exact set varies by build, and the server can add tools during a session | Full guidance below applies |
| **Standalone Rust server** (`Roblox/studio-rust-mcp-server`, archived; Roblox recommends the built-in server) | `run_code`, `insert_model`, `run_script_in_play_mode`, `get_studio_mode` | Narrower capability set; map through the capability table |
| **Community, custom, or fork** | A mix, or names outside both sets | Rely entirely on each tool's own schema |

The official built-in server is the common case and the one Roblox recommends. Assume it, but verify against what you actually see. Its tools are implemented by Studio's built-in Assistant plugin, which updates without a Studio release, so behaviour can change between two sessions on the same build.

### When a tool is unfamiliar or missing

| Situation | Reading | Action |
|---|---|---|
| An expected official tool is **absent** | Likely an **older build** of the official server, or a different variant | Do not conclude the setup is broken. Find another tool with the equivalent capability; if none exists, tell the user what you cannot do |
| An **unknown tool** is present | Either an official tool **newer** than this snapshot, or a community server's own | Read its description and schema. **Never infer semantics from the name alone** |
| Names match the **Rust standalone** lineage | The archived standalone server | Map through the capability table; do not expect the official tool set. Suggest the built-in Studio MCP server once, since the archived one gets no fixes |
| Nothing matches anything known | A custom server | Treat side effects as **unknown until the schema proves otherwise** |

**Extra caution:** for any unfamiliar tool whose name suggests `publish`, `save`, `delete`, `clear`, `reset`, or `overwrite`, confirm with the user before calling it, regardless of how harmless the description sounds. These are the calls that cannot be walked back. A generic HTTP or API tool hides its effect in its arguments, so classify each call by method and path instead of by the tool name ([open-cloud.md](open-cloud.md#classify-every-call-before-sending-it)).

## Capability map

Attach the rules to the capability. Blank cells mean no dedicated tool is known for that variant, not that the capability is impossible; it may be reachable through Luau execution.

| Capability | Official | Rust standalone | Primary risk | Token discipline |
|---|---|---|---|---|
| Read a script | `script_read` (line ranges) | via `run_code` | A partial read can be refused; read the range through `execute_luau` instead | Locate with grep first, then read a range. Do not pull whole files |
| Search scripts or patterns | `script_search` (max 10) · `script_grep` (max 50) | None | Results truncate **silently**; grep line numbers can be off | Narrow the query rather than repeating a broad one |
| Write or edit a script | `multi_edit` (Edit only) | via `run_code` | **Creates a new script when the path is mistyped**; `replace_all` reads a pattern ([below](studio-mcp-safety.md#calls-that-report-success-but-change-nothing)) | Batch multiple edits into one call |
| Execute Luau | `execute_luau` (Edit / Client / Server) | `run_code`, `run_script_in_play_mode` | **Freezes Studio until it yields; undo is not guaranteed; the Edit context is a separate VM** | Return a short answer; do not use for what an inspect call answers |
| Explore the data model | `search_game_tree`, `inspect_instance` | via `run_code` | None | Always pass a start path and a depth; widen only if needed |
| Autonomous sub-task | `subagent` (explore / playtest) | None | Expensive; a full sub-run. A playtest subagent can report a false pass | Only for genuinely multi-step exploration; confirm a pass with console output or a state read |
| Control playtesting | `start_stop_play`, `get_studio_state` | `start_stop_play`, `get_studio_mode` | **`Server` and `Client` changes are discarded; `Edit` changes persist** | The same tools start, stop, list, and join Team Tests. A playtest follows a teleport to another place of the same experience and reads that server's output. Check state once at the start and once after your own start or stop; never poll |
| Read console output | `get_console_output` | `get_console_output` | None | Capture around the action, not the whole session |
| Capture the viewport | `screen_capture` (still); video during a playtest through `screen_capture` or `video_capture`, whichever the connected schema offers (start, then stop, returns file paths) | None | Omits some UI during Play (BillboardGui, default ProximityPrompt, top bar, sometimes a ScreenGui) | Record video only for motion or timing a few stills cannot show, or when asked. Images are costly. Prove UI by reading properties from the Client DataModel |
| Insert an asset | `insert_asset`, `search_asset` | `insert_model` | **Free models can carry backdoor scripts** | None |
| Generate assets | `generate_mesh`, `generate_material`, `generate_procedural_model`, `generate_scene`, `generate_avatar`, `wait_job_finished` | None | None | Each generation is a billed or capped job. Iterate the prompt, do not spam generate; a generate tool that takes `async: true` returns a job id at once, and `wait_job_finished` collects the result |
| Re-texture or split a mesh | `generate_texture`, `segment_mesh` | None | **`generate_texture` replaces the source mesh in place**; name it as irreversible before calling | `segment_mesh` leaves the source and inserts a new Model of up to 5 named parts beside it |
| Convert local images to asset URIs | `store_image`, `upload_image` | None | Uploads leave the local machine | Only when a tool demands an `IMAGEID_<id>` argument |
| Simulate input | `character_navigation`, `user_keyboard_input`, `user_mouse_input` (Client only) | None | Drives the real session | None |
| Call a Roblox web API | `open_cloud_invoke` | None | **Reaches live servers, prices, bans, and publishing; Studio shows no dialog before a granted write. Asset uploads are permanent** | Classify every call R, W, or X first ([open-cloud.md](open-cloud.md)). Use page sizes and specific paths; never list from a large root. Data stores and memory stores are not reached here: use `DataStoreService` and `MemoryStoreService` from `execute_luau`, which change live data under the same W and X rules |
| Fetch documentation | `http_get`, `list_roblox_skills`, `get_roblox_skill`; `get_best_practices` (which engine systems to build on and what they replace; live but undocumented, see [currency/engine-physics-world.md](currency/engine-physics-world.md)) | None | None | Fetch `https://create.roblox.com/docs/en-us/reference/engine/classes/<Class>.md` and grep the member for **semantics**. **Absence from a docs page never settles nonexistence**: the site trails the engine, so existence is settled by the API dump or an in-Studio probe ([currency/engine-physics-world.md](currency/engine-physics-world.md)). Roblox skills are covered [below](studio-mcp-safety.md#roblox-skills-over-mcp) |
| Create or change a Roblox skill | `create_skill`, `edit_skill` | None | Publishes to the user's account at once and applies in every place they open | Only when the user asks |
| Save the place | `save_place` | None | Saves like Ctrl+S, with a note in version history; never publishes. A place never saved needs the user to save it once | Save after a verified change, with a note naming it |
| Publish the place | Build-dependent; read the tool schemas | None | Ships the place to live players | Only when the user asks. Studio asks for confirmation, needs `universe:write` and `universe:publish`, and cannot publish from a Team Create session |
| Report a tool problem | `submit_feedback` | None | Sends a report to the Studio team | Only for a tool that failed; tell the user each time and stop when asked |
| Open, save, or close a place | `list_place` (start page only), `open_place` (place id or absolute `.rbxl`/`.rbxlx` path, or a template id), `save_place`, `close_place` | None | **`open_place` and `close_place` change which place every later call reaches; `close_place` can give the instance a new `studio_id`** and shows Studio's save prompt for unsaved changes, waiting up to 60 seconds for the user | Never open or close a place unasked. After either, list the Studios again and restate the three session facts before the next write |
| Inspect plugin windows | `list_plugin_guis`, `capture_plugin_gui` (live but undocumented) | None | Images are costly | Only when the task is about a plugin's own UI |
| Manage sessions | `list_roblox_studios` (name, `studio_id`, `placeId`, and for a published place `universeId`), plus a **`studio_id` argument carried by the individual tools** | None | **Wrong instance means the wrong place** | One listing per session; pass the id rather than re-listing |

