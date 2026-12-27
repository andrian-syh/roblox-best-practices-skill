# API currency: engine, physics, and world

Snapshot: 10 December 2026. Engine and API dump 750 (Studio `0.750.0.7502041` in the `MaximumADHD/Roblox-Client-Tracker` mirror's `version.txt`); release notes 746 and weekly notes through 2 November 2026; Studio probes on build 745. Rows changed on 22 December 2026 were rechecked against engine 751, Luau 0.751 (18 December 2026), and the docs. All rows were reviewed on 25 December 2026 against the same versions and the docs of 24 December 2026; a row that no source covers keeps its earlier date; probe results stand as dated.

## Contents

- [Which source settles what](#which-source-settles-what)
- [Maturity tags](#maturity-tags)
- [Verification toolbox (cheapest first)](#verification-toolbox-cheapest-first)
- [Settled [GA] engine features](#settled-ga-engine-features)
- [Transitional engine and physics items](#transitional-engine-and-physics-items)
- [Deprecated and removed world APIs](#deprecated-and-removed-world-apis)
- [Restricted engine classes (not callable)](#restricted-engine-classes-not-callable)

## Which source settles what

- **Does it exist?** The versioned API dump. It leads the documentation site by weeks to months.
- **What does it do?** The Engine API Reference on `create.roblox.com`.
- **How does it behave here?** An in-Studio probe.

The documentation site lags the engine, so a member missing from a reference page is undocumented, not unshipped. Absence from these currency shards proves nothing either.

## Maturity tags

| Tag | Meaning |
| :--- | :--- |
| **[GA]** | Generally available. Safe as a default. |
| **[Beta]** | Opt-in and may change. Document as an option, never as the default. |
| **[Studio Beta]** | Works in Studio only; published games cannot use it. Never ship it. |
| **[Undocumented]** | In the API dump with a known version, but no reference page yet. Usable. |
| **[Verify]** | Confirm in the target place before relying on it. |
| **[UNVERIFIED]** | Could not be confirmed. Treat with suspicion. |

## Verification toolbox (cheapest first)

1. Check this shard and its sibling currency shards. A `[GA]` row is settled.
2. Check the versioned API dump at `https://robloxapi.github.io/ref/class/<Class>.html` for existence; `/ref/updates/` indexes changes by version.
3. Fetch the Engine API Reference Markdown (`https://create.roblox.com/docs/en-us/reference/engine/classes/<Class>.md`, `/enums/`, `/datatypes/`, `/libraries/`) for semantics. Absence from docs never proves nonexistence.
4. Check `https://create.roblox.com/docs/llms.txt` and `/docs/reference/engine/llms.txt`.
5. Read release notes (`https://create.roblox.com/docs/releases`, `/docs/updates/<YYYY-MM-DD>`, `/docs/release-notes/release-notes-<N>`, `/docs/updates/pending`):

   | Page | URL | Answers | How to read |
   | :--- | :--- | :--- | :--- |
   | Versioned | `/docs/release-notes/release-notes-<N>` | What version N introduced, live or not | Fetch `.md` |
   | Weekly | `/docs/updates/<YYYY-MM-DD>` (Mondays) | What went live that week | Fetch `.md`; HTML tables render client-side |
   | Pending | `/docs/updates/pending` | Introduced but not live yet | Fetch `.md`. It can lag: check its `last_updated` and the DevForum announcement |

   "Introduced in version N" is not "available in version N": features ship behind flags and turn on later. Leaving the pending list does not mean live; confirm on a weekly page. Never size a version from a weekly page, since it lists only what went live. DevForum release-notes topics add flag names and staff replies. A name from any release note is provisional until step 2 confirms it.
6. Run Studio CLI dumps (`RobloxStudioBeta.exe --api out.json`, `--fullApi`, `--apiV2`).
7. Run an in-Studio probe via `pcall` (`PRESENT`, `GATED`, `UNREADABLE-HERE`, or `ERROR`):

   ```lua
   local function probe(obj, name)
   	local ok, res = pcall(function() return obj[name] end)
   	if ok then
   		return "PRESENT", typeof(res)
   	end
   	local msg = tostring(res)
   	if msg:find("lacking capability") then
   		return "GATED", msg:match("lacking capability (%w+)")
   	elseif msg:find("is not a valid member") then
   		return "UNREADABLE-HERE", nil
   	end
   	return "ERROR", msg
   end
   ```

   | Result | Proves |
   | :--- | :--- |
   | `PRESENT` | Exists and readable here. Readable is not callable: `workspace.Simulate` reads as a function, yet calling it throws `lacking capability RobloxEngine` |
   | `GATED` | Exists; the named capability is missing |
   | `UNREADABLE-HERE` | Nothing; fabricated names and hidden members return the same error |

   The command bar, plugins, and MCP run above shipped code, so `PRESENT` does not guarantee a live `Script` can use it. Inject a real `Script` to confirm behavior. Name the step behind every engine-fact claim, or say it is unverified and what would settle it. Existence requires step 2, 6, or 7; nonexistence requires step 2 or 6. Steps 3 to 5 prove neither, and step 7 cannot prove a negative.

## Settled [GA] engine features

`Instance:QueryDescendants()`; custom terrain materials (up to 62; scripts create them with `Terrain:SetMaterialSlot()` and paint them in any place, while editing them in Studio needs Expanded Terrain on `Workspace`); `EditableMesh` and `EditableImage` (reads such as `GetPosition` and `ReadPixelsBuffer` are parallel-safe, writes and draws are not); Character Controller Library (`ControllerManager`, `AvatarAbilities`, `StarterPlayer.LuaCharacterController`; `Humanoid` is not deprecated); Animation Graphs; Extended Services; `SceneAnalysisService`; Studio Performance Simulator (graphics quality and memory only, not CPU or GPU speed); streaming (`ModelStreamingMode`, `RequestStreamAroundAsync`, `ModelStreamingBehavior`, `StreamingIntegrityMode`, `StreamOutBehavior`); `Workspace:ApplyRecommendedStreamingSettings()` (plugin); `Workspace.PhysicsSteppingMethod` (`Default` is `Adaptive`); `ImprovedPhysicsReplication`; `RunService:BindToAnimation()`/`BindToAnimationParallel()`; `WorldRoot` collision groups (`CollisionGroupSetCollidable`, not `SetCollisionGroupsCollidable`); `EnableSLIMAvatars`, `FrustumStreaming` (`Default` behaves like `Disabled`); Studio Script Sync, `InstanceFileSyncService` (`PluginSecurity`), Rojo `syncback`; Studio saves `MeshContent`, `TextureContent`, `ImageContent` (Rojo 7.7.1+; legacy names keep working, never a finding).

## Transitional engine and physics items

| Area | Status | Notes |
| :--- | :--- | :--- |
| Avatar Joint Upgrade: R15 joints become `AnimationConstraint` | Forced on for R15 games 18 February 2027, no opt-out | Staff post 1 December 2026 ([DevForum](https://devforum.roblox.com/t/5011479)). Existing `Motor6D`s stay; R6 and standalone NPC rigs keep `Motor6D`s. Multiply offsets into `AnimationConstraint.Transform` in `RunService.PreSimulation`, or in `BindToSimulation` under `Workspace.UseFixedSimulation`. |
| `PlayerCharacterDestroyBehavior` `Default` = `Enabled` | Rolling out from 11 November 2026 | [DevForum](https://devforum.roblox.com/t/4975616). `Player` destroyed 5 s after `PlayerRemoving`; character right after `CharacterRemoving`. `Disabled` is a temporary opt-out: the property is removed at the end of February 2027. |
| `ControlState` | **[Undocumented]**, pending | Replicates scripted inputs under Server Authority; release note 749 lists it as not live. Constructible, with `Owner`, `Add*Field`, `SetField`, `UpdateFields`, `GetState`, `GetChangedState`, `GetReplicationWeight`, `OnStateChanged`. `PlayerControlState` and `StateSchema` are gone. |
| `Workspace.NextGenerationPhysicsSolver` | **[Studio Beta]** 2 December 2026 | Set in Studio, never by a game script. Published games stay on the old solver, but one saved with `Enabled` switches when live opt-in starts, so set it back after testing ([DevForum](https://devforum.roblox.com/t/5012672)). |
| Improved Navigation (`NavigationPathFollower`) | Early Access 16 December 2026 | Studio only, cannot be published, and names may change. Ship `PathfindingService` ([DevForum](https://devforum.roblox.com/t/5035446)). |
| Consistent Gameplay "Use hitbox" | Default for new games 7 December 2026 | Touches and spatial queries hit one `HitboxPart`, never `Head` or a limb, and it is destroyed before `Died` handlers run ([DevForum](https://devforum.roblox.com/t/5022403)). |
| `Workspace.ReplicationFrequency`, `ReplicationThroughput`, `Enum.ReplicationMode` | **[Verify]** | v742; reference pages now exist, but the weekly update of 5 October 2026 ties them to `NextGenerationReplication`, so confirm the place opts in. |
| `Workspace.StreamingAdaptiveRadius` | **[Undocumented]** | v738. Reads and writes only from a plugin or Open Cloud (`PluginOrOpenCloud`) since v746. |
| `WorldRoot:Simulate()`, `AutoSimulate`, `SimulationRate`, `GravityDirection`, `Wind`, `WindDirection` | **[Undocumented]**, gated | v737 to v738. Throws `lacking capability RobloxEngine`. Do not write them. |
| `Player.PauseTeleports` | **[Undocumented]** | v738, an event, still `RobloxSecurity` at v745. |
| `GeometryService:NegateAsync`/`SeparateAsync` | **[Undocumented]** | v747 to v748. Plugin or Open Cloud only (`PluginOrOpenCloud`); a game script cannot call them. |
| `SocialService:PromptRateExperienceAsync` | **[Undocumented]** | v747 to v748, `None` security. Probe before relying on it. |
| `Humanoid:GetCanCollideOnDeath`, `TeleportOptions.ForcePublicServer` | **[GA]** | v747 to v748; reference pages now exist. |
| Place settings scripts cannot write | **[GA]** | Studio only: `PhysicsSteppingMethod`, `EnableSLIMAvatars`, `AuthorityMode` (readable since v746). `PluginOrOpenCloud`: `StreamingMinRadius`, `StreamingTargetRadius`, `StreamingIntegrityMode`, `StreamOutBehavior`, `PredictiveStreamingMode`, `StarterPlayer.CreateDefaultPlayerModule`, `Lighting.LightingStyle`, `PrioritizeLightingQuality`, `RenderFidelity`, `SmoothingAngle`, `CollisionFidelity`, `FluidFidelity`, `Model.LevelOfDetail`, `FallHeightEnabled`, `FallenPartsDestroyHeight`. `StreamingEnabled` and `LuauTypeCheckMode` say `None` but stay place settings. |

Undocumented or unconfirmed engine items (nothing to write yet): `AudioWindSynthesizer` (v734), terrain water flow (v735), `Stats:GetMemoryUsageMb*Filtered` (v742). `ScriptDebuggerService` is **[Beta]** (programmatic breakpoints).

## Deprecated and removed world APIs

| Deprecated or removed | Use instead |
| :--- | :--- |
| `Body*` movers, `Part.Velocity`/`RotVelocity` | Constraints, `AssemblyLinearVelocity`/`AssemblyAngularVelocity` |
| `Humanoid:LoadAnimation`, `AnimationController:LoadAnimation` | `Animator:LoadAnimation` |
| `AnimationClipProvider:GetAnimationClip`/`GetAnimationClipById` | `GetAnimationClipAsync` |
| `MakeJoints`/`BreakJoints`; `Attachment.WorldRotation` | `WeldConstraint` or `HingeConstraint`; `WorldOrientation` |
| `SetPrimaryPartCFrame`/`GetPrimaryPartCFrame`; `Camera.CoordinateFrame` | `PivotTo`/`GetPivot`; `Camera.CFrame` |
| `PhysicsService:CreateCollisionGroup`/`RemoveCollisionGroup`/`SetPartCollisionGroup`/`GetCollisionGroupId`/`GetCollisionGroupName`/`GetCollisionGroups`/`CollisionGroupContainsPart`, `BasePart.CollisionGroupId` | `RegisterCollisionGroup`, `UnregisterCollisionGroup`, `GetRegisteredCollisionGroups`, `BasePart.CollisionGroup` |
| `FindPartsInRegion3*`, `WorldRoot:FindPartOnRay`/`FindPartOnRayWithIgnoreList`/`FindPartOnRayWithWhitelist` | `GetPartBoundsInBox` with `OverlapParams`, `Raycast` with `RaycastParams` |
| `Model:GetModelCFrame`/`GetModelSize`, `Camera:Interpolate`, `Workspace.FilteringEnabled` | `GetPivot`/`GetExtentsSize`, `TweenService`, nothing (filtering always on) |
| `Player:LoadCharacter`/`LoadCharacterWithHumanoidDescription`/`LoadCharacterBlocking`, `Humanoid:ApplyDescription`/`ApplyDescriptionReset`/`PlayEmote`, `Players:GetHumanoidDescriptionFrom*`/`CreateHumanoidModelFrom*`, `InsertService:GetFreeModels`/`GetFreeDecals` | Their `Async` names |
| `Players:GetCharacterAppearanceAsync` | `GetCharacterAppearanceInfoAsync` for the asset data |
| `PathfindingService:ComputeRawPathAsync`/`ComputeSmoothPathAsync` | `CreatePath`, then `Path:ComputeAsync` (`FindPathAsync` is superseded too) |
| `Terrain:SetCell`/`SetCells`/`GetCell` | `FillBlock`, `ReadVoxels`/`WriteVoxels` |
| `AvatarCollisionRules.HitAndTouchDetectionMode` | `TouchAndQueryDetectionMode` |
| `Workspace.PrimalPhysicsSolver` (+ enum), `AssetService:PromptCreateAssetAsync`, `Enum.CollisionFidelity.Scalable` | Removed: `NextGenerationPhysicsSolver` (`PluginOrOpenCloud`, not a script lever), `PromptCreatePlatformContentAsync`, `Enum.CollisionFidelity.Tunable` |

## Restricted engine classes (not callable)

`ScriptScannerService`, `ProjectService`, `FriendsCallingInstance`, `FriendsCallingParticipant`, `IntentService`, `BackendReplicatedStorage`, `BackendServerScriptService`, `BackendServerStorage`: every member is `RobloxSecurity`/`RobloxScriptSecurity` or empty. Scriptable at v751: `ModerationService` (server-only review APIs, limited to allow-listed universes), `AnimationPlayer` (plays `AnimatedImage` on an `ImageLabel`; **[Studio Beta]**, published games cannot use it), and most of `BranchService` (**[Undocumented]**). `Player:GetGlobalUserId()` is `RobloxScriptSecurity` (keep `UserId`). `SnippetService` was removed at v740. After step 2 confirms a member exists, check its security tag and whether the class has members. Existence, access, and usefulness are separate questions.
