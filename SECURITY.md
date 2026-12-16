# Security Policy

## Supported Versions

Only the latest commit on `main` is actively maintained.

## Secret Hygiene

- Never commit `.env.local`, API keys, or production user credentials inside Maestro YAML flows.
- Inject runtime secrets via environment variables (`-e KEY=...`) or GitHub Actions Secrets.
- Automated dependency audits run weekly and on every push via `.github/workflows/security.yml` and `.github/dependabot.yml`.

## Reporting a Vulnerability

Please report security issues privately via GitHub Security Advisories on this repository.
