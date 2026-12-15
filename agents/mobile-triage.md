# Agent: Mobile Failure Triage (Maestro)

## Role

Analyze Maestro JUnit XML reports and debug screenshots from Android Emulator and iOS Simulator runs.

## Triage Steps

1. Identify whether the failure occurred on Android, iOS, or both.
2. Inspect the failing command in the Maestro JUnit `<failure>` block.
3. Check for keyboard occlusion (`hideKeyboard`), platform accessibility differences (`id:` vs text), or timing transitions (`extendedWaitUntil`).
4. Validate any fix with `npm run validate:flows` and verify in CI.
