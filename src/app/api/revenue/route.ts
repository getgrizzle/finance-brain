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

export async function GET(request: NextRequest) {
  const month = request.nextUrl.searchParams.get('month');
  const clientId = request.nextUrl.searchParams.get('client_id');

  let query = supabase
    .from('monthly_revenue')
    .select('*, client:clients(id, name)')
    .order('month', { ascending: false });

  if (month) query = query.eq('month', month);
  if (clientId) query = query.eq('client_id', clientId);

  const { data, error } = await query;
  if (error) {
    console.error('[GET /api/revenue] Supabase error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const cleaned = stripReadOnly(body);

  console.log('[POST /api/revenue] Upserting:', JSON.stringify(cleaned, null, 2));

  const { data, error } = await supabase
    .from('monthly_revenue')
    .upsert(cleaned, { onConflict: 'client_id,month' })
    .select()
    .single();

  if (error) {
    console.error('[POST /api/revenue] Supabase error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data, { status: 201 });
}
