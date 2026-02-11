'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge, TypeBadge } from '@/components/ui/StatusBadge';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import type { Person, PersonType } from '@/types/database';
import { calculateMonthlyCost, calculateHourlyRate, formatCurrency } from '@/lib/calculations';

const PERSON_TYPES: { value: PersonType; label: string }[] = [
  { value: 'in_house_uk', label: 'In-House (UK)' },
  { value: 'in_house_remote', label: 'In-House (Remote.com)' },
  { value: 'freelancer_hourly', label: 'Freelancer (Hourly)' },
  { value: 'freelancer_fixed', label: 'Freelancer (Fixed Scope)' },
];

const emptyPerson: Partial<Person> = {
  name: '',
  email: '',
  type: 'in_house_uk',
  annual_salary_gbp: null,
  employer_ni_pct: 13.8,
  pension_pct: 3.0,
  other_monthly_benefits_gbp: 0,
  country: '',
  annual_salary: null,
  salary_currency: 'GBP',
  remote_monthly_fee_usd: 299,
  monthly_benefits_gbp: 0,
  exchange_rate_to_gbp: 1.0,
  hourly_rate: null,
  hourly_rate_currency: 'GBP',
  active: true,
  start_date: null,
  notes: '',
};

// Defined outside PeoplePage so React sees a stable component identity across renders.
// This prevents the input from being unmounted/remounted (and losing focus) on every keystroke.
function InputField({
  label,
  field,
  type = 'text',
  suffix,
  value,
  onChange,
}: {
  label: string;
  field: string;
  type?: string;
  suffix?: string;
  value: string;
  onChange: (field: string, value: unknown) => void;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type={type}
          value={value}
          onChange={e =>
            onChange(
              field,
              type === 'number' ? (e.target.value ? parseFloat(e.target.value) : null) : e.target.value
            )
          }
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {suffix && <span className="text-sm text-gray-500 whitespace-nowrap">{suffix}</span>}
      </div>
    </div>
  );
}

export default function PeoplePage() {
  const [people, setPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<Partial<Person>>(emptyPerson);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPeople = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/people');
      const json = await res.json();
      if (!res.ok) {
        console.error('Failed to fetch people:', json);
      } else {
        setPeople(json);
      }
    } catch (err) {
      console.error('Network error fetching people:', err);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchPeople();
  }, [fetchPeople]);

  function openCreate() {
    setEditingPerson({ ...emptyPerson });
    setIsEditing(false);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(person: Person) {
    setEditingPerson({ ...person });
    setIsEditing(true);
    setError(null);
    setModalOpen(true);
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      // Strip read-only fields and convert empty strings to null
      const skipFields = new Set(['id', 'created_at', 'updated_at']);
      const cleaned: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(editingPerson as Record<string, unknown>)) {
        if (skipFields.has(key)) continue;
        cleaned[key] = val === '' ? null : val;
      }

      const url = isEditing ? `/api/people/${editingPerson.id}` : '/api/people';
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
      fetchPeople();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error';
      console.error('Save error:', err);
      setError(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this person?')) return;
    await fetch(`/api/people/${id}`, { method: 'DELETE' });
    fetchPeople();
  }

  function updateField(field: string, value: unknown) {
    setEditingPerson(prev => ({ ...prev, [field]: value }));
  }

  // Helper to read a field value as a string for the InputField component
  function fieldValue(field: string): string {
    return String((editingPerson as Record<string, unknown>)[field] ?? '');
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">People</h1>
          <p className="text-gray-500 mt-1">Manage team members and their costs</p>
        </div>
        <Button onClick={openCreate}>
          <Plus size={16} /> Add Person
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
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Type</th>
                  <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">Monthly Cost</th>
                  <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">Hourly Rate</th>
                  <th className="text-center px-6 py-3 text-sm font-medium text-gray-500">Status</th>
                  <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {people.map(person => (
                  <tr key={person.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-6 py-3">
                      <div>
                        <div className="font-medium">{person.name}</div>
                        {person.email && (
                          <div className="text-sm text-gray-500">{person.email}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-3">
                      <TypeBadge type={person.type} />
                    </td>
                    <td className="px-6 py-3 text-right font-mono">
                      {person.type === 'freelancer_fixed'
                        ? '-'
                        : person.type === 'freelancer_hourly'
                        ? '-'
                        : formatCurrency(calculateMonthlyCost(person))}
                    </td>
                    <td className="px-6 py-3 text-right font-mono">
                      {person.type === 'freelancer_fixed'
                        ? 'Per deliverable'
                        : `${formatCurrency(calculateHourlyRate(person))}/hr`}
                    </td>
                    <td className="px-6 py-3 text-center">
                      <StatusBadge active={person.active} />
                    </td>
                    <td className="px-6 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEdit(person)}
                          className="p-1.5 text-gray-400 hover:text-blue-600 rounded"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(person.id)}
                          className="p-1.5 text-gray-400 hover:text-red-600 rounded"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {people.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                      No people added yet. Click &quot;Add Person&quot; to get started.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardBody>
        </Card>
      )}

      {/* Add/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={isEditing ? 'Edit Person' : 'Add Person'}
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <InputField label="Name" field="name" value={fieldValue('name')} onChange={updateField} />
            <InputField label="Email" field="email" type="email" value={fieldValue('email')} onChange={updateField} />
          </div>

          <p className="text-xs text-gray-500">
            The email address is used to match this person to their ClickUp time entries during sync.
          </p>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
            <select
              value={editingPerson.type}
              onChange={e => updateField('type', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {PERSON_TYPES.map(t => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          {/* In-House UK Fields */}
          {editingPerson.type === 'in_house_uk' && (
            <div className="space-y-4 p-4 bg-blue-50 rounded-lg">
              <h3 className="font-medium text-blue-800">In-House UK Details</h3>
              <div className="grid grid-cols-2 gap-4">
                <InputField label="Annual Salary" field="annual_salary_gbp" type="number" suffix="GBP" value={fieldValue('annual_salary_gbp')} onChange={updateField} />
                <InputField label="Employer NI %" field="employer_ni_pct" type="number" suffix="%" value={fieldValue('employer_ni_pct')} onChange={updateField} />
                <InputField label="Pension %" field="pension_pct" type="number" suffix="%" value={fieldValue('pension_pct')} onChange={updateField} />
                <InputField label="Other Monthly Benefits" field="other_monthly_benefits_gbp" type="number" suffix="GBP" value={fieldValue('other_monthly_benefits_gbp')} onChange={updateField} />
              </div>
              {editingPerson.annual_salary_gbp && (
                <div className="text-sm text-blue-700 bg-blue-100 p-2 rounded">
                  Monthly cost: {formatCurrency(calculateMonthlyCost(editingPerson as Person))} |
                  Hourly rate: {formatCurrency(calculateHourlyRate(editingPerson as Person))}/hr
                </div>
              )}
            </div>
          )}

          {/* In-House Remote Fields */}
          {editingPerson.type === 'in_house_remote' && (
            <div className="space-y-4 p-4 bg-purple-50 rounded-lg">
              <h3 className="font-medium text-purple-800">In-House Remote Details</h3>
              <div className="grid grid-cols-2 gap-4">
                <InputField label="Country" field="country" value={fieldValue('country')} onChange={updateField} />
                <InputField label="Salary Currency" field="salary_currency" value={fieldValue('salary_currency')} onChange={updateField} />
                <InputField label="Annual Salary" field="annual_salary" type="number" value={fieldValue('annual_salary')} onChange={updateField} />
                <InputField label="Exchange Rate to GBP" field="exchange_rate_to_gbp" type="number" value={fieldValue('exchange_rate_to_gbp')} onChange={updateField} />
                <InputField label="Remote.com Fee" field="remote_monthly_fee_usd" type="number" suffix="USD/mo" value={fieldValue('remote_monthly_fee_usd')} onChange={updateField} />
                <InputField label="Monthly Benefits" field="monthly_benefits_gbp" type="number" suffix="GBP" value={fieldValue('monthly_benefits_gbp')} onChange={updateField} />
              </div>
              {editingPerson.annual_salary && (
                <div className="text-sm text-purple-700 bg-purple-100 p-2 rounded">
                  Monthly cost: {formatCurrency(calculateMonthlyCost(editingPerson as Person))} |
                  Hourly rate: {formatCurrency(calculateHourlyRate(editingPerson as Person))}/hr
                </div>
              )}
            </div>
          )}

          {/* Freelancer Hourly Fields */}
          {editingPerson.type === 'freelancer_hourly' && (
            <div className="space-y-4 p-4 bg-amber-50 rounded-lg">
              <h3 className="font-medium text-amber-800">Freelancer Hourly Details</h3>
              <div className="grid grid-cols-2 gap-4">
                <InputField label="Hourly Rate" field="hourly_rate" type="number" value={fieldValue('hourly_rate')} onChange={updateField} />
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
                  <select
                    value={editingPerson.hourly_rate_currency || 'GBP'}
                    onChange={e => updateField('hourly_rate_currency', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  >
                    <option value="GBP">GBP</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Freelancer Fixed Scope */}
          {editingPerson.type === 'freelancer_fixed' && (
            <div className="p-4 bg-orange-50 rounded-lg">
              <h3 className="font-medium text-orange-800">Freelancer Fixed Scope</h3>
              <p className="text-sm text-orange-600 mt-1">
                Costs for this type come directly from ClickUp&apos;s &quot;Freelancer Cost&quot; custom field on Fixed Scope subtasks.
              </p>
            </div>
          )}

          {/* Common Fields */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
            <input
              type="date"
              value={editingPerson.start_date || ''}
              onChange={e => updateField('start_date', e.target.value || null)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="active"
              checked={editingPerson.active ?? true}
              onChange={e => updateField('active', e.target.checked)}
              className="rounded border-gray-300"
            />
            <label htmlFor="active" className="text-sm text-gray-700">
              Active
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              value={editingPerson.notes || ''}
              onChange={e => updateField('notes', e.target.value)}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              <span className="font-medium">Error:</span> {error}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving || !editingPerson.name}>
              {saving ? 'Saving...' : isEditing ? 'Update' : 'Create'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
