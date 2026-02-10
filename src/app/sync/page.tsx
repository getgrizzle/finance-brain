'use client';

import { useState } from 'react';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { MonthPicker, getCurrentMonth } from '@/components/ui/MonthPicker';
import { RefreshCw, CheckCircle, XCircle, Loader2, Wifi } from 'lucide-react';

interface ConnectionTest {
  connected: boolean;
  workspaceId?: string;
  spaces?: Array<{ id: string; name: string }>;
  members?: Array<{ id: number; username: string; email: string }>;
  error?: string;
}

export default function SyncPage() {
  const [month, setMonth] = useState(getCurrentMonth());
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<Record<string, unknown> | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [connectionTest, setConnectionTest] = useState<ConnectionTest | null>(null);
  const [testing, setTesting] = useState(false);
  async function testConnection() {
    setTesting(true);
    setConnectionTest(null);
    try {
      const res = await fetch('/api/clickup/test');
      const data = await res.json();
      setConnectionTest(data);
    } catch {
      setConnectionTest({ connected: false, error: 'Failed to connect' });
    }
    setTesting(false);
  }

  async function runSync() {
    setSyncing(true);
    setSyncResult(null);
    setSyncError(null);
    try {
      const res = await fetch('/api/clickup/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ month, syncType: 'full' }),
      });
      const data = await res.json();
      if (res.ok) {
        setSyncResult(data.results);
      } else {
        setSyncError(data.error || 'Sync failed');
      }
    } catch {
      setSyncError('Network error during sync');
    }
    setSyncing(false);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">ClickUp Sync</h1>
          <p className="text-gray-500 mt-1">Pull data from ClickUp into local database</p>
        </div>
        <MonthPicker value={month} onChange={setMonth} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Connection Test */}
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Connection Test</h2>
          </CardHeader>
          <CardBody>
            <Button onClick={testConnection} disabled={testing} variant="secondary" className="mb-4">
              {testing ? <Loader2 size={16} className="animate-spin" /> : <Wifi size={16} />}
              {testing ? 'Testing...' : 'Test Connection'}
            </Button>

            {connectionTest && (
              <div className={`p-4 rounded-lg ${connectionTest.connected ? 'bg-green-50' : 'bg-red-50'}`}>
                <div className="flex items-center gap-2 mb-2">
                  {connectionTest.connected ? (
                    <CheckCircle size={18} className="text-green-600" />
                  ) : (
                    <XCircle size={18} className="text-red-600" />
                  )}
                  <span className={`font-medium ${connectionTest.connected ? 'text-green-700' : 'text-red-700'}`}>
                    {connectionTest.connected ? 'Connected' : 'Connection Failed'}
                  </span>
                </div>

                {connectionTest.connected && (
                  <div className="space-y-2 text-sm">
                    <p className="text-gray-600">Workspace: {connectionTest.workspaceId}</p>
                    <p className="text-gray-600">Spaces: {connectionTest.spaces?.map(s => s.name).join(', ')}</p>
                    <details className="mt-2">
                      <summary className="cursor-pointer text-blue-600">
                        Team Members ({connectionTest.members?.length || 0})
                      </summary>
                      <ul className="mt-2 space-y-1">
                        {connectionTest.members?.map(m => (
                          <li key={m.id} className="text-gray-500">
                            <span className="font-mono text-xs">{m.id}</span> - {m.username} ({m.email})
                          </li>
                        ))}
                      </ul>
                    </details>
                  </div>
                )}

                {connectionTest.error && (
                  <p className="text-sm text-red-600">{connectionTest.error}</p>
                )}
              </div>
            )}
          </CardBody>
        </Card>

        {/* Sync Controls */}
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Run Sync</h2>
          </CardHeader>
          <CardBody>
            <p className="text-sm text-gray-500 mb-4">
              This will sync all data from the &quot;Delivery&quot; space in ClickUp: clients (folders),
              projects (tasks), subtasks, time entries, and freelancer costs for the selected month.
            </p>

            <Button onClick={runSync} disabled={syncing} className="mb-4">
              {syncing ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
              {syncing ? 'Syncing...' : `Sync Month: ${month.replace('_', '/')}`}
            </Button>

            {syncResult && (
              <div className="p-4 bg-green-50 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle size={18} className="text-green-600" />
                  <span className="font-medium text-green-700">Sync Complete</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {Object.entries(syncResult).map(([key, value]) => (
                    <div key={key} className="flex justify-between">
                      <span className="text-gray-600 capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                      <span className="font-mono font-medium">{String(value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {syncError && (
              <div className="p-4 bg-red-50 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <XCircle size={18} className="text-red-600" />
                  <span className="font-medium text-red-700">Sync Failed</span>
                </div>
                <p className="text-sm text-red-600">{syncError}</p>
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Info */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold">How Sync Works</h2>
        </CardHeader>
        <CardBody>
          <div className="space-y-3 text-sm text-gray-600">
            <div className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">1</span>
              <p>Fetches all folders from the &quot;Delivery&quot; space (each folder = a client)</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">2</span>
              <p>Fetches lists within each folder (service lines like &quot;Content Production&quot;)</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">3</span>
              <p>Gets all parent tasks (projects) and their subtasks with custom fields</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">4</span>
              <p>For subtasks matching the selected Budget Month, pulls time entries</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">5</span>
              <p>Matches time entries to people in your system via ClickUp User ID</p>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">6</span>
              <p>Extracts &quot;Freelancer Cost&quot; values for Fixed Scope subtasks</p>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
