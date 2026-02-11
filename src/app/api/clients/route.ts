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

export async function GET() {
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .order('name');

  if (error) {
    console.error('[GET /api/clients] Supabase error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const cleaned = stripReadOnly(body);

  console.log('[POST /api/clients] Inserting:', JSON.stringify(cleaned, null, 2));

  const { data, error } = await supabase
    .from('clients')
    .insert(cleaned)
    .select()
    .single();

  if (error) {
    console.error('[POST /api/clients] Supabase error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data, { status: 201 });
}
