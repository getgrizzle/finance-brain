'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import type { FixedCost } from '@/types/database';
import { formatCurrency } from '@/lib/calculations';

export default function FixedCostsPage() {
  const [costs, setCosts] = useState<FixedCost[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<FixedCost>>({ name: '', amount_gbp: 0, category: '', active: true });
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/fixed-costs');
      const json = await res.json();
      if (!res.ok) {
        console.error('Failed to fetch fixed costs:', json);
      } else {
        setCosts(json);
      }
    } catch (err) {
      console.error('Network error fetching fixed costs:', err);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchCosts(); }, [fetchCosts]);

  function openCreate() {
    setEditing({ name: '', amount_gbp: 0, category: '', active: true });
    setIsEditing(false);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(cost: FixedCost) {
    setEditing({ ...cost });
    setIsEditing(true);
    setError(null);
    setModalOpen(true);
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const skipFields = new Set(['id', 'created_at', 'updated_at']);
      const cleaned: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(editing as Record<string, unknown>)) {
        if (skipFields.has(key)) continue;
        cleaned[key] = val === '' ? null : val;
      }

      const url = isEditing ? `/api/fixed-costs/${editing.id}` : '/api/fixed-costs';
      const method = isEditing ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleaned),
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
      fetchCosts();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error';
      console.error('Save error:', err);
      setError(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this fixed cost?')) return;
    await fetch(`/api/fixed-costs/${id}`, { method: 'DELETE' });
    fetchCosts();
  }

  const totalActive = costs.filter(c => c.active).reduce((sum, c) => sum + Number(c.amount_gbp), 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Fixed Costs</h1>
          <p className="text-gray-500 mt-1">
            Monthly overheads &mdash; Total active: <span className="font-semibold text-gray-900">{formatCurrency(totalActive)}/mo</span>
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus size={16} /> Add Fixed Cost
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : (
        <Card>
          <CardBody className="p-0">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Name</th>
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Category</th>
                  <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">Amount (GBP/mo)</th>
                  <th className="text-center px-6 py-3 text-sm font-medium text-gray-500">Status</th>
                  <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {costs.map(cost => (
                  <tr key={cost.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-6 py-3 font-medium">{cost.name}</td>
                    <td className="px-6 py-3 text-sm text-gray-500">{cost.category || '-'}</td>
                    <td className="px-6 py-3 text-right font-mono">{formatCurrency(Number(cost.amount_gbp))}</td>
                    <td className="px-6 py-3 text-center"><StatusBadge active={cost.active} /></td>
                    <td className="px-6 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEdit(cost)} className="p-1.5 text-gray-400 hover:text-blue-600"><Pencil size={16} /></button>
                        <button onClick={() => handleDelete(cost.id)} className="p-1.5 text-gray-400 hover:text-red-600"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {costs.length === 0 && (
                  <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-500">No fixed costs added yet.</td></tr>
                )}
              </tbody>
            </table>
          </CardBody>
        </Card>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={isEditing ? 'Edit Fixed Cost' : 'Add Fixed Cost'}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input type="text" value={editing.name || ''} onChange={e => setEditing(prev => ({ ...prev, name: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g. Slack subscription" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Amount (GBP/month)</label>
            <input type="number" step="0.01" value={editing.amount_gbp || ''} onChange={e => setEditing(prev => ({ ...prev, amount_gbp: parseFloat(e.target.value) || 0 }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <input type="text" value={editing.category || ''} onChange={e => setEditing(prev => ({ ...prev, category: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g. Software, Office, Insurance" />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="fc-active" checked={editing.active ?? true} onChange={e => setEditing(prev => ({ ...prev, active: e.target.checked }))} className="rounded border-gray-300" />
            <label htmlFor="fc-active" className="text-sm text-gray-700">Active</label>
          </div>
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              <span className="font-medium">Error:</span> {error}
            </div>
          )}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving || !editing.name}>{saving ? 'Saving...' : isEditing ? 'Update' : 'Create'}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
