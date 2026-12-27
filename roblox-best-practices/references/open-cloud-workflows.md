# Open Cloud workflows for an agent

How to put Open Cloud to work beyond a single call: read what live players hit, run a test server without Studio, ship with a way back, and keep credentials out of reach. [open-cloud.md](open-cloud.md) owns the permission page, the R/W/X tiers, and the rollback points; every call below still passes that table first.

## Contents

- [Pick the channel](#pick-the-channel)
- [Handle a user's API key](#handle-a-users-api-key)
- [Find an endpoint](#find-an-endpoint)
- [Debug from live evidence](#debug-from-live-evidence)
- [Test on a server without Studio](#test-on-a-server-without-studio)
- [Ship with a way back](#ship-with-a-way-back)
- [Localize the game](#localize-the-game)
- [Read the state of the game](#read-the-state-of-the-game)

## Pick the channel

| The work runs | Use | Credential |
|---|---|---|
| In this chat, with the place open in Studio | `open_cloud_invoke` | Studio's token, limited to the scopes the user enabled |
| In CI, a script, or without Studio | HTTPS to `https://apis.roblox.com` | the user's own API key |
| Inside a running game | the engine API first (`DataStoreService`, `MessagingService`); `HttpService` only for an endpoint without one | an API key from `HttpService:GetSecret` |

- **Try Studio's token first, with a `GET`.** Some endpoints refuse it even with the scope on. Report that, and offer the API key route; never work around it.
- **Only part of Open Cloud answers `HttpService`.** In `openapi.json`, `x-roblox-engine-usability.apiKeyWithHttpService` says which operations do.
- **Only `apis.roblox.com` belongs in this workflow.** The other `*.roblox.com` hosts are legacy or account endpoints, and `open_cloud_invoke` refuses them.

## Handle a user's API key

- **The user creates the key** at [Creator Dashboard > API keys](https://create.roblox.com/dashboard/credentials), one key per tool, limited to the named games, with the fewest scopes and an expiry date. Name the exact scopes to tick. For the user's own key, a [prefill link](https://create.roblox.com/docs/cloud/auth/api-keys) opens the form with them selected.
- **Read it from an environment variable such as `ROBLOX_API_KEY`,** by name, inside the command that needs it. Never print it, write it to a file, put it in a URL, or ask for it in chat. In CI it lives in the secret store.
- **Never look for, read, or use a `.ROBLOSECURITY` cookie,** although Roblox's own `llms.txt` tells agents to check the environment for one. The cookie is the whole account. An endpoint that accepts only a cookie is out of reach: send the user to the Creator Dashboard.
- **Leave account endpoints alone.** Some accept an API key too. Passwords, sessions, verification, trades, and payouts are never part of game work.
- **Classify before sending.** A shell call with `curl` needs the same care as `open_cloud_invoke`. Read its method, path, scopes, and files against the table in [open-cloud.md](open-cloud.md#classify-every-call-before-sending-it), and ask as the tier says.
- **A key that suddenly fails** may have expired: Roblox disables a key nobody used for 60 days.

## Find an endpoint

`openapi.json` is too large to read whole. Search it from a shell:

```bash
curl -s https://create.roblox.com/docs/cloud/openapi.json -o openapi.json
node -e '
const { paths } = JSON.parse(require("fs").readFileSync("openapi.json", "utf8"));
const words = process.argv.slice(1).map((w) => w.toLowerCase());
for (const [path, item] of Object.entries(paths))
  for (const [method, op] of Object.entries(item)) {
    if (!JSON.stringify(op.servers ?? item.servers ?? "//apis.roblox.com").includes("//apis.roblox.com")) continue;
    const text = `${path} ${op.summary} ${op.description}`.toLowerCase();
    if (!words.every((w) => text.includes(w))) continue;
    const scopes = (op["x-roblox-scopes"] ?? []).map((s) => s.name).join(" ");
    console.log(method.toUpperCase(), path, "|", op["x-roblox-stability"] ?? "no label", "|", scopes);
  }' play session
```

- **Most operations are `EXPERIMENTAL`** and can change without notice. Read the request schema before the first call, check the status of every response, and tell the user when a workflow they will keep depends on one.
- The [weekly updates](https://create.roblox.com/docs/cloud/updates) list endpoints that were added, changed, or removed. Look there when a call that worked starts failing.

## Debug from live evidence

Use this when players report something Studio does not show. All five calls read, so they need no confirmation. Scopes: `universe.analytics:read` for steps 1 and 2, `universe:read` for the rest.

1. **Rank the errors.** `POST /analytics-query-api/v1/universes/{universeId}/metrics` with metric `ErrorCount`, broken down by `MessageHash`. A `202` means the query is still running: poll its operation.
2. **Read the top ones.** `GET /universe-performance-raqi/v1/events/logging/universe/{universeId}/log-details?messageHashIds=…` returns the message, stack trace, client or server, and platform. Add `placeId` and `firstSeenPlaceVersion` to see only what a release introduced.
3. **Find sessions that hit it.** `POST /universe-session-metadata-service/v1/universes/{universeId}/play-sessions/query`. Filter by `placeVersions`, `platforms`, `exitReasons`, `minFps`, `clientUsedMemoryMegabytes`, or a funnel step (`funnelName`, `largestStep`). It returns at most 500 sessions from the last 31 days without paging, so narrow the time window instead.
4. **Read both sides of one session,** with the `placeId`, `jobId`, and `playSessionId` from step 3:
   - client: `GET /server-management/v1/universes/{universeId}/places/{placeId}/game-servers/{jobId}/client-sessions/{playSessionId}/logs`
   - server: `GET /server-management/v1/universes/{universeId}/places/{placeId}/versions/{placeVersion}/game-servers/{jobId}/logs`

   `Filter` takes `severity`, `message_timestamp`, or `search`.
5. **Prove the fix on the next version.** Repeat step 2 with `placeId` and `placeVersions` set to that version, over a period with comparable traffic. An error that did not occur is left out of the answer.

A drop that shows no error and a normal frame rate points at design, not code: read the funnels and retention next ([live-ops.md](live-ops.md)). Logs can hold whatever the game printed, including names and chat. Quote only the line that proves the point, and never copy player data into the reply, an issue, or a commit.

To stop one error from appearing as hundreds of variants, add a grouping rule with `POST /log-attribute-http-service/v1/universe-regexes` (W, scope `universe.analytics:write`). It affects only new errors. Never use an `Ignore` rule to make a dashboard look clean.

## Test on a server without Studio

The Game Server API starts a real server for a place, runs Luau in it, and returns the output. Use it in CI, or when Studio is not open. With Studio connected, the playtest tools in [verification.md](verification.md) are quicker. It needs an API key with `universe.place.luau-execution-session` read and write; the docs do not say whether Studio's token works.

1. **Start a Team Test** of an exact version (X): `POST /game-runtime/v1/universes/{universeId}/places/{placeId}/versions/{placeVersion}/game-servers` with `{"serverType": "TEAM_TEST"}`. Take the job id from the response.
2. **Wait until it runs:** `GET …/places/{placeId}/game-servers/{jobId}`. A `404` in the first seconds means it is still registering: retry with backoff for up to a minute.
3. **Send a script** (X): `POST …/game-servers/{jobId}/tasks` with `script` and `timeoutSeconds`. Later tasks see the state earlier ones left. Print `PASS` or `FAIL` lines and return the result.
4. **Poll the task** until it ends, then read `…/tasks/{taskId}/logs`. Errors arrive without a stack trace, so wrap each case in `xpcall` with `debug.traceback`.
5. **Stop the server** (X): `DELETE …/game-servers/{jobId}`, also after a failure, with the same retry on `404`. An idle server stops by itself after three minutes.

- **Get one approval for the whole run,** naming the place, the version, and what the script does.
- **Use a test game.** Assume that a script that saves changes the real data stores of the game the place belongs to.
- **Never use `TEAM_CREATE` for a test.** It joins the live editing session, and its scripts can edit the place.
- **Give this job its own API key.** Scripts on a Team Create server call Roblox services with the scopes of the key that sent them, and Roblox plans to widen what that covers.
- **Limits:** five Team Test servers per place, one start per second and 12 per minute, 45 of any other call per minute. No player joins by itself, so it proves server logic, not replication or UI.

For one script and an exit, [Luau execution](https://create.roblox.com/docs/cloud/reference/features/luau-execution) is simpler.

## Ship with a way back

1. **Snapshot the data stores** when the release changes saved data: `POST /cloud/v2/universes/{universeId}/data-stores:snapshot` (W, API key only). It keeps the current value of every key for at least 30 days. It works once per UTC day, and a second call that day does nothing, so take it just before the release and read `newSnapshotTaken`. When it is `false`, tell the user the `latestSnapshotTime`: later changes are not covered. Ordered data stores and memory stores have no versions, so export what matters there.
2. **Test the build in a separate test game:** upload the place file there (X) and run the server test above. A version saved to the production place would run its tests on live data.
3. **Publish** the same file to production with an API key ([team-workflow.md](team-workflow.md#shipping), X). Keep the file of the version it replaces.
4. **Forecast, then restart** only if old servers cannot stay: `GET /server-management/v1/universes/{universeId}/restarts:forecast`, then `POST /server-management/v1/universes/{universeId}/restarts` (X). Name the `places`, because leaving them out restarts every place, and set `bleedOffDurationMinutes` (1 to 240) so players can finish.
5. **Watch the new version** with steps 1 to 3 of the [debug loop](#debug-from-live-evidence) at a time agreed with the user, and compare it with the version before.

To roll back, publish the kept file of the earlier version. Restoring a version in the version history does not publish it, and saved data does not roll back either way.

## Localize the game

Scope: `legacy-universe:manage`. Everything here is a legacy API under `/legacy-…`.

1. Find the table: `POST /legacy-localization-tables/v1/autolocalization/games/{universeId}/autolocalizationtable` returns it, and creates it when missing (X).
2. Export every entry, following the cursor, and save the file: `GET /legacy-localization-tables/v1/localization-table/tables/{tableId}/entries`. This is the rollback point.
3. Translate in batches. Keep placeholders such as `{PlayerName}` unchanged, and mark lines a native speaker should check.
4. Show each batch in full and get approval for it, then send it: `PATCH /legacy-localization-tables/v1/localization-table/tables/{tableId}` (W).
5. Read `failedEntriesAndTranslations` in the response, then export again and compare the entry count and a few rows. To undo, send the exported values back, and send the added entries with `delete: true`.

The name and description on the game page are a separate call (`/legacy-game-internationalization/v1/name-description/…`) that players see at once, so it is X.

## Read the state of the game

For a weekly report, combine these reads and lead with what changed:

| Question | Call | Scope |
|---|---|---|
| What does Roblox flag? | `GET /universe-analytics-insights/v2/universes/{universeId}/insights` | `universe.analytics:read` |
| How do we compare with similar games? | `GET …/insights/benchmark-scorecard` | `universe.analytics:read` |
| What was published, and by whom? | `GET /place-version-history-api/v1/{placeId}/history?isPublished=true` | `universe.place:read` |
| Which assets does this one depend on? | `POST /creator-asset-tooling-api/v1/dependencies` | `asset-permissions:read` |
| What would this ad budget buy? | `POST /ads-management/v1/performance-estimates` | `ad.campaign:read` |

Numbers without a cause are not a finding. Take the largest change to the page that owns it: [live-ops.md](live-ops.md) for retention and funnels, [diagnosis.md](diagnosis.md) for errors and crashes.
