
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing credentials");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function check() {
  const username = 'kgillman';
  console.log('Checking for user:', username);

  const { data: profiles } = await supabase.from('profiles').select('*').ilike('username', username);
  if (!profiles || profiles.length === 0) { console.log('No profile found'); return; }
  const user = profiles[0];
  console.log('Found User:', user.uid);

  const { data: portfolios } = await supabase.from('portfolios').select('*').eq('uid', user.uid);
  if (!portfolios || portfolios.length === 0) { console.log('No portfolio found'); return; }

  const p = portfolios[0];
  console.log('--- Portfolio Record ---');
  console.log('Table: portfolios');
  console.log('UID:', p.uid);
  console.log('custom_domain:', p.custom_domain);
  console.log('is_domain_active:', p.is_domain_active);
  console.log('updated_at:', p.updated_at);
}
check();
