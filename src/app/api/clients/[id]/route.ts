import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

const READ_ONLY_FIELDS = ['id', 'created_at', 'updated_at'];

function stripReadOnly(body: Record<string, unknown>): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(body)) {
    if (READ_ONLY_FIELDS.includes(key)) continue;
    cleaned[key] = val;
  }
  return cleaned;
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { data, error } = await supabase
    .from('clients')
    .select('*, projects(*)')
    .eq('id', params.id)
    .single();

  if (error) {
    console.error('[GET /api/clients/:id] Supabase error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const body = await request.json();
  const cleaned = stripReadOnly(body);

  console.log('[PUT /api/clients/:id] Updating:', JSON.stringify(cleaned, null, 2));

  const { data, error } = await supabase
    .from('clients')
    .update(cleaned)
    .eq('id', params.id)
    .select()
    .single();

  if (error) {
    console.error('[PUT /api/clients/:id] Supabase error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { error } = await supabase
    .from('clients')
    .delete()
    .eq('id', params.id);

  if (error) {
    console.error('[DELETE /api/clients/:id] Supabase error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
