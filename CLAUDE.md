# CLAUDE.md — Maestro Mobile QA Pipeline Rules

This repository is a declarative **Android + iOS** mobile automation framework powered by **Maestro** with YAML flow validation, JUnit observability reporting, and AI-assisted QA workflows.

## Non-Negotiable Rules

1. **Cross-Platform Parameterization:**
   - Every flow must use `appId: ${APP_ID}` (injected via `-e APP_ID=com.wdiodemoapp` on Android and `-e APP_ID=org.wdiodemoapp` on iOS).
   - Use `when: { platform: Android }` / `when: { platform: iOS }` only when a native control exposes different accessibility properties.
2. **Modular Subflows:**
   - Repeated setup steps (app launch, login navigation) belong in `flows/subflows/*.yaml` and are called via `runFlow`.
3. **Declarative Assertions Only:**
   - Always assert UI readiness with `assertVisible` / `extendedWaitUntil`. Never add arbitrary sleep workarounds.
4. **Mandatory Flow Tags:**
   - Top-level flows under `flows/smoke/` and `flows/regression/` must declare `tags` (`smoke` or `regression`, plus `android`, `ios`).
5. **Static Flow Validation:**
   - Run `npm run validate:flows` and `npm run test:unit` before committing any YAML change.

## AI Workflows Available

- `agents/maestro-flow-writer.md` — Author new cross-platform Maestro YAML flows
- `agents/mobile-triage.md` — Diagnose Android & iOS Maestro JUnit failures
- `skills/convert-appium-to-maestro.md` — Migrate Appium Screen Objects/tests to declarative Maestro flows
- `skills/create-subflow.md` — Extract reusable Maestro subflows
- `commands/run-android.md`, `commands/run-ios.md`, `commands/validate-flows.md`
