import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

// Initialize Admin Client
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  try {
    const { username } = await req.json();

    if (!username || username.length < 3) {
      return NextResponse.json({ error: 'Invalid username' }, { status: 400 });
    }

    const normalized = username.toLowerCase().trim();

    // Query profiles table bypassing RLS
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('uid')
      .eq('username', normalized)
      .limit(1);

    if (error) {
      console.error('Database error checking username:', error);
      return NextResponse.json({ 
        error: 'Database error', 
        details: error.message, 
        hint: error.hint,
        code: error.code 
      }, { status: 500 });
    }

    // If no data found, username is available
    const isAvailable = data.length === 0;

    return NextResponse.json({ available: isAvailable });
  } catch (error) {
    console.error('Server error checking username:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
