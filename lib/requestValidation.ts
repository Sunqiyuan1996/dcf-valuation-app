import { DcfAssumptions, Financials } from './types';

const financialFields = new Set<keyof Financials>([
  'revenue', 'ebit', 'investedCapital', 'netIncome', 'bookEquity', 'sharePrice',
  'marketCap', 'sharesOutstanding', 'cashAndEquivalents', 'totalDebt',
]);

const assumptionFields = new Set<keyof DcfAssumptions>([
  'riskFreeRate', 'equityRiskPremium', 'countryRiskPremium', 'beta', 'preTaxCostOfDebt',
  'taxRate', 'explicitYears', 'fadeYears', 'stage1RevenueGrowth', 'terminalGrowth',
  'stage1IncrementalRoic', 'terminalIncrementalRoic', 'ebitMarginTarget', 'midYearConvention',
]);

function validatePatch<T extends object>(value: unknown, allowed: Set<keyof T>, label: string): string | null {
  if (value === undefined) return null;
  if (!value || typeof value !== 'object' || Array.isArray(value)) return `${label} must be an object.`;

  for (const [key, item] of Object.entries(value)) {
    if (!allowed.has(key as keyof T)) return `${label} contains unsupported field "${key}".`;
    if (item === null && !(label === 'assumptionOverrides' && key === 'ebitMarginTarget')) {
      return `${label}.${key} cannot be null.`;
    }
    if (typeof item !== 'number' && typeof item !== 'boolean' && item !== null) {
      return `${label}.${key} must be a number, boolean, or null.`;
    }
    if (typeof item === 'number' && !Number.isFinite(item)) return `${label}.${key} must be finite.`;
    if (label === 'financialOverrides' && typeof item !== 'number') return `${label}.${key} must be a number.`;
    if (label === 'assumptionOverrides' && key === 'midYearConvention' && typeof item !== 'boolean') return `${label}.${key} must be boolean.`;
    if (label === 'assumptionOverrides' && key !== 'midYearConvention' && item !== null && typeof item !== 'number') return `${label}.${key} must be a number.`;
  }
  return null;
}

export function validateValuationRequest(body: unknown): string | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'Request body must be an object.';
  const input = body as Record<string, unknown>;
  if (typeof input.ticker !== 'string' || input.ticker.trim().length === 0) return 'A ticker symbol is required.';

  const financialError = validatePatch<Financials>(input.financialOverrides, financialFields, 'financialOverrides');
  if (financialError) return financialError;
  const assumptionError = validatePatch<DcfAssumptions>(input.assumptionOverrides, assumptionFields, 'assumptionOverrides');
  if (assumptionError) return assumptionError;

  const assumptions = input.assumptionOverrides as Partial<DcfAssumptions> | undefined;
  if (assumptions) {
    if (assumptions.explicitYears !== undefined && (!Number.isInteger(assumptions.explicitYears) || assumptions.explicitYears < 1 || assumptions.explicitYears > 20)) {
      return 'assumptionOverrides.explicitYears must be an integer from 1 to 20.';
    }
    if (assumptions.fadeYears !== undefined && (!Number.isInteger(assumptions.fadeYears) || assumptions.fadeYears < 0 || assumptions.fadeYears > 20)) {
      return 'assumptionOverrides.fadeYears must be an integer from 0 to 20.';
    }
    if (assumptions.terminalGrowth !== undefined && (assumptions.terminalGrowth < -0.1 || assumptions.terminalGrowth > 0.2)) {
      return 'assumptionOverrides.terminalGrowth must be between -10% and 20%.';
    }
    if (assumptions.taxRate !== undefined && (assumptions.taxRate < 0 || assumptions.taxRate > 1)) {
      return 'assumptionOverrides.taxRate must be between 0% and 100%.';
    }
  }
  return null;
}

export function validateExportPayload(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return 'Export payload must be an object.';
  const value = payload as Record<string, unknown>;
  if (!value.financials || !value.result || !value.assumptions) return 'Run a valuation before exporting.';
  return null;
}
