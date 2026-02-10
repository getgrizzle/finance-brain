'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardBody } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Project, Client } from '@/types/database';

interface ProjectWithClient extends Project {
  client?: Client;
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectWithClient[]>([]);
  const [, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const [projRes, clientRes] = await Promise.all([
      fetch('/api/projects'),
      fetch('/api/clients'),
    ]);
    if (clientRes.ok) {
      const clientsData = await clientRes.json();
      setClients(clientsData);

      if (projRes.ok) {
        const projectsData: Project[] = await projRes.json();
        const clientMap = new Map<string, Client>(clientsData.map((c: Client) => [c.id, c]));
        setProjects(
          projectsData.map((p: Project) => ({
            ...p,
            client: clientMap.get(p.client_id),
          }))
        );
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Projects</h1>
        <p className="text-gray-500 mt-1">Projects synced from ClickUp</p>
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
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Project</th>
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Client</th>
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Service Line</th>
                  <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">Project ID</th>
                  <th className="text-center px-6 py-3 text-sm font-medium text-gray-500">Status</th>
                </tr>
              </thead>
              <tbody>
                {projects.map(project => (
                  <tr key={project.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-6 py-3 font-medium">{project.name}</td>
                    <td className="px-6 py-3 text-sm text-gray-600">{project.client?.name || '-'}</td>
                    <td className="px-6 py-3 text-sm text-gray-500">{project.service_line || '-'}</td>
                    <td className="px-6 py-3 text-sm text-gray-500 font-mono">{project.project_id || '-'}</td>
                    <td className="px-6 py-3 text-center"><StatusBadge active={project.active} /></td>
                  </tr>
                ))}
                {projects.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                      No projects yet. Run a ClickUp sync to import projects.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
