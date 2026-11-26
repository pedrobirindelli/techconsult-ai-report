import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn("Supabase credentials missing in .env");
}

export const MASTER_ADMIN_EMAIL = 'pedrobirindelli@gmail.com';

export function resolveLoginEmail(identifier: string): string {
  const clean = (identifier || '').trim().toLowerCase();
  if (['admin', 'engenheiro', 'padrao', 'padrão'].includes(clean)) {
    return MASTER_ADMIN_EMAIL;
  }
  if (!clean.includes('@')) {
    return `${clean}@fielddatacap.com`;
  }
  return clean;
}

export function toAuthPassword(pwd: string): string {
  const s = String(pwd || '');
  return s.length < 6 ? s.padEnd(6, '0') : s;
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
