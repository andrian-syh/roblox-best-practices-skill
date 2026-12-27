# Cases: Monetization

Blueprints for anything involving Robux. Money bugs are the most expensive kind: a lost grant costs a refund and a review, a double grant costs the economy.

**Preflight:** identify the case, check ceilings ([limits-budgets.md](../limits-budgets.md)), fix the server/client split, check for a data library overlay ([community-libraries.md](../community-libraries.md)), and decide how you will verify it ([verification.md](../verification.md)).

## Developer Product purchase (ProcessReceipt)

**Recognize:** "buy coins", "consumable", "revive", "developer product", "ProcessReceipt"
**Dominant risk:** double-granting or losing a paid item.
**Server/client:** the client may prompt the purchase; only the server grants anything.
**Assembly:**
1. Register **exactly one** `ProcessReceipt` callback game-wide, in one server script.
2. On receipt: look up the `PurchaseId` in the player's durably stored history. Already present means already granted, so return `PurchaseGranted` immediately.
3. Otherwise apply the grant, record the `PurchaseId` in the same data profile, and **persist it**.
4. Without session locking, do steps 2 and 3 inside one `UpdateAsync` callback: check the stored history, and add to the stored balance instead of writing the copy from the join. A grant that another server saved then counts too.
5. Only after the write is durable, return `PurchaseGranted`.
6. Return `NotProcessedYet` when the player left, their data is not loaded, or the grant or save failed. Roblox retries; that is the mechanism, not an error.
7. Wrap the whole handler body in `pcall` so a thrown error cannot silently drop the receipt.
**Never:** return `PurchaseGranted` before the grant is saved · grant from the client · assume the player is online during a retry.
**Failure modes:** a server crash between granting and saving. Ordering the grant, the save, and the acknowledgement in that exact sequence is what makes the retry safe.
**Where the history lives:** inside the player's own profile, as a capped list of handled `PurchaseId`s saved in the same write as the grant. One object, one write, one consistent state: a separate "purchases" store can succeed while the grant fails, or fail after it, and then the retry pays twice. When the store holds a plain number, save a table with the balance and the history instead, accept the old number on load, and change every other script that writes that key. **Session locking is what removes the cross-server race**: it guarantees no other server read or wrote the profile between this server's load and save ([patterns/data.md](../patterns/data.md#data-persistence)).
**Reading back after a failure:** if a save fails and the handler needs to know whether the grant actually landed before returning `NotProcessedYet`, take that read with `DataStoreGetOptions.UseCache = false`. The default four-second cache will otherwise answer from exactly the state you are trying to check.
**Verify:** grant a product, then force a shutdown before the autosave; rejoin and confirm exactly one grant exists.
**Deeper:** [monetization-policy.md](../monetization-policy.md#processreceipt-developer-products-correctness-rules)

## Pass and subscription gating

**Recognize:** "VIP", "game pass", "double coins", "subscription", "premium perk"
**Dominant risk:** trusting a client claim of ownership, and stale entitlement in either direction: a mid-session purchase not applied, or a pass free trial or refund that ended while a cached or saved `true` keeps the perk.
**Server/client:** ownership is checked server-side each time access matters; the client may render a locked state but never enforces it.
**Assembly:**
1. Check pass access server-side with `UserOwnsGamePassAsync` (or the subscription status API) wrapped in `pcall`, on join, on spawn, and at the point of use. Roblox caches the result internally, so repeated calls are cheap and turn `false` when a trial ends ([passes](https://create.roblox.com/docs/production/monetization/passes#free-trials)).
2. Apply pass benefits at runtime from that check. Never save them, and never store "owns pass" in data or a session table: no event fires when a trial ends.
3. On `PromptGamePassPurchaseFinished`, apply the same runtime benefits as on join. It also fires with `purchaseSuccess = true` when a trial starts.
4. Before any permanent grant (currency, saved unlock, one-time bonus), call `MarketplaceService:GetPassOwnershipAsync(player, passId)` and require `Owned`. `Active` is true for a purchase or a running trial and matches `UserOwnsGamePassAsync`. Anything a player keeps or spends belongs in a Developer Product.
5. Gate the **effect** server-side at the point of use, not only in the UI. Handle subscription lapse: entitlement can end mid-session.
**Never:** accept a client-sent "I own this" · gate only in the UI · cache or save pass ownership or its benefits · grant a permanent reward from `PromptGamePassPurchaseFinished` without `Owned`.
**Failure modes:** a cached `true` that outlives a trial or refund; a gift flow that refuses a trial player because `UserOwnsGamePassAsync` is true (check the recipient's `Owned` instead). When a check fails, deny that access and check again at the next point of use rather than writing a "not owned" result anywhere.
**Verify:** buy the pass mid-session and confirm the perk applies without a rejoin. In a Studio playtest a free trial lasts one hour: start one, let it expire, and confirm the perk ends and nothing was saved.
**Deeper:** [monetization-policy.md](../monetization-policy.md#choosing-the-product-type)

## Randomized rewards (gacha, loot boxes, crates)

**Recognize:** "crate", "loot box", "spin", "random reward", "drop rate", "banner"
**Dominant risk:** policy compliance, then odds integrity. Getting this wrong is a platform problem, not just a bug.
**Server/client:** the roll happens on the server. The client plays an animation of a result it has already been told.
**Assembly:**
1. **Gate on policy first.** Call `PolicyService:GetPolicyInfoForPlayerAsync` once per session, cache it, and hide or disable paid random items when `ArePaidRandomItemsRestricted` is true. On API failure, **fail closed** and treat the player as most restricted.
2. Keep **one odds table per generator** that both the server roll and the disclosure UI read. For a paid generator the outcomes and odds are public by policy, so replicating that table is correct; keep server-only what is not disclosed (the random source, per-player pity state, unreleased items) ([monetization-policy.md](../monetization-policy.md#paid-random-items)).
3. Roll server-side, grant, and persist before telling the client what it won.
4. Disclose every outcome with odds summing to 100% before any Robux or purchased currency is spent, and show boosted odds while a modifier is active.
5. Rate-limit rolls per player like any other remote action.
**Never:** roll on the client · keep a second copy of the odds for the label · retrofit the policy branch after monetization ships · let the animation determine the outcome.
**Failure modes:** the client learning the result early and disconnecting to reroll. Persist the outcome before the reveal, so a disconnect cannot undo it.
**Verify:** disconnect mid-animation and confirm the reward is already committed on rejoin.
**Deeper:** [monetization-policy.md](../monetization-policy.md#policy-compliance-policyservice) · [genres.md](../genres.md#simulator--tycoon--idle)
