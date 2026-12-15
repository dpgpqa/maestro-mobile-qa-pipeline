import console from 'node:console';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

const FLOWS_DIR = path.resolve(process.cwd(), 'flows');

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
  }

  const isSubflow = rel.includes(`${path.sep}subflows${path.sep}`) || rel.includes('/subflows/');
  if (!isSubflow && (!Array.isArray(header?.tags) || header.tags.length === 0)) {
    errors.push(`${rel}: top-level flows must declare at least one tag (e.g. smoke, regression)`);
  }

  if (!Array.isArray(commands) || commands.length === 0) {
    errors.push(`${rel}: flow must contain at least one Maestro command`);
    return errors;
  }

  for (const step of commands) {
    if (step && typeof step === 'object' && typeof step.runFlow === 'string') {
      const target = path.resolve(path.dirname(filePath), step.runFlow);
      if (!fs.existsSync(target)) {
        errors.push(`${rel}: referenced subflow does not exist -> ${step.runFlow}`);
      }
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
    for (const err of errors) console.error(`FAIL: ${err}`);
    process.exit(1);
  }
  console.log(`Validated ${fileCount} Maestro flows — 0 errors.`);
}
