import { createClient } from '@supabase/supabase-js';

// ⚠️ IMPORTANT : Remplacez ces valeurs par vos vraies clés Supabase
// 1. Allez sur https://supabase.com/dashboard
// 2. Créez un projet ou sélectionnez le vôtre
// 3. Settings > API > copiez Project URL et anon public key
const SUPABASE_URL = 'https://VOTRE_PROJECT_ID.supabase.co';
const SUPABASE_ANON_KEY = 'VOTRE_ANON_KEY';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});

export type { User, Session } from '@supabase/supabase-js';
