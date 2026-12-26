# JARVIS 3.0 — Tool Research & Recommendation Engine

## Scope
Read-only tool discovery across PDF & Documents, Image & Media, SEO & Web, Developer Utilities, and Education. Research combines separate public evidence sources and must not collapse them into a single unsupported demand metric.

## Free public sources
1. **Google Trends Bangladesh Trending RSS** (https://trends.google.com/trending/rss?geo=BD): current trending search topics and approximate traffic buckets where supplied. This is a discovery snapshot, not historical keyword volume and not evidence that a particular tool is wanted. The UI links to Google Trends Explore for manual comparison of exact candidate keywords.
2. **Google Trends official API**: not integrated as an assumed public API. Google's official API was announced as an alpha for a limited number of testers; only enable it if the owner later obtains approved access and supplies authorized credentials. No unofficial scraping or paid proxy is used.
3. **npm Registry search + npm Downloads API**: discovers packages for each category and retrieves the public last-month download count. Package downloads are package adoption/installation signals, not web-app visitors, unique users, or proof of end-user demand.
4. **Stack Exchange API / Stack Overflow tags**: public tag question counts are a proxy for developer interest and recurring questions, not consumer usage or market size.
5. **GitHub public repository search**: stars, forks, freshness and declared license provide open-source community signals only.

## GitHub scoring
Each repository receives a transparent 0–100 prioritization proxy: repository popularity (stars, up to 45), community signal (forks, up to 20), freshness (recent push, up to 20), declared license (10), and non-archived status (5). This score is not traffic, search volume, downloads, security certification, or proof of end-user demand.

## Recommendation rubric
1. Demand: look for converging signals; exact Google Trends keyword comparisons should be manually checked before claiming search demand.
2. Fit: solve an unmet QuickToolBox task; check current route/tool inventory for duplication.
3. Free-first: prefer browser-side implementations and permissive open-source dependencies; no paid API requirement.
4. Safety: inspect license, maintenance, privacy, file handling, dependency health, and mobile support.
5. Delivery: propose scope, cost, risk, acceptance tests, and a feature-branch/Preview plan.

## Scheduled research
A GitHub Actions workflow runs weekly (Monday 03:00 UTC) and supports manual dispatch. It writes Markdown and JSON reports as 30-day workflow artifacts only; it does not commit back to the repository, create issues, or modify application data. The workflow has contents: read permission. The scheduled report includes GitHub, npm, Stack Overflow, and Google Trends RSS signals.

## Safety boundaries
- Research is read-only and user-triggered or scheduled; all data sources are public and no paid API key is required.
- Public metadata is untrusted input and rendered as text.
- No repository writes, code generation, dependency installation, database writes, tool additions, or Production deployments occur from the research endpoint or scheduled workflow.
- New tool implementation, code/dependency updates, and deletion require explicit owner approval. Approved work must use a feature branch, PR, tests, and Vercel Preview. Production remains locked until a separate explicit approval.

## Limitations
Google Trends RSS only exposes current trending topics; exact historical keyword interest requires manual Google Trends Explore export or approved official alpha access. npm download counts can include automated/CI downloads and do not equal unique users. Stack Overflow question counts reflect developer Q&A activity. GitHub stars/forks can be gamed or stale. Unauthenticated APIs may rate-limit; each source fails independently and should be shown as unavailable rather than fabricated.
