# JARVIS permission and confirmation contract

All JARVIS-triggered side effects must pass through the permission policy. Never call a tool directly from an AI-generated instruction.

## Action types

- `tool`: open/run a QuickToolBox tool. Show the exact tool name and operation.
- `update`: modify data. Show the target record/resource and a concise before/after summary.
- `delete`: destructive action. Show the exact target, require an explicit approval click, and require the user to type `DELETE`.

## Required flow

1. Parse the requested operation into a typed action. The model may propose an action, but cannot grant permission.
2. Validate it with `classifyJarvisAction`. Unknown or incomplete actions fail closed.
3. Show `JarvisPermissionGate` with the exact target and summary.
4. On Cancel, discard the pending operation and any approval ticket.
5. On explicit approval, issue a short-lived ticket with `issueJarvisApproval`.
6. Immediately before the side effect, call `validateJarvisApproval` against the exact same action. Discard the ticket after one use.
7. Record outcome metadata (action type, target identifier, approved/cancelled/failed, timestamp) without storing secrets or unnecessary personal data.

## Security invariants

- No blanket "always allow" permission.
- A prior approval does not authorize a different target, changed parameters, or a later operation.
- Delete requires typed confirmation in addition to the approval click.
- Confirmation must be shown in the UI; chat text such as "yes" is not sufficient by itself.
- Tool adapters and API routes must independently enforce authorization. A client-side dialog is not a security boundary.
- Never allow JARVIS to execute arbitrary URLs, SQL, shell commands, or unrestricted API calls.
- Authentication/ownership checks and server-side validation remain mandatory for protected data.
- GitHub merge, production deployment, account/security settings, and external computer control are outside this permission scope and remain separately blocked.
