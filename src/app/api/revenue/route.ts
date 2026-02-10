import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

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
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { data, error } = await supabase
    .from('monthly_revenue')
    .upsert(body, { onConflict: 'client_id,month' })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
