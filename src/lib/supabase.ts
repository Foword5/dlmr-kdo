import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!url || !anonKey) {
  throw new Error('VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY doivent être définies (voir .env.example).');
}

// Lu avant que supabase-js ne nettoie l'URL : un lien d'invitation ou de
// réinitialisation doit mener à la page « Définir mon mot de passe ».
const hash = new URLSearchParams(window.location.hash.slice(1));
export const initialAuthLinkType = hash.get('type'); // 'invite' | 'recovery' | null
export const initialAuthLinkError = hash.get('error_description');

export const supabase = createClient(url, anonKey);
