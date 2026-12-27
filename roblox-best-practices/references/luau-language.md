# Luau language: types, tables, and idioms

Language-level Luau rules. For task scheduling, deferred events, error handling, time APIs, attributes, and linter warnings, see [luau-runtime.md](luau-runtime.md).

## Contents

- [Values, truth, and coercion](#values-truth-and-coercion)
- [Tables: references, copies, and shape](#tables-references-copies-and-shape)
- [Modules: what require actually returns](#modules-what-require-actually-returns)
- [Typing](#typing)
- [Modern idioms](#modern-idioms)
- [What the sandbox removes](#what-the-sandbox-removes)
- [Standard library: recent additions](#standard-library-recent-additions)

## Values, truth, and coercion

The rules that silently produce wrong behavior rather than an error. None is exotic; all are routinely written wrong by someone who learned another language first.

- **Only `false` and `nil` are falsy.** `0` and `""` are **truthy**. `if playerCount then` is true when the count is zero, and `if text then` is true when the text is empty. Test what you mean: `if playerCount > 0 then`, `if text ~= "" then`.
- **`and`/`or` return values, not booleans.** `a and b` yields `b` when `a` is truthy, else `a`; `a or b` yields `a` when truthy, else `b`. That makes `local name = customName or DEFAULT_NAME` idiomatic, and makes `x and y or z` a trap whenever `y` can itself be `false` or `nil`, use the `if x then y else z` expression instead.
- **Arithmetic coerces strings, concatenation coerces numbers.** `100 + "7"` is `107`; `"Pi is " .. math.pi` is a string; a non-numeric string throws. Never lean on either direction across a trust boundary: `typeof()` first, then convert deliberately with `tonumber`/`tostring`/`string.format`.
- **Enums: write the full enum name.** Assigning a number or string to an enum-valued property works by coercion and reads as a magic value; `Enum.Material.Neon` says what it is.
- **String comparison is lexicographic**, so `"100" < "20"` is true. Sort numbers as numbers.
- **Numbers are doubles:** roughly 15 significant digits, exact integers to 2^53, past which counters stop incrementing ([genres.md](genres.md#simulator--tycoon--idle)). Roblox ids are int64 and must never take a lossy float path.
- Literals may be written `0xFF`, `0b1100`, `12e3`, and `1_000_000`; the digit-separator form is worth using for large tunables. `math.floor(n) == n` is the integer test, and `math.modf` splits a number toward zero.

## Tables: references, copies, and shape

- **A table variable is a reference.** `local b = a` gives two names for one table. Passing a table into a function passes that same reference, so a function that mutates its argument is mutating the caller's data unless that was the contract.
- **`table.clone` is shallow**, which is usually what you want; nested tables still share. A deep copy is a recursive helper, and one the project probably already has ([minimal-code.md](minimal-code.md#already-exists-do-not-hand-roll-these)).
- **`table.freeze` is shallow too.** Freeze nested tables as well when the whole config must be immutable, and check with `table.isfrozen`. A frozen table errors at the mutation site instead of corrupting shared state quietly.
- **Arrays are contiguous `1..n`; dictionaries are keyed.** Keep them apart. A mixed table has an undefined `#`, fails DataStore encoding, and is mangled in transit through a remote ([patterns/network.md](patterns/network.md#what-survives-a-remote-call)).
- **A `nil` in the middle of an array is a hole**, after which `#` may report either side of it. Remove with `table.remove`, which closes the gap, rather than assigning `nil` into the middle.
- **Generalized iteration is the modern default:** `for key, value in dictionary do`. `pairs`/`ipairs` still work, are not deprecated, and are never a finding, Roblox's own introductory tutorials still teach them as the primary form ([false-positives.md](false-positives-regression.md#typing-do-not-flag-the-project-for-tools-it-does-not-use)).
- **Do not mutate a table while iterating it.** Collect first and apply after, or iterate a copy. When you must remove several entries in place, **walk the array backwards** (`for i = #list, 1, -1`): `table.remove` shifts every later index down, so a forward loop skips the element that slid into the gap.
- **Weak tables (`__mode`) are not a cleanup strategy.** To know whether an instance still exists, use `CollectionService:GetInstanceRemovedSignal` or `AncestryChanged`; the engine documentation says so, and the cleanup rules here assume an explicit teardown path regardless ([patterns/lifecycle.md](patterns/lifecycle.md#lifecycle--cleanup)).

## Modules: what require actually returns

- **One instance per context, cached.** `require` runs a ModuleScript once and hands every later caller the same value, so module-level state is shared by every script that requires it on that side.
- **The client and the server get different copies.** A ModuleScript required from both sides of the boundary returns a **separate** instance to each, with separate state. Shared *code*, never shared *state*: anything both sides must agree on travels over a remote or an attribute.
- That same one-instance-per-VM rule is why a command-bar `require` cannot tell you anything about live game state ([verification.md](verification.md)).
- **A `require` path the checker cannot resolve statically is a path it cannot type.** Building a module path at runtime, or branching on one, does not error: it silently drops that module's types. Keep requires literal and at the top of the file, which the VARIABLES layout already forces.
- **Circular requires error** (`Requested module was required recursively`). Extract the shared part into a third module, or pass the dependency in at init time ([style-rules.md](style-rules.md)). The only exception is the Luau Modularity Studio Beta, where a cycle loads when every module in it uses `export` values ([below](#export-value-semantics)).
- Return a table of functions rather than a bare function unless the module genuinely is one operation: it names its members at the call site and leaves room for a second.

## Typing

- Typing is opt-in (invariant card item 8). In a typed file, annotate public signatures, Configuration constants, and State tables.
- **Share types through a dedicated types module:** `export type Loadout = { ... }` in one ModuleScript, consumed as `Types.Loadout` on both server and client: one definition, zero drift.
- **Precise table & dictionary typing:** prefer explicit optionality `{ [string]: ItemData? }` when indexing an arbitrary key can return `nil`, rather than assuming `{ [string]: ItemData }`.
- **The cast operator `::` silences the checker: treat every cast as a claim you must have already proven.** Cast to *narrow* after a runtime check (`value :: string` after `typeof(value) == "string"`), never to force incompatible shapes through. An unchecked cast is a suppressed error, not a fix.
- Generics (`local function first<T>(list: {T}): T?`) and type packs (`T...`) beat `any` in reusable utilities.
- **`unknown` is the honest type for untrusted input, not `any`.** Both are top types, but `any` may be used as any other type with no further checks while `unknown` **forces a refinement first**. Typing a remote's payload `unknown` makes the checker demand the validation the server owes anyway ([security.md](security.md#server-side-validation-layers)); typing it `any` silently excuses it. `never` is the bottom type, and a branch inferred `never` is the checker telling you it is unreachable.
- **Refinements narrow on truthiness, `type(x) == "..."`, equality against a literal (which narrows to that singleton), and `assert`,** and compose through `and`/`or`/`not`. On Roblox types, **`IsA` refines too**, and `Instance.new` and `game:GetService` have their return types inferred, so an explicit annotation on those is redundant, never a defect.
- **A method's `self` is not typed for you.** Luau does not share `self` across a class's methods, because a caller may pass anything as `self`, so each `function Class.method(self: Class, ...)` needs its own annotation. Luau decided not to add a shared `self` type (RFC #193), so the per-method annotation is the lasting form; do not read the repetition as a mistake.
- **Read-only table members**: prefix a property or indexer with `read` to forbid writes through that type: `{ read x: number }` and `{ read [string]: Part }`. Use it on types handed to consumers that should only observe (config snapshots, replicated state views); it documents the contract and the checker enforces it, which is cheaper than a runtime guard. `write` exists as the mirror modifier. Requires the new solver for full enforcement, so treat it as **[Verify]** in old-solver projects.
- **Extern types replace the old `class` tag.** Type declaration files now use `declare extern type`; the `declare class` and `extern class` spellings were removed. This only affects hand-written declaration files: ordinary gameplay code never declares extern types. Do not "fix" a project to the old spelling.
- **User-defined type functions** run at analysis time and can build types programmatically: a `type function` body uses the `types` library (`types.unionof`, `types.singleton`, `types.newfunction`) and can inspect its inputs (`ty:is("table")`, `ty:properties()`). `keyof` is the documented built-in type function, taking a table type and producing a union of singletons of its property names. `issubtypeof` is **not** a built-in of that kind: it is a method on a type inside a type function (`ty:issubtypeof(super)`), alongside `ty:is(tag)`. The type-function environment is restricted to a fixed set of globals (`assert`, `error`, `print`, `type`, `typeof`, `next`, `pairs`, `ipairs`, `select`, `unpack`, `getmetatable`, `setmetatable`, `rawget`, `rawset`, `rawlen`, `rawequal`, `tonumber`, `tostring`, and the `math`/`table`/`string`/`bit32`/`utf8`/`buffer` libraries). These require the **new type solver**: see below for what that means today, and never flag their absence in old-solver projects ([false-positives.md](false-positives-regression.md#typing-do-not-flag-the-project-for-tools-it-does-not-use)).

### The new type solver: what is on by default

Reached **[GA] general release** ([DevForum announcement](https://devforum.roblox.com/t/4084991), [currency/luau-runtime-task.md](currency/luau-runtime-task.md)). It is a rewrite, not a tweak: better inference, fewer false positives, read-only table properties, refinements that track variable changes, type functions, and relaxed casting rules.

- **Default for `--!nocheck` and `--!nonstrict`** for all users. Projects on those modes are already using it.
- **`--!strict` stays on the old solver by default** and must opt in explicitly. Roblox promised the old solver only for a limited time ([currency/luau-runtime-task.md](currency/luau-runtime-task.md)), so move strict projects over.
- Configure per place with the workspace properties **`UseNewLuauTypeSolver`** and **`LuauTypeCheckMode`** (nocheck / nonstrict / strict).
- **`nonstrict` was redesigned to report only definite runtime errors**, not speculative warnings. A nonstrict file that stays quiet is behaving correctly: never flag that as missing type safety.
- It is **not fully backwards compatible**: enabling it under strict mode on a large existing codebase can surface a wall of new errors. That is a migration project the user chooses, never something this skill starts on its own (invariant card item 8).

## Modern idioms

- **Generalized iteration:** `for k, v in t do`: no `pairs`/`ipairs` needed. (`pairs`/`ipairs` still work and are not deprecated; never flag either style, just prefer the direct form in new code.)
- **String interpolation:** `` `Hello {player.Name}` `` over concatenation chains.
- **Conditional bindings:** `if local x = f() then` and `while local job = table.remove(queue) do` bind one name and test it for truthiness (`const` works too).
- `continue`, compound assignment (`+=`, `-=`, `*=`, `..=`), floor division (`//`), and `if x then a else b` expressions are standard Luau: use them where they read better.
- **`table.freeze` constant tables.** Module-level config/constant tables should be frozen at declaration: writes then error at the mutation site instead of silently corrupting shared state. Freezing is *shallow* (nested tables need their own freeze) and checkable with `table.isfrozen`. Don't freeze tables that legitimately mutate.
- **Yielding inside iterators** is supported: a custom iterator function may now yield, so generator-style iteration over paged or async sources no longer has to be rewritten as a manual loop. Metamethods, including `__iter`, still cannot yield. The yield still costs a frame like any other: do not put one inside a hot loop, and the re-validate-after-yield rule (Non-Negotiable #7) applies to every iteration that yields, not just to the loop as a whole.

### `const` bindings

**[GA] in Roblox Studio**: the keyword is live in-game and in Studio with no beta flag ([currency/luau-runtime-task.md](currency/luau-runtime-task.md)). `const` is a **contextual keyword**, valid exactly where `local` is valid, so adding it can never break existing code that uses `const` as an identifier.

```lua
const MAX_HEALTH = 100
const RETRY_DELAY: number = 0.5
const Players, ReplicatedStorage = game:GetService("Players"), game:GetService("ReplicatedStorage")
const function clamp01(n: number): number return math.clamp(n, 0, 1) end
```

Semantics that matter:

- **It freezes the binding, not the value.** A `const` table is still fully mutable through its fields. `const` is therefore **not** a replacement for `table.freeze` on shared configuration. They solve different problems and pair well: `const CONFIG = table.freeze({ ... })` locks both the name and the contents.
- **Initialization is required.** A bare `const x` is an error; there is no deferred assignment.
- **All reassignment is blocked**, including compound forms (`+=`, `..=`).
- Normal lexical scoping and shadowing apply.

Where to use it: Services, required modules, and Configuration constants, the bindings that are never legitimately reassigned, which is most of the VARIABLES section. It makes accidental rebinding in a long file or a closure a compile-time error instead of a debugging session.

Where not to: State Management variables (they exist to change), and **existing files**, because retrofitting `const` across a codebase is a stylistic sweep the user must ask for, not something to do while passing through ([SKILL.md](../SKILL.md#user-authority)).

### `export` value semantics

Upstream Luau implemented export-by-value semantics for modules, extending `export` beyond `export type`. Exported values are **`const` by default**, which is the RFC's stated motivation for introducing `const` at all: it prevents a module reassigning a binding internally while external consumers still observe the original value.

**Status in Roblox: Studio Beta "Luau Modularity"** (date in [currency/luau-runtime-task.md](currency/luau-runtime-task.md)), not live. Under it, `export` goes on a top-level `local`, `const`, `function` (`export function f()`, not `export local function`), or `type`; an exporting module cannot also `return` at top level, is frozen after it loads, and exports only at a module's top level. Cyclic requires load only when every module in the cycle exports, and a consumer gets a placeholder until loading finishes, so a top-level field read across the cycle can error. Never write it into shipping code: keep the standard `local Module = {} ... return Module` shape, which is unaffected and remains correct.

## What the sandbox removes

Luau is not Lua 5.1 minus nothing. These are gone or restricted at the language level, so an answer that reaches for them is wrong before it reaches Roblox's own restrictions.

- **Removed entirely:** the `io` and `package` libraries, `dofile`, `loadfile`, and `string.dump`/`string.load`. The `debug` library is cut back to the memory-safe parts (`debug.traceback`, `debug.info`, `debug.profilebegin`/`profileend`, `debug.setmemorycategory`/`getmemorycategory`/`resetmemorycategory`, `debug.dumpcodesize`).
- **`os` keeps only `clock`, `date`, `difftime`, and `time`.** No `os.execute`, `os.exit`, `os.getenv`, or `os.remove`.
- **`collectgarbage` is deprecated** and only ever accepted `"count"`. Read the heap size with `gcinfo()`. There is no way to force a collection, so a memory problem is fixed by finding the retention, never by collecting ([performance.md](performance-profiling.md#memory)).
- **`newproxy` takes only `true`/`false`/`nil`.**
- **The global table, the library tables, and the string metatable are read-only.** Monkey-patching a built-in fails, whether by assignment, `rawset`, or `setmetatable`.
- **`getfenv`/`setfenv` still exist** in Roblox for backwards compatibility, but using either forces the compiler into a slower dynamic path for the whole script and is banned here regardless.

Rejected outright, so never suggested as a workaround: **`goto`**, **the `&`/`|` bitwise operators** (`bit32` is the answer), **ephemeron weak tables**, and **`__gc` finalizers**. That last one matters: there is no finalizer to hang cleanup on, which is why every rule here demands an explicit teardown path ([patterns/lifecycle.md](patterns/lifecycle.md#lifecycle--cleanup)).

A 64-bit integer type was accepted upstream, then withdrawn and its code removed, so it is not coming: every number is a double and `bit32` stays the answer ([currency/luau-runtime-task.md](currency/luau-runtime-task.md)).

## Standard library: recent additions

Confirmed available per [currency/luau-runtime-task.md](currency/luau-runtime-task.md): use them, and don't treat them as unknown.

- **`vector` library**: a native, SIMD-backed vector value type: `vector.create(x, y, z)` (three components; `z` defaults to 0), component access (`.x`/`.y`/`.z`), the `vector.zero`/`vector.one` constants, first-class operator support, `vector.magnitude`/`normalize`/`dot`/`cross`/`angle`, plus the component-wise helpers `vector.floor`/`ceil`/`abs`/`sign`/`clamp`/`max`/`min`. `vector.lerp(a, b, t)` interpolates between two vectors, beside the scalar `math.lerp`. Prefer it for heavy vector math to cut GC pressure ([performance.md](performance.md#cpu)). It is distinct from the engine `Vector3` datatype; both coexist in Roblox.
- **`buffer` library**: fixed-size mutable binary blocks for serialization and large numeric arrays ([performance.md](performance-profiling.md#memory)); recent engine versions add **`buffer.readbits`/`buffer.writebits`** for bit-level packing.
- **`math` additions**: `math.map` (remap a value between two ranges), `math.lerp`, and the classifiers `math.isnan`/`math.isinf`/`math.isfinite` (clearer and cheaper than hand-rolled checks; pair `isnan`/`isinf` with the DataStore serialization guards in [patterns/data.md](patterns/data.md#data-persistence)).

- **`coroutine.finally(co, callback)`**: runs `callback` once when the coroutine ends, with `"finished"` plus its return values, `"error"` plus the error, or `"cancelled"` after `coroutine.close` or `task.cancel`. It is cleanup for a thread, not a finalizer for an object, so the explicit-teardown rule above still stands. Do not register one on a coroutine you run through `coroutine.wrap`: when that coroutine ends, the wrapped call raises an error instead ([currency/luau-runtime-task.md](currency/luau-runtime-task.md)).

### Compiler and analysis changes worth knowing

- **Immediately invoked lambdas are now inlined**: the `(function() ... end)()` idiom no longer carries a call-overhead penalty, so use it freely where it improves scoping.
- **Refinements survive loops**: a narrowed type stays narrowed across loop iterations, removing a common source of spurious "possibly nil" errors.
- **Generic function bodies are checked strictly now, and this breaks code that used to pass.** Analysis was previously too permissive inside the body of a generic function, so a body could use a generic parameter in ways the signature never promised. The canonical case:

  ```lua
  --!strict
  local function call<T>(f: (T) -> T)
      f(nil)  -- now an error: nil is not of type T
  end
  ```

  `T` is chosen by the caller, so the body cannot assume it admits `nil`. The fix is to say what the body actually needs: `f: (T?) -> T` if `nil` is legitimate, or a non-generic signature if the function only ever handles one type. **This is a corrected false negative, not a regression:** the old behavior let unsound code through. A place that upgrades its engine can see fresh errors in untouched scripts for this reason ([false-positives.md](false-positives.md)).
- **Deprecation warnings now fire through unions and intersections.** A deprecated member reached on a type like `A | B` or `A & B` used to pass the linter silently. Expect previously quiet scripts to start reporting real deprecations.

`require` accepts an Instance or a string path: `./` and `../` resolve from the calling script, `@self/` from the script itself, and `@game/` from the DataModel root. A `.config` ModuleScript adds custom aliases ([currency/luau-runtime-task.md](currency/luau-runtime-task.md)). An experience opted into `PlayerScriptsUseInputActionSystem` can also `require("@rbx/PlayerModule")`.

