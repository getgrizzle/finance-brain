import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import {
  calculateProjectCost,
  calculateAgencyPnL,
  getExchangeRate,
} from '@/lib/calculations';
import type { Person, TimeEntry, FreelancerCost, ExchangeRate, FixedCost } from '@/types/database';

export async function GET(request: NextRequest) {
  const month = request.nextUrl.searchParams.get('month');
  if (!month) {
    return NextResponse.json({ error: 'month parameter required (YYYY_MM)' }, { status: 400 });
  }

  try {
    // Fetch all needed data in parallel
    const [
      { data: people },
      { data: clients },
      { data: projects },
      { data: revenue },
      { data: timeEntries },
      { data: freelancerCosts },
      { data: fixedCosts },
      { data: exchangeRates },
    ] = await Promise.all([
      supabase.from('people').select('*').eq('active', true),
      supabase.from('clients').select('*').eq('active', true),
      supabase.from('projects').select('*'),
      supabase.from('monthly_revenue').select('*').eq('month', month),
      supabase.from('time_entries').select('*').eq('budget_month', month),
      supabase.from('freelancer_costs').select('*').eq('budget_month', month),
      supabase.from('fixed_costs').select('*').eq('active', true),
      supabase.from('exchange_rates').select('*'),
    ]);

    const peopleList = (people || []) as Person[];
    const timeEntriesList = (timeEntries || []) as TimeEntry[];
    const freelancerCostsList = (freelancerCosts || []) as FreelancerCost[];
    const fixedCostsList = (fixedCosts || []) as FixedCost[];
    const exchangeRatesList = (exchangeRates || []) as ExchangeRate[];

    const usdToGbp = getExchangeRate(exchangeRatesList, month, 'USD');

    // Calculate total revenue
    const totalRevenue = (revenue || []).reduce((sum, r) => sum + Number(r.amount_gbp), 0);

    // Calculate project costs per client
    const clientBreakdowns = (clients || []).map(client => {
      const clientProjects = (projects || []).filter(p => p.client_id === client.id);
      const clientRevenue = (revenue || []).find(r => r.client_id === client.id);

      const projectBreakdowns = clientProjects.map(project => {
        const projectTimeEntries = timeEntriesList.filter(te => te.project_id === project.id);
        const projectFreelancerCosts = freelancerCostsList.filter(fc => fc.project_id === project.id);
        const costBreakdown = calculateProjectCost(
          projectTimeEntries,
          projectFreelancerCosts,
          peopleList,
          usdToGbp
        );

        return {
          project,
          costBreakdown,
        };
      });

      const totalProjectCosts = projectBreakdowns.reduce(
        (sum, pb) => sum + pb.costBreakdown.totalCost,
        0
      );

      return {
        client,
        revenue: Number(clientRevenue?.amount_gbp || 0),
        totalCosts: totalProjectCosts,
        profit: Number(clientRevenue?.amount_gbp || 0) - totalProjectCosts,
        margin: clientRevenue?.amount_gbp
          ? ((Number(clientRevenue.amount_gbp) - totalProjectCosts) / Number(clientRevenue.amount_gbp)) * 100
          : 0,
        projects: projectBreakdowns,
      };
    });

    // Calculate total project costs
    const totalProjectCosts = clientBreakdowns.reduce(
      (sum, cb) => sum + cb.totalCosts,
      0
    );

    // Calculate billable hours (all time entries for the month)
    const billableHours = timeEntriesList.reduce(
      (sum, te) => sum + Number(te.hours),
      0
    );

    // Total tracked hours by in-house people (matched by email)
    const inHousePeople = peopleList.filter(
      p => p.type === 'in_house_uk' || p.type === 'in_house_remote'
    );
    const inHouseEmails = new Set(
      inHousePeople.map(p => p.email?.toLowerCase()).filter(Boolean)
    );
    const inHouseTrackedHours = timeEntriesList
      .filter(te => te.clickup_user_email && inHouseEmails.has(te.clickup_user_email.toLowerCase()))
      .reduce((sum, te) => sum + Number(te.hours), 0);

    // Agency P&L
    const agencyPnL = calculateAgencyPnL(
      totalRevenue,
      totalProjectCosts,
      peopleList,
      fixedCostsList,
      billableHours,
      inHouseTrackedHours
    );

    return NextResponse.json({
      month,
      agencyPnL,
      clientBreakdowns,
      summary: {
        totalClients: clientBreakdowns.filter(cb => cb.revenue > 0).length,
        totalProjects: clientBreakdowns.reduce((sum, cb) => sum + cb.projects.length, 0),
        totalTimeEntries: timeEntriesList.length,
        totalBillableHours: billableHours,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
