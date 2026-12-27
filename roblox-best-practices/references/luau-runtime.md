# Luau runtime: task scheduling, events, and directives

Scheduler, deferred events, error handling, time APIs, attributes, and compiler warnings. For types, tables, and language idioms, see [luau-language.md](luau-language.md).

## Contents

- [Scheduling: the task library](#scheduling-the-task-library)
- [Deferred engine events](#deferred-engine-events)
- [Error handling](#error-handling)
- [Time APIs: one job each](#time-apis-one-job-each)
- [Attributes](#attributes)
- [The linter's vocabulary](#the-linters-vocabulary)

## Scheduling: the task library

- `task.spawn(fn, ...)` resumes the new thread **immediately** (the caller continues after the thread's first yield). `task.defer(fn, ...)` schedules it for the **end of the current resumption cycle**. Prefer `defer` when nothing depends on the code having run before the caller's next line: it batches better and avoids re-entrancy surprises; use `spawn` only when immediate execution is genuinely required.
- **Errors inside spawned/deferred/delayed threads do not propagate to the caller**: they only reach the output. Anything important launched this way carries its own `pcall`/`xpcall` with logging.
- `task.cancel(thread)` aborts a scheduled thread. Keep the handle for anything that may need aborting (delayed effects, timers) and cancel it in the owner's teardown: a pending `task.delay` on a destroyed object is a latent bug.

## Deferred engine events

`Workspace.SignalBehavior` decides whether a handler runs at fire time or later in the frame. **Read the property; never assume.** The enum value `Default` currently resolves to **Immediate** and is documented to become Deferred eventually, while new places from Roblox's templates ship set to **Deferred** and Server Authority forces it ([server-authority.md](server-authority.md)). Under Deferred:

- Handlers run at the next **resumption point** (input processing, `PreRender`, `PreAnimation`, `PreSimulation`, `PostSimulation`, `Heartbeat`, a `task.wait`/`spawn`/`delay`, or `BindToClose`), **not synchronously at fire time**. Never write code that assumes a handler's side effects are visible on the line after the state change that fired it.
- A connection made after a fire within the same resumption cycle does not receive that fire: connect before you cause the event.
- Re-entrant fire chains are depth-limited (10) and then dropped: recursive fire-inside-handler designs fail silently; restructure them as queues.
- `Instance.Destroying` handlers run after destruction has already completed: capture any state you need from the instance *before* it dies, not inside the handler.
- **`Disconnect()` and `Destroy()` are not the same teardown.** By the time you tear down, handler invocations may already be queued. `Disconnect()` drops every pending one. **Any other route (`Destroy()` on the instance included) disconnects just as immediately but still runs the handlers already queued.** So a listener torn down by destroying its instance can fire once more, against state the teardown has already dismantled. Where that matters, disconnect explicitly first, or make the handler re-check that its owner is still alive ([patterns/lifecycle.md](patterns/lifecycle.md)).

`AncestryDeferred` is a fourth value of the enum, not a typo: it defers only the events raised by ancestry changes and leaves everything else immediate. Treat a place set to it as Deferred for anything parenting-related and Immediate elsewhere.

Code that follows the skill's normal rules (connect at setup time, react to events, no hidden ordering dependencies) is automatically safe under both behaviors: this section matters when reviewing code that isn't.

## Error handling

- **Every `pcall` needs a handled failure branch.** `local ok, err = pcall(...)` where `ok == false` is silently ignored hides real bugs; log the error with context or recover explicitly. A genuinely ignorable failure (an optional cosmetic load) states its skip-safety in the function's Documentation Comment: the body carries no note ([section-layout.md](section-layout.md#in-body-comments-banned-self-documenting-code-instead)).
- For telemetry, use `xpcall(fn, function(err) return debug.traceback(tostring(err), 2) end)`: the handler runs at throw time so the stack is still live; a plain `pcall` has already unwound it.
- `assert(value, message)` evaluates `message` eagerly even on success: in hot paths use `if not value then error(...) end`, or keep the message a precomputed string, never a concatenation/format call.
- `error(msg, 2)` blames the *caller*: use level 2 in argument-validation helpers so the reported location is the misuse site. Error values may be tables (`error({ code = "NO_FUNDS" })`) for structured handling; document that contract wherever it's used.

## Time APIs: one job each

| API | Use for | Not for |
|---|---|---|
| `os.clock()` | Durations and benchmarks (monotonic, high precision) | Wall-clock timestamps |
| `time()` | Gameplay timers (seconds since this game instance began running) | Anything persisted across sessions |
| `os.time()` | Persistent timestamps (Unix epoch, UTC): offline progress, cooldown expiry in saved data | Sub-second precision |
| `DateTime` | Storing, formatting, and parsing calendar timestamps (timezone-safe) | None |
| `workspace:GetServerTimeNow()` | Client-server synchronized clock: lag compensation, synced countdowns | None |

`tick()` is discouraged, not deprecated: Roblox documents its issues (timezone-dependent wall clock) without tagging it. Replace it per the table; report it as Advisory.

## Attributes

Attributes are `@name` annotations placed before a function that adjust compiler, analyzer, or runtime behavior. **They are not user-definable**: only the documented set exists, so never invent one. The parameterized form is `@[name(...)]` with literal arguments, or `@[name {...}]` for one table, and several attributes may share a single `@[]` block.

Two are documented today:

| Attribute | Parameters | Effect |
|---|---|---|
| `@native` | none | Compiles this one function natively. Does **not** apply recursively to nested functions. |
| `@deprecated` | `use`, `reason` (both optional) | Linter warning at every call site, plus deprecated styling in autocomplete/LSP. |

### Script directives

Directives are comments beginning with `!` on the first lines of a script, and they are the whole set: there is no user-defined directive:

| Directive | Effect |
|---|---|
| `--!strict` / `--!nonstrict` / `--!nocheck` | Type-checking mode. Opt-in only; never added on this skill's initiative ([style-rules.md](style-rules.md)) |
| `--!native` | Native code generation for the whole script |
| `--!optimize 0` / `1` / `2` | Bytecode optimization level: disabled, baseline, enhanced. Live games default to `2` and Studio testing to `1`; leave the default |
| `--!nolint` | Suppresses lint warnings. A blunt instrument: prefer fixing the warning, and never add it to silence a real one |

Studio also bolds the word after `TODO` in a comment, which makes `-- TODO fix the respawn race` findable. That is a marker, not prose commentary: the in-body comment ban still holds for delivered code ([section-layout.md](section-layout.md#in-body-comments-banned-self-documenting-code-instead)).

### `@native` and native codegen

- **Native codegen can be switched off by Roblox.** Staff disabled it while fixing issues ([currency/luau-runtime-task.md](currency/luau-runtime-task.md)), so the attributes then compile nothing. Native code runs only in server scripts and in client scripts on Android devices. Keep them in existing code and never remove them as a fix; do not claim or benchmark a native speedup until it is restored.
- `--!native` for whole compute-heavy ModuleScripts, per [performance.md](performance.md#cpu): don't scatter it; it costs memory.
- The `@native` **function attribute** compiles just one function natively, finer-grained than the whole-script directive; prefer it when a single hot function qualifies. Because it is not recursive, a hot closure defined *inside* an `@native` function is not itself native; hoist it or annotate it separately.
- **Where it pays:** functions called repeatedly, doing math over tables and `buffer`s. Top-level code that runs once gains nothing, and a script dominated by engine API calls gains little.
- **Where it compiles badly:** `getfenv`/`setfenv` (banned here anyway), unannotated parameters, and built-ins handed non-numeric arguments. **Annotate argument types**, `Vector3` especially, or the compiler guesses and pays for the check.
- **There are hard ceilings** on natively compiled code: 64K instructions per code block, 32K internal blocks, 1 million instructions per script, and a per-experience allocation limit that stops compiling further scripts once exhausted. `debug.dumpcodesize()` reports consumption. That shared budget is the concrete reason not to sprinkle `--!native` everywhere.

### `@deprecated`

Use it when retiring a public function in a shared module instead of deleting it mid-migration: callers get a linter warning pointing at the replacement, and nothing breaks at runtime.

```lua
--[[
	Grants a player their starting loadout.
]]
@[deprecated {use = "Loadout.Grant", reason = "superseded by the loadout module"}]
function Inventory.GiveStarterItems(player: Player)
```

Two review consequences. Marking a project's own function `@deprecated` is a **suggestion**, never something to add unasked. And a call to an `@deprecated` function is a **Correctness** finding only when the replacement is named and reachable; otherwise it is Advisory ([false-positives.md](false-positives-regression.md#deprecated-vs-discouraged-do-not-conflate-them)).

## The linter's vocabulary

Luau ships a linter with a fixed set of named warnings. Naming the warning is more useful to the user than describing it, and several of them are the machine-checkable half of rules stated elsewhere in this skill: cite the name when one applies.

| Warning | Catches |
|---|---|
| `UnknownGlobal` | A global that is neither built in nor defined in the script: almost always a typo or a missing `local` |
| `LocalUnused` / `FunctionUnused` / `ImportUnused` | Dead bindings, which the review checklist already asks about |
| `DeprecatedGlobal` / `DeprecatedApi` | A deprecated global or member, including anything marked `@deprecated` ([style-rules.md](style-rules.md)) |
| `MisleadingAndOr` | The `x and y or z` trap: the linter finds the case where `y` can be `false` or `nil` |
| `ComparisonPrecedence` | `not X == Y` parsing as `(not X) == Y` |
| `TableOperations` | `#` or `ipairs` on a table with no numeric keys or indexer |
| `GlobalUsedAsLocal` / `BuiltinGlobalWrite` | A global that should have been a local; a write to a built-in global |
| `UninitializedLocal` / `DuplicateLocal` / `LocalShadow` | Binding mistakes |
| `ImplicitReturn` / `UnreachableCode` / `DuplicateCondition` / `DuplicateFunction` | Control-flow mistakes |
| `FormatString` / `IntegerParsing` | A malformed format string; a numeric literal that does not parse as intended |
| `UnknownType` / `ForRange` / `UnbalancedAssignment` / `PlaceholderRead` | A bad `type()` comparison string, an impossible numeric `for`, mismatched assignment arity, reading `_` |
| `SameLineStatement` / `MultiLineStatement` | Formatting that hides control flow |
| `CommentDirective` | A malformed or misplaced `--!` directive |

`--!nolint <Warning>` silences one by name, which is the only defensible use of that directive; bare `--!nolint` silences all of them, which is worth one Advisory note, never a removal.

