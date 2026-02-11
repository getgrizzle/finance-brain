'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { MonthPicker, getCurrentMonth } from '@/components/ui/MonthPicker';
import { Save } from 'lucide-react';
import type { Client, MonthlyRevenue } from '@/types/database';
import { formatCurrency } from '@/lib/calculations';

export default function RevenuePage() {
  const [month, setMonth] = useState(getCurrentMonth());
  const [clients, setClients] = useState<Client[]>([]);
  const [, setRevenue] = useState<MonthlyRevenue[]>([]);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [clientsRes, revenueRes] = await Promise.all([
        fetch('/api/clients'),
        fetch(`/api/revenue?month=${month}`),
      ]);
      if (clientsRes.ok) {
        const clientsData = await clientsRes.json();
        setClients(clientsData.filter((c: Client) => c.active));
      }
      if (revenueRes.ok) {
        const revenueData: MonthlyRevenue[] = await revenueRes.json();
        setRevenue(revenueData);
        const amountMap: Record<string, string> = {};
        revenueData.forEach(r => {
          amountMap[r.client_id] = String(r.amount_gbp);
        });
        setAmounts(amountMap);
      }
    } catch (err) {
      console.error('Error fetching revenue data:', err);
    }
    setLoading(false);
  }, [month]);

  useEffect(() => { fetchData(); }, [fetchData]);

  async function saveRevenue(clientId: string) {
    setSaving(clientId);
    setSaveError(null);
    try {
      const amount = parseFloat(amounts[clientId] || '0');
      const res = await fetch('/api/revenue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_id: clientId, month, amount_gbp: amount }),
      });
      if (!res.ok) {
        const json = await res.json();
        console.error('Save revenue failed:', json);
        setSaveError(json.error || `Server returned ${res.status}`);
      }
    } catch (err) {
      console.error('Save revenue error:', err);
      setSaveError(err instanceof Error ? err.message : 'Network error');
    }
    setSaving(null);
  }

  const totalRevenue = Object.values(amounts).reduce(
    (sum, val) => sum + (parseFloat(val) || 0),
    0
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Monthly Revenue</h1>
          <p className="text-gray-500 mt-1">Enter client revenue for each month</p>
        </div>
        <MonthPicker value={month} onChange={setMonth} />
      </div>

      {saveError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <span className="font-medium">Error:</span> {saveError}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : (
        <>
          <Card className="mb-6">
            <CardBody>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Total Revenue for {month.replace('_', '/')}</span>
                <span className="text-2xl font-bold text-green-600">
                  {formatCurrency(totalRevenue)}
                </span>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">Client Revenue</h2>
            </CardHeader>
            <CardBody className="p-0">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Client</th>
                    <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">Revenue (GBP)</th>
                    <th className="text-right px-6 py-3 text-sm font-medium text-gray-500 w-24">Save</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map(client => (
                    <tr key={client.id} className="border-b border-gray-50">
                      <td className="px-6 py-3 font-medium">{client.name}</td>
                      <td className="px-6 py-3 text-right">
                        <input
                          type="number"
                          step="0.01"
                          value={amounts[client.id] || ''}
                          onChange={e => setAmounts(prev => ({ ...prev, [client.id]: e.target.value }))}
                          onKeyDown={e => { if (e.key === 'Enter') saveRevenue(client.id); }}
                          className="w-48 px-3 py-1.5 border border-gray-300 rounded-lg text-sm text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="0.00"
                        />
                      </td>
                      <td className="px-6 py-3 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => saveRevenue(client.id)}
                          disabled={saving === client.id}
                        >
                          <Save size={14} />
                          {saving === client.id ? '...' : 'Save'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {clients.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-6 py-8 text-center text-gray-500">
                        No active clients. Add clients first.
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
