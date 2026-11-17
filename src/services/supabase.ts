import { createClient } from '@supabase/supabase-js';

// Variáveis de ambiente fornecidas pelo Vite no frontend com fallback oficial da TudoParts
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://vmmcgfgmrnlwqujzuyim.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZtbWNnZmdtcm5sd3F1anp1eWltIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ5MTk5NjgsImV4cCI6MjExMDQ5NTk2OH0.eIWtGPeSZZ9jFdIG19A08UPJikxE6d-UstibSR4ieJ4';

export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: true }
    })
  : null;

export const isSupabaseConfigured = () => Boolean(supabase);

