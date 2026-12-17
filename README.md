# Maestro Mobile QA Pipeline (Android & iOS)

[![CI](https://github.com/dpgpqa/maestro-mobile-qa-pipeline/actions/workflows/ci.yml/badge.svg)](https://github.com/dpgpqa/maestro-mobile-qa-pipeline/actions/workflows/ci.yml)
[![Security](https://github.com/dpgpqa/maestro-mobile-qa-pipeline/actions/workflows/security.yml/badge.svg)](https://github.com/dpgpqa/maestro-mobile-qa-pipeline/actions/workflows/security.yml)
[![Maestro](https://img.shields.io/badge/Maestro-YAML%20Flows-10B981)](https://maestro.mobile.dev/)
[![Android & iOS](https://img.shields.io/badge/Platforms-Android%20%7C%20iOS-3B82F6)](https://maestro.mobile.dev/)
[![Live Dashboard](https://img.shields.io/badge/Live_Dashboard-GitHub_Pages-3B82F6?logo=github)](https://dpgpqa.github.io/maestro-mobile-qa-pipeline/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Enterprise-grade **Declarative Mobile QA Automation Pipeline** for **Android** and **iOS** powered by **Maestro**. Write clean YAML flows once, validate them statically before any emulator boots, execute across Android Emulator & iOS Simulator in GitHub Actions, record per-flow `.mp4` videos natively, and publish a live Quality Observability Hub.

The template ships **pre-wired against the open-source [WebdriverIO Native Demo App v2.2.0](https://github.com/webdriverio/native-demo-app)** (`com.wdiodemoapp` on Android, `org.wdiodemoapp` on iOS).

> New here? Read [`CLAUDE.md`](CLAUDE.md) for the non-negotiable Maestro rules that AI agents and reviewers enforce on every PR, and [`CONTRIBUTING.md`](CONTRIBUTING.md) for the PR workflow.

---

## Contents

1. [Philosophy](#philosophy)
2. [What You Get](#what-you-get)
3. [Test Plan](#test-plan)
4. [Quick Start](#quick-start)
5. [Project Layout](#project-layout)
6. [Modular Flows & Subflows](#modular-flows--subflows)
7. [Static Flow Linter & Validation](#static-flow-linter--validation)
8. [Tagging Strategy](#tagging-strategy)
9. [CLI Reference](#cli-reference)
10. [Best Practices & Guardrails](#best-practices--guardrails)
11. [Branch Protection & Merge Workflow](#branch-protection--merge-workflow)
12. [Security](#security)
13. [CI / CD & Live Video Reports](#ci--cd--live-video-reports)
14. [Scripts](#scripts)
15. [Pre-commit Hooks](#pre-commit-hooks)
16. [Adapting to Your App](#adapting-to-your-app)
17. [Using with AI (CLAUDE.md, Agents, Skills & MCP)](#using-with-ai-claudemd-agents-skills--mcp)
18. [License](#license)

---

## Philosophy

- **Declarative, readable, resilient.** Maestro flows read like executable product specifications — easy for QA engineers, developers, and product managers to review.
- **Write once, run on Android & iOS.** Every flow uses `appId: ${APP_ID}` and isolates rare OS differences inside `when: { platform: Android | iOS }` blocks or reusable subflows.
- **Shift-left static validation.** Before booting any emulator, `scripts/validate-flows.mjs` + Vitest verify YAML syntax, required `appId`, mandatory tags, and valid `runFlow` subflow paths in under 1 second.
- **Zero-cost native video evidence.** Records per-flow H.264 `.mp4` videos on Android (`adb shell screenrecord`) and iOS (`xcrun simctl io recordVideo`) without requiring paid cloud subscriptions.
- **AI-ready by design.** Built-in `CLAUDE.md`, `agents/`, `skills/` (including Appium → Maestro migration), `commands/`, and `.mcp.json` (Mobile MCP).

---

## What You Get

| Layer                   | Implementation                                                                     | Runs In                                 |
| :---------------------- | :--------------------------------------------------------------------------------- | :-------------------------------------- |
| **Static Flow Linter**  | `scripts/validate-flows.mjs` + Vitest unit suite                                   | Local / `ubuntu-latest` (<1s)           |
| **Android Maestro E2E** | Maestro CLI + Android Emulator (API 34 + KVM) + JUnit XML                          | Local / `ubuntu-latest`                 |
| **iOS Maestro E2E**     | Maestro CLI + iOS Simulator (Xcode 16) + JUnit XML                                 | macOS / `macos-15`                      |
| **Video Evidence**      | Automatic `.mp4` per flow (`screenrecord` on Android, `simctl recordVideo` on iOS) | Android + iOS CI -> GitHub Pages        |
| **Live Dashboard**      | `scripts/build-dashboard.mjs` parses JUnit XML + embeds video gallery              | GitHub Pages                            |
| **Code Quality**        | ESLint, Prettier, Husky, lint-staged, Dependabot, `npm audit`                      | Pre-commit + CI                         |
| **AI QA Workflows**     | `CLAUDE.md`, `agents/`, `skills/`, `commands/`, `.mcp.json`                        | Claude Code / Antigravity / MCP clients |

---

## Test Plan

### Scope & Target Application

- **App Under Test (AUT):** [WebdriverIO Native Demo App v2.2.0](https://github.com/webdriverio/native-demo-app) (`com.wdiodemoapp` on Android API 34 Emulator, `org.wdiodemoapp` on iOS 18 Simulator).
- **Coverage (14 mobile E2E executions + static guardrail suite per CI run):** 7 flows executed on Android + 7 identical parameterized flows on iOS, each producing JUnit XML and an H.264 `.mp4` recording.

### Test Case Matrix

| ID      | Suite / Tag  | Flow                                                   | Platform      | Key Assertions                                                                                         | Flow File                                    |
| :------ | :----------- | :----------------------------------------------------- | :------------ | :----------------------------------------------------------------------------------------------------- | :------------------------------------------- |
| `MF-01` | `smoke`      | Launch app & verify Home screen                        | Android & iOS | `assertVisible` for Home subtitle, `'Login'`, and `'Forms'` tabs                                       | `flows/smoke/01-app-launch.yaml`             |
| `MF-02` | `smoke`      | Authenticate with valid credentials                    | Android & iOS | `assertVisible: 'You are logged in!'` + dismiss `'OK'`                                                 | `flows/smoke/02-login-valid.yaml`            |
| `MF-03` | `regression` | Login form validation errors                           | Android & iOS | `'Please enter a valid email address'` & `'Please enter at least 8 characters'`                        | `flows/regression/03-login-validation.yaml`  |
| `MF-04` | `regression` | Native Forms input, switch & alert                     | Android & iOS | Mirrors `'Maestro QA'`, toggles switch `ON` → `OFF`, verifies `'This button is active'`                | `flows/regression/04-forms-interaction.yaml` |
| `MF-05` | `e2e`        | Dynamic Sign-Up with GraalJS data                      | Android & iOS | `runScript` generates unique credentials; `extendedWaitUntil` for `'You successfully signed up!'`      | `flows/e2e/05-signup-e2e.yaml`               |
| `MF-06` | `e2e`        | Bidirectional carousel swipe gestures                  | Android & iOS | `'FULLY OPEN SOURCE'` → swipe left `'GREAT COMMUNITY'` → swipe right `'FULLY OPEN SOURCE'`             | `flows/e2e/06-swipe-gestures-e2e.yaml`       |
| `MF-07` | `e2e`        | Full cross-tab journey (`Login → Forms → Drag → Home`) | Android & iOS | Verifies login alert, dynamic `${output.formText}`, Active alert, `'Drag and Drop'`, and `'WEBDRIVER'` | `flows/e2e/07-full-app-journey-e2e.yaml`     |

### Entry & Exit Criteria

- **Entry Criteria:** `npm run validate:flows` passes with 0 guardrail violations across all 13 YAML files (7 flows + 6 subflows), `npm run test:unit`, `npm run lint`, and `npm run format:check` all green.
- **Exit Criteria:** 7/7 Android flows + 7/7 iOS flows PASS with JUnit XML and all 14 `.mp4` videos published live on the [Maestro Mobile QA Hub](https://dpgpqa.github.io/maestro-mobile-qa-pipeline/).

### Risk Mitigation

- **State isolation:** Every flow starts via `flows/subflows/launch-clean.yaml` (`clearState: true` + `permissions: all: allow`).
- **iOS 18 Strong Password AutoFill overlay:** CI patches `restrictedBool.allowPasswordAutoFill.value = NO` across all 3 Simulator plists while the simulator is shut down before running Maestro.
- **Android system edge gestures & ANR:** Swipe gestures avoid the left system Back zone (`start: 25%, 68%`), and `scripts/run-android-maestro.sh` suppresses background ANR popups.

---

## Quick Start

```bash
# 1. Install validation, lint, and dashboard tooling (sets up Husky hooks)
npm ci

# 2. Run fast local quality checks (no emulator required)
npm run validate:flows
npm run test:unit
npm run lint
npm run format:check

# 3. Run Maestro flows on a booted Android Emulator or iOS Simulator
npm run test:android:smoke
npm run test:ios:smoke

# 4. View the live CI dashboard & recorded Android/iOS videos
# Open https://dpgpqa.github.io/maestro-mobile-qa-pipeline/
```

---

## Project Layout

```text
maestro-mobile-qa-pipeline/
├── .github/
│   ├── workflows/
│   │   ├── ci.yml                      # Flow Lint -> Android Maestro + iOS Maestro -> GitHub Pages Hub
│   │   └── security.yml                # Push & weekly npm audit
│   ├── dependabot.yml                  # Weekly npm & GitHub Actions updates
│   └── PULL_REQUEST_TEMPLATE.md        # Mobile PR checklist
├── .husky/
│   └── pre-commit                      # Runs lint-staged (ESLint + Prettier) before commit
├── flows/
│   ├── config.yaml                     # Suite discovery & execution order
│   ├── subflows/
│   │   ├── launch-clean.yaml           # Clean launch + permissions + 30s splash wait
│   │   ├── open-login.yaml             # Navigate to Login form
│   │   ├── open-swipe.yaml             # Navigate to Swipe carousel screen
│   │   ├── open-drag.yaml              # Navigate to Drag & Drop screen
│   │   ├── submit-login.yaml           # Cross-platform button-LOGIN disambiguation
│   │   └── submit-signup.yaml          # Cross-platform button-SIGN UP disambiguation
│   ├── smoke/
│   │   ├── 01-app-launch.yaml          # App launch & Home screen verification
│   │   └── 02-login-valid.yaml         # Valid login & native alert confirmation
│   ├── regression/
│   │   ├── 03-login-validation.yaml    # Email & password validation messages
│   │   └── 04-forms-interaction.yaml   # Text input, native switch & Active button alert
│   └── e2e/
│       ├── 05-signup-e2e.yaml          # Dynamic Sign-Up with GraalJS test data
│       ├── 06-swipe-gestures-e2e.yaml  # Bidirectional horizontal carousel swipes
│       └── 07-full-app-journey-e2e.yaml # Full Login -> Forms -> Drag -> Home journey
├── scripts/
│   ├── generate-test-data.js           # GraalJS dynamic test data generator for runScript
│   ├── validate-flows.mjs              # Static YAML schema, guardrail, tag & subflow validator
│   ├── run-android-maestro.sh          # Runs each Android flow with per-flow screenrecord + ANR guard
│   └── build-dashboard.mjs             # Parses JUnit XML + copies MP4s -> GitHub Pages Hub
├── tests/unit/
│   └── flow-validator.unit.spec.mjs    # Vitest unit test for static flow validator
├── agents/                             # AI agents (maestro-flow-writer, mobile-triage)
├── skills/                             # AI skills (convert-appium-to-maestro)
├── commands/                           # Runbooks (validate-flows)
├── CLAUDE.md                           # Non-negotiable Maestro & AI guardrails
├── CONTRIBUTING.md                     # Contributor workflow
├── SECURITY.md                         # Secret hygiene & vulnerability policy
└── .mcp.json                           # Mobile MCP server configuration
```

---

## Modular Flows & Subflows

Shared setup and cross-platform controls live in `flows/subflows/` so top-level flows stay concise and DRY.

### Example Subflow — `flows/subflows/launch-clean.yaml`

```yaml
appId: ${APP_ID}
---
- launchApp:
    clearState: true
    permissions:
      all: allow
- extendedWaitUntil:
    visible: 'WEBDRIVER'
    timeout: 30000
```

### Example Cross-Platform Subflow — `flows/subflows/submit-login.yaml`

```yaml
appId: ${APP_ID}
---
- runFlow:
    when:
      platform: Android
    commands:
      - tapOn: 'button-LOGIN'
- runFlow:
    when:
      platform: iOS
    commands:
      - tapOn:
          id: 'button-LOGIN'
```

---

## Static Flow Linter & Validation

`scripts/validate-flows.mjs` validates every YAML flow in `flows/` before any device starts:

- Verifies two-document Maestro format (`header --- commands`).
- Ensures `appId` is declared in every header.
- Requires `tags` on all top-level flows (`smoke/`, `regression/`).
- Verifies that every `runFlow` path resolves to an existing subflow file.

---

## Tagging Strategy

| Tag               | Purpose                                    | Example                       |
| :---------------- | :----------------------------------------- | :---------------------------- |
| `smoke`           | Critical app launch & login paths          | `npm run test:android:smoke`  |
| `regression`      | Form validation, switches & native alerts  | `npm run test:ios:regression` |
| `e2e`             | Sign-Up, Swipe gestures & full app journey | `npm run test:android:e2e`    |
| `android` / `ios` | Platform targeting & CI filtering          | `--include-tags android`      |

---

## CLI Reference

```bash
# Static checks & unit tests (no emulator required)
npm run validate:flows
npm run test:unit
npm run lint
npm run format:check

# Android
npm run test:android:smoke
npm run test:android:regression
npm run test:android

# iOS
npm run test:ios:smoke
npm run test:ios:regression
npm run test:ios

# Rebuild executive HTML dashboard locally
npm run dashboard:build
```

---

## Best Practices & Guardrails

- **Always parameterize `appId: ${APP_ID}`** — never hardcode Android package names or iOS bundle IDs inside flows.
- **Start every flow from deterministic state** via `flows/subflows/launch-clean.yaml`.
- **Use declarative waits** (`assertVisible`, `extendedWaitUntil`) — never fixed sleeps.
- **Avoid ambiguous text taps** when multiple elements share a label (e.g., `"Login"` tab vs `"LOGIN"` submit button) — use accessibility IDs via a subflow.
- **Definition of Done (every PR):** `validate:flows`, `test:unit`, `lint`, `format:check`, Android Maestro E2E, and iOS Maestro E2E must all pass.

---

## Branch Protection & Merge Workflow

1. Create a feature branch from `main` (`feat/...`, `fix/...`).
2. Local pre-commit hooks (`husky` + `lint-staged`) automatically lint and format staged files.
3. Open a PR using `.github/PULL_REQUEST_TEMPLATE.md`.
4. Require green CI checks (`Validate Maestro Flows & Lint`, `Android E2E`, `iOS E2E`) before merging into `main`.

---

## Security

- Never hardcode production secrets or real user passwords inside YAML flows — inject them at runtime via `-e VAR=value` and GitHub Actions Secrets.
- `.github/workflows/security.yml` runs `npm audit --omit=dev --audit-level=high` on every push and weekly.
- `.github/dependabot.yml` keeps dependencies and GitHub Actions updated automatically.
- See [`SECURITY.md`](SECURITY.md) for reporting guidelines.

---

## CI / CD & Live Video Reports

Every push to `main` executes:

1. **`Validate Maestro Flows & Lint`** (`ubuntu-latest`)
2. **`Android E2E (Maestro + Emulator)`** (`ubuntu-latest` + KVM + Android Emulator API 34) — records `.mp4` per flow via `scripts/run-android-maestro.sh`
3. **`iOS E2E (Maestro + Simulator)`** (`macos-15` + Xcode 16 + iOS Simulator) — records H.264 `.mp4` per flow via `xcrun simctl io recordVideo`
4. **`Deploy Maestro Mobile QA Hub to GitHub Pages`** — parses JUnit XML + embeds all 14 Android & iOS `.mp4` videos live:

| Report                                                  | Live URL                                                                                                     |
| :------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------- |
| **Maestro Mobile QA Hub (KPIs + Android & iOS Videos)** | [https://dpgpqa.github.io/maestro-mobile-qa-pipeline/](https://dpgpqa.github.io/maestro-mobile-qa-pipeline/) |
| **Latest GitHub Actions Runs**                          | [Actions Workflow](https://github.com/dpgpqa/maestro-mobile-qa-pipeline/actions/workflows/ci.yml)            |

---

## Scripts

| Script                    | Description                                           |
| :------------------------ | :---------------------------------------------------- |
| `npm run validate:flows`  | Validate all Maestro YAML flows & subflow references  |
| `npm run test:unit`       | Run Vitest unit suite for the flow validator          |
| `npm run test:android`    | Run all Maestro flows on Android (`com.wdiodemoapp`)  |
| `npm run test:ios`        | Run all Maestro flows on iOS (`org.wdiodemoapp`)      |
| `npm run lint`            | Run ESLint across JS/MJS scripts                      |
| `npm run format:check`    | Verify Prettier formatting across YAML, JS & Markdown |
| `npm run dashboard:build` | Build HTML observability hub + video gallery          |

---

## Pre-commit Hooks

Configured with **Husky** (`.husky/pre-commit`) + **lint-staged**:

- `*.{mjs,js}` → `eslint --fix` + `prettier --write`
- `*.{json,yml,yaml,md}` → `prettier --write`

---

## Adapting to Your App

1. Replace the APK/APP download URLs in `.github/workflows/ci.yml`.
2. Pass your Android `applicationId` and iOS `bundleId` via `-e APP_ID=...` in `package.json`, `scripts/run-android-maestro.sh`, and `.github/workflows/ci.yml`.
3. Update `flows/subflows/launch-clean.yaml` to assert your app's home screen element.
4. Add your app's smoke and regression flows under `flows/smoke/` and `flows/regression/`, then run `npm run validate:flows`.

---

## Using with AI (CLAUDE.md, Agents, Skills & MCP)

This repository is structured for **AI-assisted QA engineering**:

- **[`CLAUDE.md`](CLAUDE.md):** System-level rules enforced by AI assistants (`${APP_ID}` parameterization, subflow reuse, declarative assertions, mandatory tags).
- **`agents/`:** Role prompts for [`maestro-flow-writer.md`](agents/maestro-flow-writer.md) and [`mobile-triage.md`](agents/mobile-triage.md).
- **`skills/`:** Step-by-step migration guide in [`convert-appium-to-maestro.md`](skills/convert-appium-to-maestro.md).
- **`commands/`:** Runbook in [`validate-flows.md`](commands/validate-flows.md).
- **[`.mcp.json`](.mcp.json):** Pre-configured `@mobilenext/mobile-mcp` server to inspect live Android/iOS hierarchies while authoring flows.

---

## License

MIT — see [`LICENSE`](LICENSE).
