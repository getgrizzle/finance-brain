'use client';

import { useState, useEffect } from 'react';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { MonthPicker, getCurrentMonth } from '@/components/ui/MonthPicker';
import { TrendingUp, TrendingDown, DollarSign, Clock, Building2 } from 'lucide-react';

interface AgencyPnL {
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

interface ClientBreakdown {
  client: { id: string; name: string };
  revenue: number;
  totalCosts: number;
  profit: number;
  margin: number;
}

interface DashboardData {
  month: string;
  agencyPnL: AgencyPnL;
  clientBreakdowns: ClientBreakdown[];
  summary: {
    totalClients: number;
    totalProjects: number;
    totalTimeEntries: number;
    totalBillableHours: number;
  };
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

function MetricCard({
  label,
  value,
  subValue,
  icon: Icon,
  trend,
}: {
  label: string;
  value: string;
  subValue?: string;
  icon: React.ElementType;
  trend?: 'up' | 'down' | 'neutral';
}) {
  return (
    <Card>
      <CardBody>
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-gray-500">{label}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
            {subValue && (
              <p
                className={`text-sm mt-1 ${
                  trend === 'up'
                    ? 'text-green-600'
                    : trend === 'down'
                    ? 'text-red-600'
                    : 'text-gray-500'
                }`}
              >
                {subValue}
              </p>
            )}
          </div>
          <div
            className={`p-3 rounded-lg ${
              trend === 'up'
                ? 'bg-green-50'
                : trend === 'down'
                ? 'bg-red-50'
                : 'bg-blue-50'
            }`}
          >
            <Icon
              size={24}
              className={
                trend === 'up'
                  ? 'text-green-600'
                  : trend === 'down'
                  ? 'text-red-600'
                  : 'text-blue-600'
              }
            />
          </div>
        </div>
      </CardBody>
    </Card>
  );
}

export default function DashboardPage() {
  const [month, setMonth] = useState(getCurrentMonth());
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboard() {
      setLoading(true);
      try {
        const res = await fetch(`/api/dashboard?month=${month}`);
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch {
        // Handle error silently for dashboard
      }
      setLoading(false);
    }
    fetchDashboard();
  }, [month]);

  const pnl = data?.agencyPnL;

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Agency Dashboard</h1>
          <p className="text-gray-500 mt-1">Monthly P&L overview</p>
        </div>
        <MonthPicker value={month} onChange={setMonth} />
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : (
        <>
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <MetricCard
              label="Total Revenue"
              value={formatCurrency(pnl?.totalRevenue || 0)}
              icon={DollarSign}
              trend="neutral"
            />
            <MetricCard
              label="Net Profit"
              value={formatCurrency(pnl?.netProfit || 0)}
              subValue={`${(pnl?.netMargin || 0).toFixed(1)}% margin`}
              icon={pnl && pnl.netProfit >= 0 ? TrendingUp : TrendingDown}
              trend={pnl && pnl.netProfit >= 0 ? 'up' : 'down'}
            />
            <MetricCard
              label="Utilization Rate"
              value={`${(pnl?.utilizationRate || 0).toFixed(1)}%`}
              subValue={`${(pnl?.billableHours || 0).toFixed(0)}h / ${pnl?.availableHours || 0}h`}
              icon={Clock}
              trend={pnl && pnl.utilizationRate >= 70 ? 'up' : 'down'}
            />
            <MetricCard
              label="Active Clients"
              value={String(data?.summary.totalClients || 0)}
              subValue={`${data?.summary.totalProjects || 0} projects`}
              icon={Building2}
              trend="neutral"
            />
          </div>

          {/* P&L Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <Card>
              <CardHeader>
                <h2 className="text-lg font-semibold">Profit & Loss</h2>
              </CardHeader>
              <CardBody>
                <div className="space-y-4">
                  <div className="flex justify-between items-center py-2 border-b border-gray-50">
                    <span className="text-gray-600">Total Revenue</span>
                    <span className="font-semibold text-green-600">
                      {formatCurrency(pnl?.totalRevenue || 0)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-50">
                    <span className="text-gray-600">Project Delivery Costs</span>
                    <span className="font-semibold text-red-600">
                      -{formatCurrency(pnl?.totalProjectCosts || 0)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-100 bg-gray-50 px-3 rounded">
                    <span className="font-medium text-gray-700">Gross Profit</span>
                    <span className="font-bold">
                      {formatCurrency(pnl?.grossProfit || 0)}{' '}
                      <span className="text-sm font-normal text-gray-500">
                        ({(pnl?.grossMargin || 0).toFixed(1)}%)
                      </span>
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-50">
                    <span className="text-gray-600">People Costs (Salaries)</span>
                    <span className="font-semibold text-red-600">
                      -{formatCurrency(pnl?.totalPeopleCosts || 0)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-50">
                    <span className="text-gray-600">Fixed Costs</span>
                    <span className="font-semibold text-red-600">
                      -{formatCurrency(pnl?.totalFixedCosts || 0)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-3 bg-blue-50 px-3 rounded-lg">
                    <span className="font-bold text-gray-900">Net Profit</span>
                    <span
                      className={`text-xl font-bold ${
                        (pnl?.netProfit || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}
                    >
                      {formatCurrency(pnl?.netProfit || 0)}{' '}
                      <span className="text-sm font-normal">
                        ({(pnl?.netMargin || 0).toFixed(1)}%)
                      </span>
                    </span>
                  </div>
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <h2 className="text-lg font-semibold">Resource Utilization</h2>
              </CardHeader>
              <CardBody>
                <div className="space-y-6">
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-gray-600">Utilization Rate</span>
                      <span className="font-semibold">
                        {(pnl?.utilizationRate || 0).toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full ${
                          (pnl?.utilizationRate || 0) >= 80
                            ? 'bg-green-500'
                            : (pnl?.utilizationRate || 0) >= 60
                            ? 'bg-yellow-500'
                            : 'bg-red-500'
                        }`}
                        style={{ width: `${Math.min(100, pnl?.utilizationRate || 0)}%` }}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div className="p-3 bg-blue-50 rounded-lg">
                      <p className="text-2xl font-bold text-blue-600">
                        {(pnl?.billableHours || 0).toFixed(0)}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">Billable Hours</p>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <p className="text-2xl font-bold text-gray-600">
                        {pnl?.availableHours || 0}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">Available Hours</p>
                    </div>
                    <div className="p-3 bg-orange-50 rounded-lg">
                      <p className="text-2xl font-bold text-orange-600">
                        {(pnl?.benchHours || 0).toFixed(0)}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">Bench Hours</p>
                    </div>
                  </div>
                </div>
              </CardBody>
            </Card>
          </div>

          {/* Client Profitability Table */}
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">Client Profitability</h2>
            </CardHeader>
            <CardBody className="p-0">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">
                      Client
                    </th>
                    <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">
                      Revenue
                    </th>
                    <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">
                      Costs
                    </th>
                    <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">
                      Profit
                    </th>
                    <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">
                      Margin
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data?.clientBreakdowns
                    .filter(cb => cb.revenue > 0 || cb.totalCosts > 0)
                    .sort((a, b) => b.revenue - a.revenue)
                    .map(cb => (
                      <tr key={cb.client.id} className="border-b border-gray-50 hover:bg-gray-50">
                        <td className="px-6 py-3 font-medium">{cb.client.name}</td>
                        <td className="px-6 py-3 text-right">{formatCurrency(cb.revenue)}</td>
                        <td className="px-6 py-3 text-right text-red-600">
                          {formatCurrency(cb.totalCosts)}
                        </td>
                        <td
                          className={`px-6 py-3 text-right font-semibold ${
                            cb.profit >= 0 ? 'text-green-600' : 'text-red-600'
                          }`}
                        >
                          {formatCurrency(cb.profit)}
                        </td>
                        <td
                          className={`px-6 py-3 text-right ${
                            cb.margin >= 0 ? 'text-green-600' : 'text-red-600'
                          }`}
                        >
                          {cb.margin.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  {(!data?.clientBreakdowns ||
                    data.clientBreakdowns.filter(cb => cb.revenue > 0 || cb.totalCosts > 0)
                      .length === 0) && (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                        No client data for this month. Add revenue entries and sync ClickUp data.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </CardBody>
          </Card>
        </>
      )}
    </div>
  );
}
