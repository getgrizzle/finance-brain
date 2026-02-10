import { NextResponse } from 'next/server';
import { getSpaces, getWorkspaceMembers } from '@/lib/clickup';

const WORKSPACE_ID = process.env.CLICKUP_WORKSPACE_ID || '14330021';

export async function GET() {
  try {
    const [spaces, members] = await Promise.all([
      getSpaces(WORKSPACE_ID),
      getWorkspaceMembers(WORKSPACE_ID),
    ]);

    return NextResponse.json({
      connected: true,
      workspaceId: WORKSPACE_ID,
      spaces: spaces.map(s => ({ id: s.id, name: s.name })),
      members: members.map(m => ({ id: m.id, username: m.username, email: m.email })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ connected: false, error: message }, { status: 500 });
  }
}
