# QuickToolBox iOS Safari compatibility audit

## Scope
- Shared navigation and horizontal tool discovery
- Touch target sizing and tap behavior
- Safe-area handling for notched iPhones
- Dynamic viewport sizing for full-height workspaces and floating panels
- Form-control focus zoom prevention
- Nested scrolling and reduced-motion preferences
- JARVIS and global assistant mobile surfaces

## Changes in this branch
- Adds a final-loaded iOS Safari compatibility stylesheet; no tool business logic or API behavior is changed.
- Uses safe-area insets for navigation, the floating assistant and consent panel.
- Adds dynamic viewport fallbacks, touch scrolling, manipulation touch behavior and 44px mobile controls.
- Sets mobile form controls to 16px to avoid Safari's automatic focus zoom.
- Respects reduced-motion settings and disables hover transforms on touch devices.
- Adds static regression tests for the compatibility contract.

## Validation status
- Static source regression tests are included and should run with `npm test`.
- GitHub CI and the Vercel Preview must be checked after the PR is opened.
- Real-device verification is still required on iPhone Safari. The automated repository connector cannot emulate iOS Safari or confirm device-only behavior.

## Required real-device checks
1. Open the Preview on iPhone SE and iPhone 13/14/15/16 Safari.
2. Swipe the main navigation horizontally; open every primary route.
3. Tap representative buttons, calculators, text tools and file/PDF upload/download flows.
4. Test JARVIS chat, voice permission prompts, scrolling and the floating assistant.
5. Rotate portrait/landscape, focus form fields, open the keyboard, and inspect safe-area overlap.
6. Repeat key flows in iOS Chrome; note that iOS browsers share WebKit constraints.
7. Confirm no horizontal page overflow, clipped dialogs, stuck scroll, or inaccessible controls.

No merge to main or Production deployment is authorized by this change.
