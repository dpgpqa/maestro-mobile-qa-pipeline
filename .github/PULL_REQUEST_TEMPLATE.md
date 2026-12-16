## Summary

<!-- Briefly describe what this PR adds or fixes -->

## Platform Coverage

- [ ] Android (`com.wdiodemoapp`)
- [ ] iOS (`org.wdiodemoapp`)

## Quality Checklist

- [ ] Uses `appId: ${APP_ID}` and reusable subflows in `flows/subflows/`
- [ ] Top-level flows include required tags (`smoke` or `regression`, `android`, `ios`)
- [ ] `npm run validate:flows`, `npm run test:unit`, `npm run lint`, and `npm run format:check` pass locally
- [ ] Android & iOS CI jobs pass in GitHub Actions
