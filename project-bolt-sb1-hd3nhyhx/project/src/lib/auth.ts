import { supabase, User, Tenant } from './supabase';

export interface AuthUser {
  id: string;
  email: string;
  role: 'admin' | 'member';
  tenant: Tenant;
}

export const signIn = async (email: string, password: string): Promise<AuthUser> => {
  // First, authenticate with Supabase
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (authError) throw authError;
  if (!authData.user) throw new Error('No user returned');

  // Get user profile with tenant info
  const { data: userData, error: userError } = await supabase
    .from('users')
    .select(`
      id,
      tenant_id,
      email,
      role,
      tenant:tenants(id, name, slug, plan)
    `)
    .eq('id', authData.user.id)
    .single();

  if (userError) throw userError;
  if (!userData || !userData.tenant) throw new Error('User profile not found');

  return {
    id: userData.id,
    email: userData.email,
    role: userData.role,
    tenant: userData.tenant as Tenant,
  };
};

export const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
};

export const getCurrentUser = async (): Promise<AuthUser | null> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: userData, error } = await supabase
    .from('users')
    .select(`
      id,
      tenant_id,
      email,
      role,
      tenant:tenants(id, name, slug, plan)
    `)
    .eq('id', user.id)
    .single();

  if (error || !userData || !userData.tenant) return null;

  return {
    id: userData.id,
    email: userData.email,
    role: userData.role,
    tenant: userData.tenant as Tenant,
  };
};