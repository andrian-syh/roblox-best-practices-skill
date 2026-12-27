# API currency: UI, input, and audio

Snapshot: 10 December 2026. Engine and API dump 750; Studio probes on build 745 and 748. Rows changed on 22 December 2026 were rechecked against engine 751, Luau 0.751 (18 December 2026), and the docs. All rows were reviewed on 25 December 2026 against the same versions and the docs of 24 December 2026; a row that no source covers keeps its earlier date; probe results stand as dated.

## Settled [GA] UI, input, and audio features

`Color3:GetContrastingColor`, `GetContrastRatio`, `GetLuminance`; Input Action System (`InputAction`, `InputContext`, `InputBinding`, `InputAction.DisplayName`, Input Action Manager editor); `Player:GetCameraState()`; `Path2D`, `CanvasGroup`, `VideoFrame` (five-minute, two-concurrent limits); UI styling (`StyleSheet`, `StyleRule`, `StyleLink`, `StyleDerive`, `StyleQuery` with conditions `MaxSize`, `MinSize`, `AspectRatioRange`, `PreferredInput`, `PreferredTextSize`, `ReducedMotionEnabled`, `ViewportDisplaySize`); `GuiService.PreferredTextSize`, `PreferredTransparency`, `ViewportDisplaySize`; `LayerCollector:GetGuiObjectsAtPosition`; `UIFlexItem` and `UIListLayout` flex properties (there is no `UIFlexLayout`); `UIDragDetector`/`DragDetector` (`RunLocally = true` replicates nothing); `TextChatService:CanUserChatAsync` and `CanUsersDirectChatAsync` (`TextChatService` is the only chat since legacy removal on 30 April 2025).

## Transitional UI, input, and audio items

| Area | Status | Notes |
| :--- | :--- | :--- |
| Updated `TextChatService` (`PlatformIntegratedChat`, `TextChannelWindow`, `TextChannel.AddPlayersOnJoin`) | Opt-in now; automatic February 2027; required May 2027 (opt-out ends March or May 2027) | Announced 21 October 2026 ([DevForum](https://devforum.roblox.com/t/4948433)). When opted in, `TextChatMessage.Text`, `.Translation`, `.PrefixText` read `""` (`OnIncomingMessage` and `Player.Chatted` give no content). In force now, opted in or not: all user chat goes through a `TextChannel`, and a non-chat text surface takes at most one submission per player every 60 seconds. |
| Orthographic camera (`Camera.ProjectionType`, `OrthographicMode`, `OrthographicSize`, `ViewStretch`) | **[Beta]**, Studio only | 30 October 2026. Published games cannot use it yet. |
| `AnimationPlayer` under an `ImageLabel` (AnimatedImage assets) | **[Studio Beta]** 2 December 2026 | Cannot be published yet ([DevForum](https://devforum.roblox.com/t/5012654)). Old `AnimatedImage` class (v738 to v742) is gone. |
| `UIShadow.Inset`, `ShowBehindParent`, `Mode` (`Enum.ApplyShadowMode` `Shape` or `Text`) | **[GA]** | `Mode = Text` shadows glyphs of `TextLabel`, `TextButton`, or `TextBox`; `Spread`, `Inset`, `ShowBehindParent` do nothing in text mode. A child `UIGradient` colors the shadow. |
| `ParticleEmitter2D` (UI particles) | **[GA]** 9 December 2026 | Emits particles inside UI for rewards and level-ups; skip it under `GuiService.ReducedMotionEnabled` ([DevForum](https://devforum.roblox.com/t/4996850)). |
| `TweenService:SmoothDamp(current, target, velocity, smoothTime, maxSpeed?, dt?)` | **[GA]** release 636 | Critically damped follow for moving targets; returns the new value and velocity, which the next call takes. Accepts `number`, `Vector2`, `Vector3`, `CFrame`, never `UDim2`. |
| `GuiObject.InputSink` (`None`, `Activate`, `All`) | **[GA]** | `NotReplicated`, unsaved since v738. `GuiObject.Sink` is gone from dump 751. |
| `UIGradient.Type` (`Linear`, `Radial`, `Conical`, `Elliptical`), `Scale`, `TileMode` | **[GA]** 29 October 2026 | Fully released; probed in v751 ([DevForum](https://devforum.roblox.com/t/4846594)). Roblox advises at most 1,000 gradients at a time. |
| `UICorner.TopLeftRadius`, `TopRightRadius`, `BottomRightRadius`, `BottomLeftRadius` | **[GA]** 23 June 2026 | Per-corner radii; the class page still says beta ([DevForum](https://devforum.roblox.com/t/4636263)). |
| `HapticEffect` | **[GA]** | Supersedes `HapticService`; phones with haptics, PlayStation, Xbox, and Quest controllers. Creatable in v751. |
| `Enum.PreferredInput.MicroGamepad` | **[Verify]** | Release notes list it as pending. Fourth `PreferredInput` value, a gamepad without thumbsticks such as a TV remote; probed in v751. |
| `UIStroke.BorderStrokePosition`, `StrokeSizingMode`, `BorderOffset` | **[GA]** | Documented; v748 probe defaults `Outer`, `FixedSize`, `0`. |
| `StarterGui.ClipsDescendantsSupportsRotation` | On by default, being removed | Rotated descendants clip. Still in dump 751, though the docs planned its removal for November 2026: never set it. |
| `GuiService:SetUIScaleMultiplier()`, `GetAutoUIScaleHundredths`, `GetEffectiveUIScaleHundredths` | **[Undocumented]**, `RobloxScriptSecurity` | Shipped code cannot call them; read `GuiService.PreferredTextSize` instead. |
| `AudioStreamReader`/`AudioStreamWriter` | **[GA]** | Reference pages now exist; `None` security. |
| `UIBlur` | **[Studio Beta]** | Blurs behind its parent `GuiObject` under a `ScreenGui` only; published games cannot use it; at most 10 active blurs ([DevForum](https://devforum.roblox.com/t/5025072)). |
| Acoustic Simulation (`SoundService.AcousticSimulationEnabled`) | **[GA]** for the Audio API | Occlusion and reverb. For `Sound` instances it needs Sounds Use Wiring, a **[Studio Beta]** since 24 November 2026 ([DevForum](https://devforum.roblox.com/t/5003368)). |
| `ViewportCamera` | **[Verify]** | Has a reference page; probe it in the target place first. |
| `AudioWindSynthesizer` | Unconfirmed | In the dump without a reference page. Do not ship it. |

## Deprecated and removed UI and input APIs

| Deprecated or removed | Use instead |
| :--- | :--- |
| `UserInputService.ModalEnabled` | `GuiService.TouchControlsEnabled` |
| `UserInputService:GetUserCFrame`, `UserCFrameChanged`, `UserHeadCFrame` | `VRService` equivalents |
| `Mouse.KeyDown`/`KeyUp`, `ContextActionService:BindActionToInputTypes` | `UserInputService` or Input Action System; `ContextActionService:BindAction` |
| InputContext/InputAction camera replication | `Player:GetCameraState()` |
| `InputAction:Fire` (not pattern-matched, since `BindableEvent:Fire` shares the name) | `InputBinding:Fire` on a scriptable binding |
| `GuiObject:TweenPosition`/`TweenSize`/`TweenSizeAndPosition` | `TweenService:Create` |
| `GuiObject.Transparency` | `BackgroundTransparency` or `TextTransparency` |
| `GuiObject.BorderColor`, `Draggable`, `DragBegin`, `DragStopped` | See the deprecated index |
| `Workspace.UseInputSink` (removed v746) | `GuiObject.InputSink` (`InputSinkEnabled` is `RobloxScript`, not a script lever) |
| `Lighting.Technology` (`RobloxScriptSecurity` place setting) | `Lighting.LightingStyle` |
| `Chat:FilterStringForPlayerAsync` | `Chat:FilterStringAsync` or `FilterStringForBroadcast`; new work uses `TextService:FilterStringAsync` |
| `TextFilterResult:GetChatForUserAsync` (returns empty string: report as Correctness) | `TextChatService`; `GetNonChatStringForUserAsync`/`GetNonChatStringForBroadcastAsync` |
| `LocalizationService:GetTranslatorForPlayer` | `GetTranslatorForPlayerAsync` |
| `StarterGui.ResetPlayerGuiOnSpawn` | `ResetOnSpawn` on each `ScreenGui` |
| `ContentProvider:Preload` | `ContentProvider:PreloadAsync` |
