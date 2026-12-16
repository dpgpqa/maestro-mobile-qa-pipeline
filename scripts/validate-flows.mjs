import console from 'node:console';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

const FLOWS_DIR = path.resolve(process.cwd(), 'flows');
const ALLOWED_SUITE_TAGS = new Set(['smoke', 'regression', 'e2e']);
const AMBIGUOUS_TAPS = new Set(['LOGIN', 'SIGN UP']);

function collectYamlFiles(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...collectYamlFiles(full));
    else if (entry.name.endsWith('.yaml') || entry.name.endsWith('.yml')) {
      if (entry.name !== 'config.yaml') files.push(full);
    }
  }
  return files;
}

export function validateFlowFile(filePath) {
  const errors = [];
  const raw = fs.readFileSync(filePath, 'utf8');
  const docs = yaml.loadAll(raw);
  const rel = path.relative(process.cwd(), filePath);

  if (docs.length < 2) {
    errors.push(`${rel}: expected Maestro header + commands separated by '---'`);
    return errors;
  }

  const [header, commands] = docs;
  if (!header || typeof header !== 'object' || !header.appId) {
    errors.push(`${rel}: missing required 'appId' in flow header`);
  } else if (header.appId !== '${APP_ID}') {
    errors.push(`${rel}: appId must be parameterized as '\${APP_ID}' (found '${header.appId}')`);
  }

  const isSubflow = rel.includes(`${path.sep}subflows${path.sep}`) || rel.includes('/subflows/');
  if (!isSubflow) {
    if (!header?.name || typeof header.name !== 'string') {
      errors.push(`${rel}: top-level flows must declare a descriptive 'name'`);
    }
    if (!Array.isArray(header?.tags) || header.tags.length === 0) {
      errors.push(`${rel}: top-level flows must declare tags (smoke, regression, or e2e)`);
    } else {
      const hasSuiteTag = header.tags.some((t) => ALLOWED_SUITE_TAGS.has(t));
      if (!hasSuiteTag) {
        errors.push(`${rel}: top-level flows must include a suite tag (smoke, regression, or e2e)`);
      }
      if (!header.tags.includes('android') || !header.tags.includes('ios')) {
        errors.push(`${rel}: cross-platform flows must declare both 'android' and 'ios' tags`);
      }
    }
  }

  if (!Array.isArray(commands) || commands.length === 0) {
    errors.push(`${rel}: flow must contain at least one Maestro command`);
    return errors;
  }

  for (const step of commands) {
    if (!step || typeof step !== 'object') continue;
    if (typeof step.runFlow === 'string') {
      const target = path.resolve(path.dirname(filePath), step.runFlow);
      if (!fs.existsSync(target)) {
        errors.push(`${rel}: referenced subflow does not exist -> ${step.runFlow}`);
      }
    }
    if (typeof step.runScript === 'string') {
      const target = path.resolve(path.dirname(filePath), step.runScript);
      if (!fs.existsSync(target)) {
        errors.push(`${rel}: referenced JS script does not exist -> ${step.runScript}`);
      }
    }
    if (typeof step.tapOn === 'string' && AMBIGUOUS_TAPS.has(step.tapOn)) {
      errors.push(
        `${rel}: ambiguous bare tapOn '${step.tapOn}' — use submit-login.yaml or submit-signup.yaml subflow`
      );
    }
  }

  return errors;
}

export function validateAllFlows(dir = FLOWS_DIR) {
  const files = collectYamlFiles(dir);
  const allErrors = [];
  for (const file of files) {
    allErrors.push(...validateFlowFile(file));
  }
  return { fileCount: files.length, errors: allErrors };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { fileCount, errors } = validateAllFlows();
  if (errors.length > 0) {
    for (const err of errors) console.error(`GUARDRAIL FAIL: ${err}`);
    process.exit(1);
  }
  console.log(`Validated ${fileCount} Maestro flows & guardrails — 0 violations.`);
}
