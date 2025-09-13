import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL!;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  plan: 'free' | 'pro';
  created_at: string;
}

export interface User {
  id: string;
  tenant_id: string;
  email: string;
  role: 'admin' | 'member';
  created_at: string;
  tenant?: Tenant;
}

export interface Note {
  id: string;
  tenant_id: string;
  user_id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}