# Maestro Mobile QA Pipeline (Android & iOS)

[![CI](https://github.com/dpgpqa/maestro-mobile-qa-pipeline/actions/workflows/ci.yml/badge.svg)](https://github.com/dpgpqa/maestro-mobile-qa-pipeline/actions/workflows/ci.yml)
[![Security](https://github.com/dpgpqa/maestro-mobile-qa-pipeline/actions/workflows/security.yml/badge.svg)](https://github.com/dpgpqa/maestro-mobile-qa-pipeline/actions/workflows/security.yml)
[![Maestro](https://img.shields.io/badge/Maestro-YAML%20Flows-10B981)](https://maestro.mobile.dev/)
[![Android & iOS](https://img.shields.io/badge/Platforms-Android%20%7C%20iOS-3B82F6)](https://maestro.mobile.dev/)
[![Live Dashboard](https://img.shields.io/badge/Live_Dashboard-GitHub_Pages-3B82F6?logo=github)](https://dpgpqa.github.io/maestro-mobile-qa-pipeline/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Declarative **Mobile QA Automation Pipeline** built with **Maestro**, running reusable YAML flows across **Android Emulator (API 34)** and **iOS Simulator (Xcode 16)** in GitHub Actions, complete with static YAML flow linting, JUnit observability reporting, and **AI-assisted QA workflows** (`CLAUDE.md`, agents, skills, commands, and Mobile MCP).

---

## Highlights

- **Write Once, Run on Both Platforms:** Parameterized `appId: ${APP_ID}` flows + modular `subflows/` running on Android (`com.wdiodemoapp`) and iOS (`org.wdiodemoapp`) with conditional `when: { platform: Android | iOS }` blocks only where native accessibility differs.
- **Static YAML Flow Validator:** Custom `scripts/validate-flows.mjs` + Vitest unit suite validates every YAML header, tag policy, and `runFlow` reference before any emulator boots.
- **AI-Assisted QA Engineering:** Built-in `CLAUDE.md`, `agents/`, `skills/` (including Appium → Maestro migration), `commands/`, and `.mcp.json` for Mobile MCP hierarchy inspection.
- **Live Quality Observability Hub:** Automated GitHub Pages dashboard parsing real Maestro JUnit XML reports from Android and iOS CI runs.

---

## Quick Start

```bash
# 1. Install validation & dashboard tooling
npm ci

# 2. Validate all Maestro YAML flows & run unit tests (no emulator required)
npm run validate:flows
npm run test:unit
npm run lint

# 3. Run Maestro flows on a booted Android Emulator or iOS Simulator
npm run test:android:smoke
npm run test:ios:smoke
```

---

## Project Layout

```text
maestro-mobile-qa-pipeline/
├── .github/workflows/
│   ├── ci.yml                     # Flow Lint -> Android Maestro + iOS Maestro -> GitHub Pages Hub
│   └── security.yml               # Weekly & push dependency audit
├── flows/
│   ├── config.yaml                # Execution order & suite discovery
│   ├── subflows/                  # Reusable launch-clean & open-login subflows
│   ├── smoke/                     # Critical launch & authentication flows
│   └── regression/                # Validation errors & native forms (input, switch, alert)
├── scripts/
│   ├── validate-flows.mjs         # Static YAML flow schema & reference linter
│   └── build-dashboard.mjs        # Parses Maestro JUnit XML -> GitHub Pages dashboard
├── tests/unit/                    # Vitest suite for flow validator
├── agents/                        # AI agents (maestro-flow-writer, mobile-triage)
├── skills/                        # AI skills (convert-appium-to-maestro)
├── commands/                      # Runbooks (validate-flows)
├── CLAUDE.md                      # AI engineering rules for Maestro
└── .mcp.json                      # Mobile MCP server configuration
```

---

## Live Reports & CI Matrix

| Suite                  | Platform / Runner                         | Trigger   | Report                                                             |
| :--------------------- | :---------------------------------------- | :-------- | :----------------------------------------------------------------- |
| **Android Maestro**    | `ubuntu-latest` (Android Emulator API 34) | Push / PR | [Live Hub →](https://dpgpqa.github.io/maestro-mobile-qa-pipeline/) |
| **iOS Maestro**        | `macos-15` (iOS Simulator + Xcode 16)     | Push / PR | [Live Hub →](https://dpgpqa.github.io/maestro-mobile-qa-pipeline/) |
| **Flow Linter & Unit** | `ubuntu-latest` (Node 22 + Vitest)        | Push / PR | [Live Hub →](https://dpgpqa.github.io/maestro-mobile-qa-pipeline/) |

---

## License

MIT — see [LICENSE](LICENSE).
