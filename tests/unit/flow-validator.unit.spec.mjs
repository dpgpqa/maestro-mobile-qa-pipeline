import { describe, it, expect } from 'vitest';
import { validateAllFlows } from '../../scripts/validate-flows.mjs';

describe('@unit Maestro Flow Linter & Guardrail Validator', () => {
  it('validates all smoke, regression, e2e flows and subflows with zero violations', () => {
    const result = validateAllFlows();
    expect(result.fileCount).toBeGreaterThanOrEqual(13);
    expect(result.errors).toEqual([]);
  });
});
