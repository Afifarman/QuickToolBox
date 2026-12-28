# JARVIS 3.0 — JARVIS 2.0 audit and safe implementation plan

Audit baseline: `main` at the start of the JARVIS 3.0 foundation branch.

## Executive finding
JARVIS 2.0 is a bilingual chat/navigation assistant with browser voice support and a narrowly scoped approval-gated profile/local-record executor. It is not yet an autonomous website operator, repository coding agent, tool researcher, or self-updater. The dashboard must label those capabilities as planned or not connected until real implementations and evidence exist.

## Current implementation found
- `app/jarvis/page.js`: Bangla/English chat UI; Web Speech API input/output; 20 hard-coded Quick Access destinations; explicit navigation permission gate; chat requests go to `/api/ai`.
- `lib/jarvis-permissions.js`: allow-listed internal navigation; profile-only updates; allow-listed browser-local favorite/saved/history deletions; signed, action-bound, 60-second approval tickets.
- `app/api/jarvis/approval/route.js`: same-origin and authenticated ticket issue/consume; server-side Supabase ticket persistence.
- `app/api/jarvis/execute/route.js`: executes only profile metadata updates; returns authorization for exact browser-local deletion, which the browser performs. No generic code, tool, database or shell executor exists.
- `app/api/ai-agent/route.js`: planning, checklist, summarize, explain and a static tool-list function. It explicitly has no repository or account mutation tools.
- `lib/auto-fix/agent.js`: prompt construction for diagnosis only; it is not a coding agent or patch executor.
- PR #195 and PR #197 are merged: read-only route monitoring and Preview-safe monitoring workflow. Monitoring is not code repair.
- PR #196 remains open: consent-aware GA4 and visitor/popular-tool dashboard. Do not claim it is active in production or duplicate it; integrate after its dependency and owner review.
- Existing approval tests cover action allow-lists, signed tickets, expiry/replay protection, and exact local-record removal.

## Safety issue found and addressed in this foundation
The existing `.github/workflows/auto-ai-fix.yml` had a main-branch push trigger, `contents: write` and `pull-requests: write` permissions, required an `OPENAI_API_KEY`, generated patches automatically, pushed a repair branch and opened a PR. That is paid-provider-dependent and can make repository code changes without a fresh owner approval. This foundation replaces that workflow with read-only CI validation (tests/build only). It does not change Production or main; the change itself is proposed in this PR.

## JARVIS 3.0 target architecture
1. Observe: fixed first-party health checks, build/CI status, consent-aware analytics and tool usage.
2. Research: collect public, permitted evidence about tool demand, search intent and competing tool capabilities; record source, date, confidence and estimated free/paid operating cost.
3. Prioritize: rank candidate tools by demand, differentiation, implementation effort, reliability, privacy, accessibility and ongoing cost.
4. Propose: create a scoped implementation plan and owner-visible approval ticket.
5. Build: after approval for code/tool changes, work only on a feature branch in an isolated, bounded workspace; never on main.
6. Verify: tests, dependency/security checks, preview build, route checks and desktop/mobile visual QA.
7. Review: open a PR with evidence; Production deploy, merge, destructive changes, secret/config changes and data mutations remain owner-approved.
8. Learn: measure real usage and errors; do not invent visitors, demand, rankings or successful outcomes.

## Phased delivery
- Phase 1 (this PR): truthful Autonomy Center, audit record, and remove automatic paid/unapproved workflow writes.
- Phase 2: consolidate read-only monitoring and analytics (including PR #196 after review); add tool-health and event telemetry with consent/privacy controls.
- Phase 3: research and opportunity scoring with citations, date, confidence and cost estimates.
- Phase 4: owner-approved Tool Builder and coding agent, using an isolated local runtime or other explicitly configured free-first compute. No public Vercel shell/worker.
- Phase 5: branch/PR/Preview orchestration, visual QA, approval tickets and immutable activity logs.
- Phase 6: scheduled autonomous observe/research/report cycles. Build or delete actions remain approval-gated.

## $0 / availability constraints
Free software does not mean unlimited compute. Vercel serverless functions are not a persistent Docker host. A truly always-on coding agent requires an owner-controlled machine or a separately provisioned runtime. Do not silently use paid APIs, paid fallbacks, or a provider that may incur charges. Local inference must be benchmarked on the actual machine before enabling repository write access.

## Non-negotiable permissions
- Read-only monitoring and public research may run automatically within fixed rate, route and privacy limits.
- Tool creation, source-code edits, dependency changes, branch pushes, database writes, destructive actions and secret/config changes require explicit owner approval before execution.
- Agent changes stay on a dedicated feature branch; PR and Preview only.
- No auto-merge, no direct main writes, no Production deployment.
- No arbitrary shell execution from the public website. Any later code runtime must be isolated and explicitly paired.
- Every capability must show honest states: active, needs setup, awaiting approval, planned, failed.

## Acceptance criteria for this foundation
- `/jarvis/autonomy` describes current vs planned capabilities truthfully.
- Existing JARVIS chat and permission behavior remains intact.
- The auto-fix workflow no longer calls paid AI or writes branches/PRs automatically.
- GitHub Actions and Vercel Preview validate this branch.
- No merge, main write, Production deploy, or Production environment change.
