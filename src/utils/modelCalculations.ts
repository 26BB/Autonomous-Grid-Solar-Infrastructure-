import type { InfrastructureProfile } from '../types';

/**
 * Computes required AeroDock base stations from infrastructure size.
 * Solar portfolios require ~1 dock per 25 MW; line grids require ~1 dock per 950 miles.
 */
export function getRequiredDocks(
  profile: InfrastructureProfile,
  milesOrCapacity: number
): number {
  const dockDivisor = profile === 'solar' ? 25 : 950;
  return Math.max(1, Math.round(milesOrCapacity / dockDivisor));
}

/**
 * Computes clamped payback period in months, or 'N/A' when recurring SaaS
 * meets or exceeds current annual inspection spend.
 */
export function calculatePaybackMonths(
  effectiveCapex: number,
  annualSpend: number,
  recurringSaaSAnnual: number
): string {
  const annualOpSaving = annualSpend - recurringSaaSAnnual;
  if (annualOpSaving <= 0) {
    return 'N/A';
  }
  const calculatedMonths = (effectiveCapex / annualOpSaving) * 12;
  return Math.min(24, Math.max(2.4, calculatedMonths)).toFixed(1);
}

/**
 * Formats a payback months string for UI display without appending 'Months' to 'N/A'.
 */
export function formatPaybackLabel(paybackMonths: string): string {
  return paybackMonths === 'N/A' ? 'N/A' : `${paybackMonths} Months`;
}
