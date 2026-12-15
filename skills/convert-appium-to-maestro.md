# Skill: Convert Appium Test to Maestro Flow

1. Map `driver.activateApp()` / session start -> `runFlow: ../subflows/launch-clean.yaml`.
2. Map `tapById` / `typeById` -> `tapOn` + `inputText` + `hideKeyboard`.
3. Map `waitForDisplayed` / `waitForText` -> `assertVisible`.
4. Map `dismissAlert` -> `assertVisible: '<alert text>'` followed by `tapOn: 'OK'`.
5. Validate with `npm run validate:flows`.
