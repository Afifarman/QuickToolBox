# JARVIS 3.0 — Tool Research & Recommendation Engine

## Scope
Read-only discovery of open-source tools using the public GitHub repository search API. Five categories: PDF & Documents, Image & Media, SEO & Web, Developer Utilities, and Education.

## Evidence and scoring
Each candidate receives a transparent 0–100 prioritization proxy: repository popularity (stars, up to 45), community signal (forks, up to 20), freshness (recent push, up to 20), declared license (10), and non-archived maintenance status (5). The score is not website traffic, Google search volume, downloads, security certification, or proof of end-user demand. UI labels all evidence and timestamps. Missing license is shown as Not declared and receives no license points.

## Recommendation rubric
1. Demand: prefer corroborated search/usage signals when available; never present stars as traffic.
2. Fit: solve an unmet QuickToolBox task; check current route/tool inventory for duplication.
3. Free-first: prefer client-side implementations and permissive open-source dependencies; no paid API requirement.
4. Safety: inspect license, maintenance, privacy, file handling, dependency health, and mobile support.
5. Delivery: propose scope, cost, risk, acceptance tests, and a feature-branch/Preview plan.

## Scheduled research
A GitHub Actions workflow runs weekly (Monday 03:00 UTC) and supports manual dispatch. It writes Markdown and JSON reports as a 30-day workflow artifact only; it does not commit back to the repository, create issues, or modify application data. The workflow has `contents: read` permission.

## Safety boundaries
- Research is read-only and user-triggered; GitHub API calls use no token and no paid service.
- Public repository metadata is untrusted input; rendered descriptions are plain text.
- No repository writes, dependency installs, code generation, database writes, tool additions, or Production deployments occur from the research endpoint.
- New tool implementation, code/dependency updates, and deletion require explicit owner approval. Approved work must use a feature branch, PR, tests, and Vercel Preview. Production remains locked until a separate explicit approval.

## Limitations
GitHub stars/forks are community proxies and can be gamed or stale. Unauthenticated GitHub API rate limits apply. This first version does not claim Google Trends/search volume, Similarweb traffic, npm downloads, or competitor traffic unless a separate public source is integrated and independently cited.
