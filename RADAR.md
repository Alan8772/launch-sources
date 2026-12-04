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
