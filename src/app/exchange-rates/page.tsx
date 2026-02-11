'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Plus } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import type { ExchangeRate } from '@/types/database';

export default function ExchangeRatesPage() {
  const [rates, setRates] = useState<ExchangeRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState({ month: '', currency_from: 'USD', currency_to: 'GBP', rate: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/exchange-rates');
      const json = await res.json();
      if (!res.ok) {
        console.error('Failed to fetch exchange rates:', json);
      } else {
        setRates(json);
      }
    } catch (err) {
      console.error('Network error fetching exchange rates:', err);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchRates(); }, [fetchRates]);

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/exchange-rates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...editing, rate: parseFloat(editing.rate) }),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = json.error || `Server returned ${res.status}`;
        console.error('Save failed:', json);
        setError(msg);
        return;
      }
      setModalOpen(false);
      setError(null);
      fetchRates();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error';
      console.error('Save error:', err);
      setError(msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Exchange Rates</h1>
          <p className="text-gray-500 mt-1">Manage currency conversion rates per month</p>
        </div>
        <Button onClick={() => { setEditing({ month: '', currency_from: 'USD', currency_to: 'GBP', rate: '' }); setError(null); setModalOpen(true); }}>
          <Plus size={16} /> Add Rate
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : (
        <Card>
          <CardHeader>
            <p className="text-sm text-gray-500">
              Use &quot;default&quot; as month for a fallback rate. Month-specific rates take priority.
            </p>
          </CardHeader>
          <CardBody className="p-0">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Month</th>
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">From</th>
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">To</th>
                  <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">Rate</th>
                </tr>
              </thead>
              <tbody>
                {rates.map(rate => (
                  <tr key={rate.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-6 py-3 font-mono">{rate.month}</td>
                    <td className="px-6 py-3">{rate.currency_from}</td>
                    <td className="px-6 py-3">{rate.currency_to}</td>
                    <td className="px-6 py-3 text-right font-mono">{Number(rate.rate).toFixed(6)}</td>
                  </tr>
                ))}
                {rates.length === 0 && (
                  <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-500">No exchange rates configured.</td></tr>
                )}
              </tbody>
            </table>
          </CardBody>
        </Card>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Exchange Rate">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Month (YYYY_MM or &quot;default&quot;)</label>
            <input type="text" value={editing.month} onChange={e => setEditing(prev => ({ ...prev, month: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="2026_02 or default" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">From Currency</label>
              <input type="text" value={editing.currency_from} onChange={e => setEditing(prev => ({ ...prev, currency_from: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">To Currency</label>
              <input type="text" value={editing.currency_to} onChange={e => setEditing(prev => ({ ...prev, currency_to: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Rate</label>
            <input type="number" step="0.000001" value={editing.rate} onChange={e => setEditing(prev => ({ ...prev, rate: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" placeholder="0.79" />
          </div>
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              <span className="font-medium">Error:</span> {error}
            </div>
          )}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving || !editing.month || !editing.rate}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
