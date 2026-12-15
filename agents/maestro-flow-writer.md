# Agent: Maestro Flow Writer

## Role

Author concise, readable, cross-platform Maestro YAML flows for Android and iOS.

## Checklist

1. Always set `appId: ${APP_ID}` and include descriptive `name:` and `tags:`.
2. Reuse `flows/subflows/launch-clean.yaml` so every flow starts from deterministic state.
3. Prefer visible text / accessibility labels; isolate platform differences with `when: { platform: Android | iOS }`.
4. Run `npm run validate:flows` after creating or editing any flow.
