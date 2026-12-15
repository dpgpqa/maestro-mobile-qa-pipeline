import js from '@eslint/js';
import prettierConfig from 'eslint-config-prettier';

export default [
  { ignores: ['node_modules/', 'reports/', 'apps/', 'merged-reports/', 'artifacts/'] },
  js.configs.recommended,
  prettierConfig,
];
