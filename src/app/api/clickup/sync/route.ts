import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import {
  getSpaces,
  getFolders,
  getLists,
  getTasksInList,
  getTaskTimeEntries,
  extractBudgetMonth,
  extractProjectId,
  extractFreelancerCost,
  extractTaskType,
} from '@/lib/clickup';
// ClickUpTask type available from '@/lib/clickup' if needed

const WORKSPACE_ID = process.env.CLICKUP_WORKSPACE_ID || '14330021';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { month, syncType = 'full' } = body as { month?: string; syncType?: string };

  // Create sync log entry
  const { data: syncLog } = await supabase
    .from('clickup_sync_log')
    .insert({ sync_type: syncType, month, status: 'running' })
    .select()
    .single();

  try {
    const results = {
      spaces: 0,
      folders: 0,
      lists: 0,
      projects: 0,
      subtasks: 0,
      timeEntries: 0,
      freelancerCosts: 0,
    };

    // Step 1: Get workspace structure
    const spaces = await getSpaces(WORKSPACE_ID);
    results.spaces = spaces.length;

    // Find the "Delivery" space
    const deliverySpace = spaces.find(
      s => s.name.toLowerCase().includes('delivery')
    );

    if (!deliverySpace) {
      throw new Error('Could not find "Delivery" space in ClickUp workspace');
    }

    // Step 2: Get folders (clients)
    const folders = await getFolders(deliverySpace.id);
    results.folders = folders.length;

    for (const folder of folders) {
      // Upsert client
      const { data: client } = await supabase
        .from('clients')
        .upsert(
          { name: folder.name, clickup_folder_id: folder.id },
          { onConflict: 'clickup_folder_id' }
        )
        .select()
        .single();

      if (!client) continue;

      // Step 3: Get lists (service lines) in each folder
      const lists = await getLists(folder.id);
      results.lists += lists.length;

      for (const list of lists) {
        // Step 4: Get tasks in each list
        const tasks = await getTasksInList(list.id);

        // Filter for Project-type tasks (parent tasks, not subtasks)
        const projectTasks = tasks.filter(t => !t.parent);

        for (const task of projectTasks) {
          const projectId = extractProjectId(task);

          // Upsert project
          const { data: project } = await supabase
            .from('projects')
            .upsert(
              {
                name: task.name,
                project_id: projectId,
                client_id: client.id,
                clickup_task_id: task.id,
                clickup_list_id: list.id,
                service_line: list.name,
              },
              { onConflict: 'clickup_task_id' }
            )
            .select()
            .single();

          if (!project) continue;
          results.projects++;

          // Step 5: Get subtasks for this project
          const subtasks = tasks.filter(t => t.parent === task.id);
          results.subtasks += subtasks.length;

          for (const subtask of subtasks) {
            const budgetMonth = extractBudgetMonth(subtask);
            const taskType = extractTaskType(subtask);

            // If month filter provided, skip non-matching subtasks
            if (month && budgetMonth !== month) continue;

            // Handle Fixed Scope freelancer costs
            if (taskType === 'Fixed Scope') {
              const freelancerCost = extractFreelancerCost(subtask);
              if (freelancerCost && freelancerCost > 0) {
                await supabase
                  .from('freelancer_costs')
                  .upsert(
                    {
                      project_id: project.id,
                      clickup_subtask_id: subtask.id,
                      subtask_name: subtask.name,
                      cost_usd: freelancerCost,
                      budget_month: budgetMonth,
                    },
                    { onConflict: 'clickup_subtask_id,budget_month' }
                  );
                results.freelancerCosts++;
              }
            }

            // Step 6: Get time entries for this subtask
            try {
              const timeEntries = await getTaskTimeEntries(subtask.id);

              for (const entry of timeEntries) {
                // Match ClickUp user to a person by email (case-insensitive)
                const userEmail = entry.user.email?.toLowerCase() || null;
                let personId: string | null = null;

                if (userEmail) {
                  const { data: person } = await supabase
                    .from('people')
                    .select('id')
                    .ilike('email', userEmail)
                    .single();
                  personId = person?.id || null;
                }

                await supabase
                  .from('time_entries')
                  .upsert(
                    {
                      project_id: project.id,
                      person_id: personId,
                      clickup_user_email: userEmail,
                      clickup_task_id: task.id,
                      clickup_subtask_id: subtask.id,
                      clickup_entry_id: entry.id,
                      duration_ms: parseInt(entry.duration),
                      budget_month: budgetMonth,
                      task_type: taskType,
                      subtask_name: subtask.name,
                      entry_date: entry.start
                        ? new Date(parseInt(entry.start)).toISOString().split('T')[0]
                        : null,
                    },
                    { onConflict: 'clickup_entry_id' }
                  );
                results.timeEntries++;
              }
            } catch {
              // Some tasks might not have time entries, continue
            }
          }
        }
      }
    }

    // Update sync log
    if (syncLog) {
      await supabase
        .from('clickup_sync_log')
        .update({
          status: 'completed',
          completed_at: new Date().toISOString(),
          details: results,
        })
        .eq('id', syncLog.id);
    }

    return NextResponse.json({ success: true, results });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';

    if (syncLog) {
      await supabase
        .from('clickup_sync_log')
        .update({
          status: 'failed',
          completed_at: new Date().toISOString(),
          details: { error: message },
        })
        .eq('id', syncLog.id);
    }

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
