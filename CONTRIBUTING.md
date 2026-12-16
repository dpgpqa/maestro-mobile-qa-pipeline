# Contributing to Maestro Mobile QA Pipeline

1. Branch from `main` using a descriptive name (`feat/...`, `fix/...`, `docs/...`).
2. Follow the non-negotiable rules in [`CLAUDE.md`](CLAUDE.md):
   - Parameterize every flow with `appId: ${APP_ID}`.
   - Extract repeated setup steps into `flows/subflows/`.
   - Declare required tags (`smoke` or `regression`, `android`, `ios`) on top-level flows.
   - Use `assertVisible` / `extendedWaitUntil` — never arbitrary sleeps.
3. Run local validation before opening a PR:
   ```bash
   npm run validate:flows
   npm run test:unit
   npm run lint
   npm run format:check
   ```
4. Open a Pull Request targeting `main` and confirm Android & iOS Maestro CI jobs pass.
