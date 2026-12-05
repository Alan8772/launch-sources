# Product Radar v0.1

Windows / Node.js 22.13+:

```powershell
npm install
npm test
npm start
```

Open http://localhost:8787. First run establishes a baseline; recent dated items may appear immediately. Leave the process running for scans every six hours. SQLite lives in radar-data/. No GitHub Actions or AI API.

This is an initial implementation, not a verified 130-source integration. Generic HTML and sitemap path rules require per-site validation, MCP endpoints are explicitly unsupported, no browser fallback yet, and JSON schema assumptions need checking. Only explicitly identified external official URLs are shown as such. Source errors remain visible. Do not expose the local server publicly. Respect source terms and robots.txt. Existing source catalog and MIT attribution remain intact.

## v0.2
Non-destructive SQLite migration; excludes two known news feeds, separates pending official links, adds RSS entity repair, source retries and diagnostic timings. Existing historical records preserved. Generic extraction remains incomplete; MCP and Playwright are not implemented in this revision. No live source validation performed. Dates displayed in Asia/Shanghai.

## v0.3
Run `npm install` and `npm run browser:install` before starting. Adds Playwright fallback for accessible dynamic HTML sources, structured product data extraction, configurable per-source includePatterns in radar/adapters.json, and engine diagnostics. No bypass of access challenges. The first successful scan after rule changes re-baselines newly matched undated URLs to avoid a false spike; existing history is preserved. MCP still requires explicit read-only tool mapping and is not implemented. Adapter file is initially empty; per-site rules and live reliability have not been verified.

## v0.4
Adds local dictionary-based EMD/PMD candidate classification (not verified search demand), public-suffix parsing, official-link scoring, category rules, and IANA bootstrap RDAP lookup with SQLite cache. Successful registration dates are cached; unknown/error results can be retried after 24 hours. Domain age is not website launch age. X and TrustMRR columns explicitly show not configured. No data deletion; no paid AI. Run npm install then npm start. Tests added but not executed in this environment.

## v0.5
Optional paid X discovery via official xAI Responses API and native x_search. Copy .env.example to .env and set XAI_API_KEY locally. The dashboard button requires explicit confirmation; one-hour persisted cooldown. No paid calls on ordinary six-hour scans. Results require a native X citation and a timestamp within 24h; they are model-extracted, not independently verified. Check original posts. Usage stored in social_runs. TrustMRR is deliberately not integrated: its current acceptable use terms prohibit workflows for copying successful startups; see https://trustmrr.com/terms. No live API or local execution tests performed.

## v0.6
X and TrustMRR are deferred. Social API routes and UI removed from active runtime; historical social tables and module retained. No paid calls. Adds persisted scan history, pending-link retry cooldown, 30-day view, category and age/EMD sorting, source status filter and CSV export. No database deletion. Live source adapters and MCP still require verification. No live execution test performed.

## v0.7
Persistent normalized website identities, historical earliest-discovery lookup, saved/read/unread marks, saved history view, official link evidence, expanded local EMD vocabulary. Existing tables retained. No X or TrustMRR calls. Source-specific adapter file remains unverified; no MCP integration or live execution test in this revision.

## v0.8
Adds MCP SDK read-only allowlist integration for documented Founder.best get_launches and Uneed get_recent_launches, schema checking and mapping. Other endpoints not blindly called: PeerPush and ScrollLaunch use provisional public HTML adapters, Ufind remains unsupported. Fazier and SaaSHub path rules updated from public pages. AlternativeTo disabled pending permission for automated reuse. No live MCP calls or full source acceptance test performed; argument and response mappings may need adjustment. Existing database preserved; no X/TrustMRR calls. Run npm install then npm start.

## v0.9
Per-source diagnostic history, failure streaks, scheduled retry backoff, gzip support and diagnostic JSON download. Manual scans still override scheduled backoff. Existing data retained. Live tests pending.

## v0.10
Seven provisional source route adapters, malformed RSS recovery, parser versus access-error classification, and same-host URL path samples in diagnostic JSON. Existing database retained. No live scan or unit test execution performed here; adapter success needs a new diagnostic run. No new dependencies or paid APIs.

## v0.11
Diagnostic-driven strict route filters for 24 sources, including provisional single-segment 1000.tools and BuildVoyage listing endpoint. Updated sources rebaseline when ruleVersion changes; existing database rows are preserved. Rules based on observed URL samples, not verified live page content. No paid APIs. Run a full scan manually to refresh changed sources. Existing historical false positives are not deleted. No runtime tests executed here.

## v0.12
Adds provisional root-path rules for Findly and SubmitAITools from diagnostic samples, provisional AI Directories listing rule, excludes Toolfio directory listings, and reversible rule_hidden quarantine for known old route mismatches on Fazier, AIWithMe, ConfettiSaaS, AI Agents Directory and BuildVoyage. No rows deleted. Adds changed-rule scan button. No runtime tests executed; new routes and sample classifications need live validation. X/TrustMRR remain disabled.

## v0.13
Conservative detail metadata enrichment from product-matched JSON-LD, H1 and meta description; conflicting official links stay unresolved. Existing official links are preserved. Publication evidence and first discovery are shown separately, with a freshness filter. Existing known official products can receive metadata enrichment. No paid APIs, no data deletion. Unit fixtures added but not executed; actual extraction improvement needs runtime validation.

## v0.14
Default source/browser/detail concurrency 16/3/6, configurable via RADAR_SOURCE_CONCURRENCY, RADAR_BROWSER_CONCURRENCY, RADAR_DETAIL_CONCURRENCY. Concurrent HTTP calls coalesced by URL, per-origin HTTP task concurrency 2, browser work limited and coalesced. Worker pool drains before reporting unexpected failures. Phase timing and request metrics in UI and diagnostics. No paid integrations. No live runtime benchmarks or complete unit-test execution here.

## v0.15
Fixes stale failure backoff suppressing updated adapters. Separate attempted configuration fingerprint from last successful baseline version; each changed configuration is tried once regardless of previous failure streak, then normal backoff resumes. First upgrade rechecks all sources including previously failed sources (excluded sources remain excluded). Diagnostics include current configuration signature, last attempted signature and run ID, effective URL, latest scan record. No data deletion. Scheduler regression tests provided. Full live network acceptance remains pending.

## v0.16 (review branch)
Replace custom HTTP and browser transports with Crawlee 3.18 HttpCrawler and PlaywrightCrawler, per-run RequestQueue, framework retries and AutoscaledPool. Preserve business orchestration and SQLite. Local integration test added; not executed here. Do not merge before running npm install, npm run test:engine, npm test and a live scan against a copy of the database. Robots handling and redirect behavior require acceptance testing. No X/TrustMRR.

## v0.17
Each scan creates an isolated Node subprocess hosting Crawlee. A real loopback HTTP probe runs before sources are checked, preventing bulk source status corruption on startup failure. Fatal worker errors and timeouts abort the affected scan without overwriting unprocessed source statuses; error stacks are retained. Next scheduled/manual scan starts a fresh process. Old stack-overflow failures retry on upgrade. Three-session integration regression test added. Root cause within Crawlee is not proven by the supplied diagnostic; process isolation addresses suspected cross-run state. Runtime tests remain unexecuted in the editing environment.

## v0.18
Single-flight automatic worker recovery: one replacement per scan, concurrent callers share the replacement, affected requests replay once, normal HTTP errors never trigger process restart. Retains source status on persistent fatal failure. Recovery events exposed in diagnostics. No dependency or adapter changes. Regression fixtures added, actual Crawlee/network integration not yet verified in this environment.

### v0.18 recovery hotfix
A failed replacement probe previously allowed the next caller to create a third worker. Terminal failures are now latched for the rest of the scan. Reproduced with a dependency-free regression fixture on Node 22.16.0: before 3/4 pass, after 4/4 pass. Full Crawlee integration remains unverified.

## v0.18.1
UI now exposes scan submission errors (including HTTP 409), initialization and engine failures, restores source table, and adds cooperative stop. Stop closes the engine; already executing independent MCP/RDAP calls may take until their timeout to drain. MCP handshake gets explicit timeout. Not runtime validated here.
