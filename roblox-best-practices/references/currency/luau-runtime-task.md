# API currency: Luau runtime and task library

Snapshot: 10 December 2026. Luau 0.749 (4 December 2026); Engine and API dump 750. Rows changed on 22 December 2026 were rechecked against engine 751, Luau 0.751 (18 December 2026), and the docs. All rows were reviewed on 25 December 2026 against the same versions and the docs of 24 December 2026; a row that no source covers keeps its earlier date.

## Settled [GA] Luau features

`coroutine.finally` (RFC #187; never register on a `coroutine.wrap` coroutine); Script Editor method autocomplete and `require(instance:GetAttribute(...))` resolution (editor only); the `vector` library (native 32-bit 3-wide SIMD, distinct from `Vector3`); `table.clone`, `table.isfrozen`, `table.freeze` (freezes metatable lookup); `buffer` including `readbits`/`writebits` (1 GB ceiling); `math.map`, `math.lerp`, `math.isnan`/`isinf`/`isfinite`, constants `phi`, `sqrt2`, `e`, `nan`, `tau`; the `task` library (`wait`/`spawn`/`delay` globals stay deprecated); string interpolation backticks, generalized iteration, `continue`, compound assignment, `//`, if-expressions; `@deprecated` attribute; `const` bindings (freezes binding, not value); new type solver (default for `nocheck`/`nonstrict`, opt-in for `strict`) with `read`/`write` members, `pcall` inside `type function`, stricter generic bodies; cheaper `pcall`/`xpcall` (never strip `pcall` for cost); structured `LogService`, `Logger`, `Analytics Client CPU Time Breakdown`, `debug.profilebegin`/`profileend`, `debug.setmemorycategory`, `debug.dumpcodesize`; `CollectionService` `TagAdded`/`TagRemoved` (place-wide; per instance use `GetInstanceAddedSignal`); Server Authority and prediction introspection (off by default).

## Transitional Luau and runtime items

| Area | Status | Notes |
| :--- | :--- | :--- |
| `if local` / `if const` and `while local` / `while const` | **[GA]** 2 December 2026 | Live and Studio ([DevForum](https://devforum.roblox.com/t/4918297)). One name and value per condition, truthiness only, no multi-return. StyLua 2.6.0 and selene 0.32.0 parse `if local`; StyLua 2.7.0 and selene 0.33.0 also parse `while local`. |
| Private class fields | Experimental upstream | Runtime in Luau 0.744. Not announced for Roblox Studio. |
| `declare extern type` (replaces `declare class`) | **[Verify]** | Old spellings removed in Luau 0.727 (June 2026). Declaration files only. |
| `export` values and cyclic requires (Luau Modularity) | **[Studio Beta]** 12 November 2026 | Studio only ([DevForum](https://devforum.roblox.com/t/4988432)). Keep `local M = {} ... return M` in shipping code. |
| Native codegen (`--!native`, `@native`) | Disabled 8 December 2026 | Staff ETA (12 December 2026): the 5 January 2027 release ([DevForum](https://devforum.roblox.com/t/5023237)). Recheck after that date. Keep attributes in existing code; do not claim speedups until restored. |
| Shared `self` type; exact table types | Rejected | RFC #193 (13 October 2026): per-method `self` annotations stay. RFC #11 closed unmerged. |
| User-defined `type function`, `keyof`, `issubtypeof` | **[Verify]**, new solver | `issubtypeof` in Luau 0.724 (June 2026). |
| `class` syntax | RFC merged only | RFC #191 behind `DebugLuauUserDefinedClasses` flags. Keep metatable OOP. |
| Require aliases (`.config`) | **[GA]** 7 December 2026 | A ModuleScript named `.config` returns `{ luau = { aliases = { Shared = "./Shared" } } }`; paths resolve from its location and the nearest `.config` up the tree wins ([DevForum](https://devforum.roblox.com/t/5022154)). |
| `SerializationService:SerializeValue`/`DeserializeValue` | **[GA]** 16 December 2026 | Synchronous, to and from `buffer`, on server, client, and plugin. No Instances, functions, or cycles; a mixed table keeps only its array part ([DevForum](https://devforum.roblox.com/t/5035493)). |
| `@noinline` | Experimental | Upstream Luau 0.749; the release notes list it as on in Studio only. Do not write it. |
| 64-bit integer type | Cancelled | RFC PR #269 withdrew it; Luau 0.747 removed the code. |
| `buffer.readvectorf32x2`/`x3`, `buffer.writevectorf32x2`/`x3` | **[GA]** | Documented and checked in Studio 751; an `x2` read sets Z to 0. |
| `DataModel.ServerLowMemoryWarning` | **[GA]** | Dump 745; live 2 November 2026 ([DevForum](https://devforum.roblox.com/t/4972486), titled `ServerMemoryWarning`; dump wins). Re-fires every 60 s. |
| `TestService` suite runner (`RegisterSuite`, `RegisterTest`, `RunTestsAsync`, `TestSuite`, `TestCase`, `TestResult`) | **[GA]** | v741 to v745; reference pages now exist. `RegisterTest(testName, callback, options?)`, `TestCase:Require`/`Check(actual, expected, message?)` (old form `RequireLegacy`), `TestExecutionContext:Skip(reason)`. |
| `CollectionService:CreateCollection(query, root?)`, `GetCollections`, `Collection` | **[Verify]**, not enabled | v734, still pending in the release notes. Documented: `Enabled`, `Query`, `Root`, `ForEach`, `GetCount`, `Destroy`, and one-time `On…` callbacks, with none for `BindToSimulation` (no `Id`, `GetSize`). Studio 745 raises `Collections are not enabled`. Keep tag signals. |
| `InstanceHandle` attributes | **[GA]** 24 September 2026 | `InstanceHandle.new(instance?)`, `Get()`, `Wait(timeout?)`. Pass a timeout to `Wait` ([DevForum](https://devforum.roblox.com/t/4753441)). |
| Old type solver | Kept only through 2026 | Staff promise ([DevForum](https://devforum.roblox.com/t/4084991)); no removal date announced. `--!strict` still defaults to it: opt in with `UseNewLuauTypeSolver` and fix the new errors. |
| Script capabilities (`Workspace.SandboxedInstanceMode = Experimental`) | **[Beta]** | Never a production default unasked. |

Not for Roblox despite upstream Luau release notes: embedder C APIs (`lua_memorydump`, `lua_callhook`), and double-precision vector builds. Built-in require aliases (`@self`, `@game`) and custom `.config` aliases apply; `.luaurc` is not read inside the DataModel. Experiences opted into `PlayerScriptsUseInputActionSystem` can also `require("@rbx/PlayerModule")`.

## Performance figures from official docs

Quote these from `create.roblox.com/docs/performance-optimization`:

| Figure | Value |
| :--- | :--- |
| Frame budget | 60 FPS = 16.67 ms; 30 = 33.33 ms, 120 = 8.33 ms, 240 = 4.17 ms |
| Scene budget | Under 1,000 draw calls and 1,000,000 triangles in a worked example for one baseline device, not a platform limit |
| Server memory | `6.25 GiB + (100 MiB * largest_number_of_connected_players)`; keep below 50%; not released when players leave |
| Server frame rate | Heartbeat is capped at 60 (Server Jobs > Heartbeat > Steps Per Sec) |
| Client crash rate | Sample alerts fire above 2% overall and 3% on phones and tablets |
| Device distribution | About 65% Android (60% at 2 to 4 GB RAM, 35% at 4 to 8 GB); 50%+ at 10,000 to 20,000 Passmark |
| Thermal test | 10 to 15 minutes of active play |
| GPU wait | Red above 2.5 ms in MicroProfiler |
| Textures | At most 512x512 environment, at most 256x256 minor images |
| MicroProfiler captures | Server up to 60 frames, up to 4 s delay; mobile web UI 30 frames |

This skill's starting heuristics (present as starting points, never as platform limits): Script Profiler candidates at `Self Time > 5%` or `Total Time > 15%`, throttling slow work to `5-10 Hz`, pooling above about 1 spawn per second, `30-50 KB/s` client bandwidth, and `400-500 MB` low-tier client RAM. Roblox publishes no per-tag millisecond budget; a MicroProfiler tag is a finding only when it dominates a frame that missed its target, judged against the place's own baseline.

## Promotion paths and maintenance

- **Luau:** a feature moves from `RFC merged` to `upstream released` (numbered `luau-lang/luau` tag), then `[Verify]`, then `[GA]` (Roblox release note, DevForum announcement, or Studio test). Upstream release alone never makes a row `[GA]`.
- **Engine:** `release note` to `[Undocumented]` (present in API dump with version) to `[GA]` (documented on Creator Docs).
- **Never demote or delete a row because a reference page lacks it.** Only the API dump retires a member.

## Deprecated and removed Luau and runtime APIs

| Deprecated or removed | Use instead |
| :--- | :--- |
| `wait`, `spawn`, `delay`, lowercase `:connect`/`:wait` | `task.*`, `:Connect`/`:Wait` (`tick` is discouraged: `os.clock`/`os.time`) |
| `getfenv`, `setfenv` | `debug.info` for introspection; nothing replaces `setfenv`, and both disable script optimizations |
| `table.getn`, `table.foreach`/`foreachi` | `#t`; a `for` loop |
| `collectgarbage` | `gcinfo()` for the heap size |
| `CollectionService:GetCollection` | `CollectionService:GetTagged` |
| `TestService:RegisterTestLegacy` | `TestService:RegisterTest(testName, callback, options)` |
| Lowercase `findFirstChild`, `isDescendantOf`, `Debris:addItem`, `game:service` | PascalCase `FindFirstChild`, `IsDescendantOf`, `Debris:AddItem`, `game:GetService` |
| `Players:playerFromCharacter`/`getPlayers`/`players` | `Players:GetPlayerFromCharacter` or `Players:GetPlayers` |
| `BasePart.siz` (v736), `Part.shap` (v731) | Removed; use `Size` and `Shape` |
