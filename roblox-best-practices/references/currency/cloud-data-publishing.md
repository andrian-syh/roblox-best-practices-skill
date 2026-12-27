# API currency: cloud, data, and publishing

Snapshot: 10 December 2026. Engine dump 750, Creator Hub docs, OpenAPI `openapi.json`, and Studio 745 probes. Rows changed on 22 December 2026 were rechecked against engine 751, Luau 0.751 (18 December 2026), and the docs. All rows were reviewed on 25 December 2026 against the same versions and the docs of 24 December 2026; a row that no source covers keeps its earlier date; probe results stand as dated.

## Settled [GA] cloud and data features

`DataStore` versioning (`GetVersionAsync`, `ListVersionsAsync`, `ListKeysAsync`), `OrderedDataStore:BatchGetAsync` (a standard `DataStore` throws), `DataStoreGetOptions.UseCache`, `GetRequestBudgetForRequestType`, `DataStoreService:SetRateLimitForRequestType()`; `Player:GetFriendsInServerAsync()` and `GetFriendsInUniverseAsync()`; `GroupService:GetRolesInGroupAsync`; `Players:BanAsync`/`UnbanAsync`; `game.ServerRestartScheduled`; `HttpService:GetSecret()` (local playtests need Local Secrets); RTBF deletion templates; regional pricing; Recommended for You 28-day window (15 June 2026) with deep play-through rate, 7-day qualified play sessions, "Not interested" feedback, and video autoplay; social links limited to age-checked 16+ users (30 June 2026); `AllowedExternalLinkReferences` empty (in-experience links banned); Creator Rewards (24 July 2025); Roblox Plus replaced new Premium sign-ups (30 April 2026).

## Transitional cloud, data, and publishing items

| Area | Status | Notes |
| :--- | :--- | :--- |
| `GetProductInfoAsync` `ProductId` | Changes 21 January 2027 | No longer set for `Enum.InfoType.Asset` (the default) or `GamePass`; use the id you passed in. Developer products are unaffected ([DevForum](https://devforum.roblox.com/t/5027794)). |
| `PlayerOwnsBundleAsync` from the client | Changes 15 January 2027 | A check on another player respects inventory privacy and can fail with HTTP 403; check on the server and wrap it in `pcall` ([DevForum](https://devforum.roblox.com/t/5034023)). |
| Pre-roll ads and `Player.Presence` | Rolling out 15 December 2026 | Mobile players in free games may watch an ad before joining; games that need join changes get ads from 15 February 2027. Start rounds, matching, and tutorials only once `Player.Presence` is `Connected` ([DevForum](https://devforum.roblox.com/t/5032249)). |
| Pass free trials (`GetPassOwnershipAsync`) | **[GA]** 2 December 2026 | Returns `Owned`, `Active`, `StartTime`/`EndTime`. `PromptGamePassPurchaseFinished` fires on trial start; no event on end. |
| `DataModel.ServerRegion` | **[GA]** 19 November 2026 | Server-only uppercase IATA code (`IAD`, `SYD`), empty on clients. Replaces IP geolocation via `HttpService`. |
| `TeleportOptions.ReservedServerId`, `.VipServerId` | **[GA]** | v740 (28 October 2026). GUID string via `HttpService:GenerateGUID(false)` or stored `game.PrivateServerId`. Set at most one; handle `TeleportInitFailed`. |
| `MemoryStoreService:GetDistributedCounter` (`MemoryStoreDistributedCounter`) | **[Verify]**, pending | v733; the release notes still list it as not live. Meant for cross-server totals without sorted-map arithmetic. |
| `QueueService` / `StandardQueue` | **[Undocumented]** | v739. Quotas and delivery guarantees undocumented. |
| Device Trust (`IntegrityService.EvaluatePlayerDeviceTrust`, `Player.DeviceTrustLevel`) | **[GA]** on Android, Chromebook, and Meta Quest | 27 October 2026. Server-side only (`Pending`, `Unknown`, `None`, `Standard`, `Full`). Browsers report `None`, other platforms `Unknown`. Every player starts at `Pending` and can stay there, always in Studio: treat it as not trusted ([device trust](https://create.roblox.com/docs/scripting/security/device-trust)). |
| Open Cloud memory store hash maps | API key only (9 December 2026) | Batch get of 200 keys; quota shared with live servers. |
| `Transaction Refunded` webhook | Live 23 September 2026 | Refunds and chargebacks (not subscriptions). |
| Cross-game ban lists (`BanAsync` `BanListIds`) | Launch 29 January 2027 | [DevForum](https://devforum.roblox.com/t/4984348). No per-game override. |
| 16+ Content May Vary and Playtest/Early Testers | Announced 12 October 2026 | [DevForum](https://devforum.roblox.com/t/4930524). One confirmation question reaches 16+ as Content May Vary when nothing is age-restricted; publish states Playtest and Public; up to 10 early testers. |
| Kids and Select audience tiers and IARC Australia | Global 16 June 2026; AU 2 February 2027 | New games start 16+ until 100 unique plays by highly engaged age-checked users within 60 days, evaluated hourly in Creator Hub > Publish Settings > Manage Audience (lowered from 250 on 19 November 2026). Expedited review fee: one-time, refundable, 50,000 Robux per game. |
| Paid random items | Clarified 26 May 2026 | Per-item odds before purchase; numeric disclosure of luck boosts and pity. |
| Advertising Integrations Viewability API | Effective 1 March 2027 (moved from 1 January 2027) | Revenue share requires Viewability Tracking API and 5-business-day registration. |
| Ads Manager placement | Rechecked 22 December 2026 | Campaigns show automatically on Home and in search results; keyword targeting is no longer documented. Goals: All plays, Only longer plays (Beta), Earnings, and Roblox Kids and Select. |
| DevEx rates | Rechecked 10 December 2026 | 0.0038 USD per Earned Robux (since 5 September 2025); 0.0054 for eligible developer products, passes, subscriptions, and private servers bought by U.S. players age-verified 18+. The docs do not list Paid Access. `Player:PromptAgeCheck()` asks for an age check. |
| Roblox Wallet | Rolling out in the U.S. | USD payouts for sole proprietors aged 18+. Roblox plans to end DevEx in the U.S. in mid-2027; other regions follow with notice ([Wallet](https://create.roblox.com/docs/production/monetization/wallet)). |
| Roblox Archives (`.rbx`) | Cloud saves from mid-January 2027 | ZIP with JSON Lines. Tools that download places must read it, or a CI step breaks; Studio keeps `.rbxl` and `.rbxm` ([DevForum](https://devforum.roblox.com/t/5027517)). |
| Asset draft status | **[Studio Beta]** 8 December 2026 | Default for all accounts in early 2027. **Play** and **Run** publish the drafts a place uses; Team Test does not ([DevForum](https://devforum.roblox.com/t/5023769)). |
| Promotional Text | Beta for all creators (3 November 2026) | Creator Hub, Game details ([DevForum](https://devforum.roblox.com/t/4973915)). |
| Game Issues & Appeals | Live (2 November 2026) | Creations > Game > Safety; shared IP alone triggers no action ([DevForum](https://devforum.roblox.com/t/4972565)). |
| Roblox Plus private servers | Since 24 September 2026 | Grants one free private server per game, not unlimited ([DevForum](https://devforum.roblox.com/t/4739922)). |
| `PlayerDataService` records | Removed v748 | Do not write `Player:GetData`, `PlayerDataRecord`, `GetRecordAsync`. |

## Studio MCP and Open Cloud tooling snapshot

Official built-in Studio MCP server (`create.roblox.com/docs/studio/mcp`). Some live tools are missing from that list, so the connected tool schemas decide what exists. Headless Studio (Early Access, 18 December 2026, [DevForum](https://devforum.roblox.com/t/5038555)) runs StudioMCP with `--headless` and no window, one place per process, on the `ZHeadlessDaemon` channel at build `0.752.400.7521754` or later. `ChangeHistoryService` is off there, so nothing can be undone. Every call carries `studio_id` since 19 August 2026; `list_roblox_studios` returns `universeId`, and `get_best_practices`, `list_plugin_guis`, `capture_plugin_gui` are live but undocumented. Connected tool schemas always override this snapshot.

- **Probed in Studio 745:** each `execute_luau` call creates its own undo recording (`ChangeHistoryService:Undo()` reverts it); in Play, runtime `LocalScript`s added under `StarterPlayerScripts` do not run, while those under `PlayerGui` do.
- **`open_cloud_invoke` and MCP Permissions:** Safe, Balanced (default), Full access, Custom across 9 sections (5 high-impact); grants are per person and per game, with defaults for every game a user owns, and an agent can request changes or copy grants after the user approves; Studio-managed token holds only scopes enabled for the current game; `openapi.json` carries `x-roblox-scopes` and `x-roblox-stability` per operation. Legacy APIs such as badges are grantable since 3 December 2026; `universe-datastores.control:*`, `universe-datastores.objects:create`, and analytics alerts remain non-grantable. DataStore and MemoryStore operations route through `execute_luau` with Enable Studio Access to API Services; Connect to the internet gates `HttpService`; uploads are permanent. Private-experience probe (3 November 2026): denials, upload folders, silent messaging publish, and `open_cloud_invoke` DataStore refusal matched docs; `Edit` DataModel refused `DataStoreService` (verify with Studio API access on).

## Deprecated cloud, data, and social APIs

| Deprecated | Use instead |
| :--- | :--- |
| `BadgeService:CheckUserBadgesAsync` | `GetUserBadgesAsync` |
| `MarketplaceService:PromptPremiumPurchase` | `PromptRobloxSubscriptionPurchase` |
| `BadgeService:AwardBadge`/`UserHasBadge` | `AwardBadgeAsync`/`UserHasBadgeAsync` |
| `MarketplaceService:GetProductInfo`/`PlayerOwnsAsset`/`PlayerOwnsBundle` | Their `Async` names |
| `Player:GetRankInGroup`/`GetRoleInGroup` (with or without Async) | `GroupService:GetRolesInGroupAsync` |
| `Player:IsInGroup`, `Player:GetFriendsOnline`, `Player:IsFriendsWith` | Their `Async` names |
| `GlobalDataStore:OnUpdate` | `MessagingService` announcement plus read |
| `DataModel.VIPServerId`/`VIPServerOwnerId` | `PrivateServerId`/`PrivateServerOwnerId` |
| `TeleportService:TeleportToSpawnByName`, `TeleportToPlaceInstance`, `TeleportPartyAsync`, `TeleportToPrivateServer`, `ReserveServer` (v702), `ReserveServerAsync`, `TeleportOptions.ShouldReserveServer`, `.ReservedServerAccessCode` (v746), `CustomizedTeleportUI` | `TeleportService:TeleportAsync` with `TeleportOptions.ReservedServerId` (`Teleport` itself is not deprecated; `TeleportAsyncResult.ReservedServerAccessCode` is not tagged and old codes still work) |
| `AnalyticsService:Fire*` (`FireCustomEvent`, `FireEvent`, `FireInGameEconomyEvent`, `FireLogEvent`, `FirePlayerProgressionEvent`) | `AnalyticsService:LogCustomEvent`, `LogEconomyEvent`, `LogProgressionEvent` |
| `AdGui.OnAdEvent`, `SocialService` call invites and phone book | Remove listener / flow (no replacement listed) |

Full deprecation inventory: `https://create.roblox.com/docs/reference/engine/deprecated.md`; report from it only when a name is unambiguous.

## Dates and maintenance

Dated engine and policy snapshots live in these four `currency/` shards and nowhere else in `packs/` (including avoiding relative time words like "new", "recent", and "coming soon"; state the maturity tag instead). Never invent a date or version; mark unconfirmed items `[UNVERIFIED]`.
