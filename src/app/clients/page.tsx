'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import type { Client } from '@/types/database';

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<Client>>({ name: '', clickup_folder_id: '', active: true });
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchClients = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/clients');
      const json = await res.json();
      if (!res.ok) {
        console.error('Failed to fetch clients:', json);
      } else {
        setClients(json);
      }
    } catch (err) {
      console.error('Network error fetching clients:', err);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchClients(); }, [fetchClients]);

  function openCreate() {
    setEditing({ name: '', clickup_folder_id: '', active: true });
    setIsEditing(false);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(client: Client) {
    setEditing({ ...client });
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

      const url = isEditing ? `/api/clients/${editing.id}` : '/api/clients';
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
      fetchClients();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error';
      console.error('Save error:', err);
      setError(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure? This will also delete all associated projects.')) return;
    await fetch(`/api/clients/${id}`, { method: 'DELETE' });
    fetchClients();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Clients</h1>
          <p className="text-gray-500 mt-1">Manage client accounts</p>
        </div>
        <Button onClick={openCreate}>
          <Plus size={16} /> Add Client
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
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">ClickUp Folder ID</th>
                  <th className="text-center px-6 py-3 text-sm font-medium text-gray-500">Status</th>
                  <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {clients.map(client => (
                  <tr key={client.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-6 py-3 font-medium">{client.name}</td>
                    <td className="px-6 py-3 text-sm text-gray-500 font-mono">{client.clickup_folder_id || '-'}</td>
                    <td className="px-6 py-3 text-center"><StatusBadge active={client.active} /></td>
                    <td className="px-6 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEdit(client)} className="p-1.5 text-gray-400 hover:text-blue-600"><Pencil size={16} /></button>
                        <button onClick={() => handleDelete(client.id)} className="p-1.5 text-gray-400 hover:text-red-600"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {clients.length === 0 && (
                  <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-500">No clients yet. Add one or sync from ClickUp.</td></tr>
                )}
              </tbody>
            </table>
          </CardBody>
        </Card>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={isEditing ? 'Edit Client' : 'Add Client'}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input type="text" value={editing.name || ''} onChange={e => setEditing(prev => ({ ...prev, name: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ClickUp Folder ID</label>
            <input type="text" value={editing.clickup_folder_id || ''} onChange={e => setEditing(prev => ({ ...prev, clickup_folder_id: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="client-active" checked={editing.active ?? true} onChange={e => setEditing(prev => ({ ...prev, active: e.target.checked }))} className="rounded border-gray-300" />
            <label htmlFor="client-active" className="text-sm text-gray-700">Active</label>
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
