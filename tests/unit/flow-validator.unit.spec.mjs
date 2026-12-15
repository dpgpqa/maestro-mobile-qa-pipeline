import { describe, it, expect } from 'vitest';
import { validateAllFlows } from '../../scripts/validate-flows.mjs';

describe('@unit Maestro Flow Linter & Schema Validator', () => {
  it('validates all flows and subflows with zero schema or reference errors', () => {
    const result = validateAllFlows();
    expect(result.fileCount).toBeGreaterThanOrEqual(6);
    expect(result.errors).toEqual([]);
  });
});
