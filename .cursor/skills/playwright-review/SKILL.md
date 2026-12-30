---
name: playwright-review
description: Review Classroom Tracker in a real browser with the Playwright plugin and share a developer report. Use for any new feature, existing-feature change, bug fix, bug reproduction, UI check, or when asked to verify the app.
---

# Playwright review

Use this skill before declaring any new feature, existing-feature change, bug fix, or bug reproduction complete. The developer must receive a Playwright report in the same turn.

## Tools

- MCP namespace: `plugin-playwright-playwright`
- Always call `GetDynamicTools` for that namespace (or the specific tool) before `CallDynamicTool`
- Prefer `browser_snapshot` for structure and actions; use `browser_take_screenshot` when layout, styling, or visual bugs matter
- Check `browser_console_messages` and `browser_network_requests` after the flow
- Do not use `browser_run_code_unsafe` unless snapshot-based tools cannot complete the check

If the namespace is missing or `needsAuth`, say so in the report. Fall back to `npm run test:e2e` and/or curl. Do not claim a Playwright review happened.

## Local app

- Web: `http://localhost:5173`
- API health: `http://localhost:3001/health`
- Start if needed: `npm run dev:api` and `npm run dev:web`
- Seeded class teacher: `teacher@demo.local` / `Teacher123!`
- Seeded admin: `admin@demo.local` / `Admin123!`
- Demo class: **8-B** (40 students)
- Existing smoke: `npm run test:e2e` (`e2e/smoke.spec.ts`)

Phone viewport first: `browser_resize` to **390 × 844**. Use desktop **1280 × 800** when layout, sidebar, or marking-grid width changed.

## Workflow

1. Identify the user-facing change and the pages that share its state.
2. Confirm web and API are up. If the database is unreachable, record that as a blocker.
3. Open Playwright, resize to phone width, go to `/login`.
4. Sign in with the role the change needs (teacher by default; admin for school/roster admin work).
5. Reproduce or exercise the flow the way a teacher would: tap, type, submit, navigate. A screenshot of the first paint is not verification.
6. Check related routes that read the same data (dashboard, classes, grid, students, defaulters, reports, settings, admin).
7. Probe empty, error, and permission states the change can affect.
8. Read console errors and failed network requests.
9. If you find a bug, fix it when that is in scope, then re-run the same Playwright flow.
10. Close the Playwright browser when the review is finished.
11. Share the report below with the developer. Do not omit it.

For bug reproduction: reproduce first, capture the failing state, then verify the fix with the same steps.

## Report template

Share this in chat after every review:

```markdown
## Playwright report

**Verdict:** pass | fail | blocked
**Change reviewed:** [feature / fix / reproduction]
**Viewport:** 390×844 [and 1280×800 if used]
**Account:** teacher@demo.local | admin@demo.local

### Steps
1. ...
2. ...

### Results
- Passed: ...
- Failed: ...
- Console / network: none | [errors]
- Related pages checked: ...

### Not verified
- ...
```

Keep the report factual. Include the failing URL, visible error, and reproduction steps when the verdict is fail or blocked.
