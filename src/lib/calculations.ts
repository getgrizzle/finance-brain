import type { Person, TimeEntry, FreelancerCost, ExchangeRate, FixedCost } from '@/types/database';

// ============================================
// Person Cost Calculations
// ============================================

export function calculateMonthlyCost(person: Person): number {
  switch (person.type) {
    case 'in_house_uk': {
      const salary = person.annual_salary_gbp || 0;
      const monthlySalary = salary / 12;
      const niContribution = monthlySalary * ((person.employer_ni_pct || 13.8) / 100);
      const pensionContribution = monthlySalary * ((person.pension_pct || 3) / 100);
      const otherBenefits = person.other_monthly_benefits_gbp || 0;
      return monthlySalary + niContribution + pensionContribution + otherBenefits;
    }
    case 'in_house_remote': {
      const annualSalary = person.annual_salary || 0;
      const exchangeRate = person.exchange_rate_to_gbp || 1;
      const monthlySalaryGbp = (annualSalary / 12) * exchangeRate;
      const remoteFeeGbp = (person.remote_monthly_fee_usd || 299) * 0.79; // default USD→GBP
      const benefits = person.monthly_benefits_gbp || 0;
      return monthlySalaryGbp + remoteFeeGbp + benefits;
    }
    case 'freelancer_hourly':
    case 'freelancer_fixed':
      return 0; // Freelancers don't have monthly costs, they're per-project
  }
}

export function calculateHourlyRate(person: Person): number {
  const MONTHLY_HOURS = 160;
  switch (person.type) {
    case 'in_house_uk':
    case 'in_house_remote':
      return calculateMonthlyCost(person) / MONTHLY_HOURS;
    case 'freelancer_hourly':
      return person.hourly_rate || 0;
    case 'freelancer_fixed':
      return 0; // Fixed scope - cost comes from ClickUp field
  }
}

// ============================================
// Project Cost Calculations
// ============================================

export interface ProjectCostBreakdown {
  totalCost: number;
  timeEntryCosts: number;
  fixedScopeCosts: number;
  entries: Array<{
    personName: string;
    personType: string;
    hours: number;
    rate: number;
    cost: number;
  }>;
  fixedScopeItems: Array<{
    subtaskName: string;
    costUsd: number;
    costGbp: number;
  }>;
}

export function calculateProjectCost(
  timeEntries: TimeEntry[],
  freelancerCosts: FreelancerCost[],
  people: Person[],
  usdToGbpRate: number
): ProjectCostBreakdown {
  const breakdown: ProjectCostBreakdown = {
    totalCost: 0,
    timeEntryCosts: 0,
    fixedScopeCosts: 0,
    entries: [],
    fixedScopeItems: [],
  };

  // Calculate time-based costs
  const personMap = new Map(people.map(p => [p.id, p]));

  for (const entry of timeEntries) {
    if (!entry.person_id) continue;
    const person = personMap.get(entry.person_id);
    if (!person) continue;

    // Skip if this is a fixed-scope task type - cost comes from freelancer_costs
    if (entry.task_type === 'Fixed Scope') continue;

    const rate = calculateHourlyRate(person);
    let cost = entry.hours * rate;

    // Convert freelancer hourly rates if in USD
    if (person.type === 'freelancer_hourly' && person.hourly_rate_currency === 'USD') {
      cost = entry.hours * (person.hourly_rate || 0) * usdToGbpRate;
    }

    breakdown.entries.push({
      personName: person.name,
      personType: person.type,
      hours: entry.hours,
      rate,
      cost,
    });
    breakdown.timeEntryCosts += cost;
  }

  // Calculate fixed-scope costs
  for (const fc of freelancerCosts) {
    const costGbp = fc.cost_usd * usdToGbpRate;
    breakdown.fixedScopeItems.push({
      subtaskName: fc.subtask_name || 'Unknown',
      costUsd: fc.cost_usd,
      costGbp,
    });
    breakdown.fixedScopeCosts += costGbp;
  }

  breakdown.totalCost = breakdown.timeEntryCosts + breakdown.fixedScopeCosts;
  return breakdown;
}

// ============================================
// Agency P&L Calculation
// ============================================

export interface AgencyPnL {
  totalRevenue: number;
  totalProjectCosts: number;
  totalPeopleCosts: number;
  totalFixedCosts: number;
  grossProfit: number;
  grossMargin: number;
  netProfit: number;
  netMargin: number;
  utilizationRate: number;
  billableHours: number;
  availableHours: number;
  benchHours: number;
}

export function calculateAgencyPnL(
  totalRevenue: number,
  totalProjectCosts: number,
  activePeople: Person[],
  activeFixedCosts: FixedCost[],
  billableHours: number,
  totalTrackedHours: number
): AgencyPnL {
  const totalPeopleCosts = activePeople.reduce(
    (sum, p) => sum + calculateMonthlyCost(p),
    0
  );

  const totalFixedCosts = activeFixedCosts.reduce(
    (sum, fc) => sum + fc.amount_gbp,
    0
  );

  const inHouseCount = activePeople.filter(
    p => p.type === 'in_house_uk' || p.type === 'in_house_remote'
  ).length;
  const availableHours = inHouseCount * 160;

  const grossProfit = totalRevenue - totalProjectCosts;
  const grossMargin = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

  const netProfit = totalRevenue - totalProjectCosts - totalPeopleCosts - totalFixedCosts;
  const netMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

  const utilizationRate = availableHours > 0 ? (billableHours / availableHours) * 100 : 0;
  const benchHours = availableHours - totalTrackedHours;

  return {
    totalRevenue,
    totalProjectCosts,
    totalPeopleCosts,
    totalFixedCosts,
    grossProfit,
    grossMargin,
    netProfit,
    netMargin,
    utilizationRate,
    billableHours,
    availableHours,
    benchHours: Math.max(0, benchHours),
  };
}

// ============================================
// Utility
// ============================================

export function getExchangeRate(
  rates: ExchangeRate[],
  month: string,
  currencyFrom: string,
  currencyTo = 'GBP'
): number {
  // First try exact month match
  const monthRate = rates.find(
    r => r.month === month && r.currency_from === currencyFrom && r.currency_to === currencyTo
  );
  if (monthRate) return monthRate.rate;

  // Fall back to default rate
  const defaultRate = rates.find(
    r => r.month === 'default' && r.currency_from === currencyFrom && r.currency_to === currencyTo
  );
  return defaultRate?.rate ?? 0.79; // hardcoded fallback for USD→GBP
}

export function formatCurrency(amount: number, currency = 'GBP'): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}
