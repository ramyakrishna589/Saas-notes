import { supabase, Note } from './supabase';

export const createNote = async (title: string, content: string = ''): Promise<Note> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  // Get user's tenant_id
  const { data: userData, error: userError } = await supabase
    .from('users')
    .select('tenant_id, tenant:tenants(plan)')
    .eq('id', user.id)
    .single();

  if (userError) throw userError;
  if (!userData) throw new Error('User profile not found');

  // Check note limit for free plans
  if (userData.tenant?.plan === 'free') {
    const { count, error: countError } = await supabase
      .from('notes')
      .select('*', { count: 'exact', head: true })
      .eq('tenant_id', userData.tenant_id);

    if (countError) throw countError;
    if (count !== null && count >= 3) {
      throw new Error('Free plan limited to 3 notes. Upgrade to Pro for unlimited notes.');
    }
  }

  const { data, error } = await supabase
    .from('notes')
    .insert({
      tenant_id: userData.tenant_id,
      user_id: user.id,
      title,
      content,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
};

export const getNotes = async (): Promise<Note[]> => {
  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
};

export const getNote = async (id: string): Promise<Note> => {
  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw error;
  return data;
};

export const updateNote = async (id: string, title: string, content: string): Promise<Note> => {
  const { data, error } = await supabase
    .from('notes')
    .update({
      title,
      content,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
};

export const deleteNote = async (id: string): Promise<void> => {
  const { error } = await supabase
    .from('notes')
    .delete()
    .eq('id', id);

  if (error) throw error;
};

export const upgradeTenant = async (tenantSlug: string): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  // Verify user is admin of the tenant
  const { data: userData, error: userError } = await supabase
    .from('users')
    .select('role, tenant:tenants(slug)')
    .eq('id', user.id)
    .single();

  if (userError) throw userError;
  if (!userData || userData.role !== 'admin') {
    throw new Error('Only admins can upgrade subscriptions');
  }
  if (userData.tenant?.slug !== tenantSlug) {
    throw new Error('You can only upgrade your own tenant');
  }

  // Update tenant plan to pro
  const { error } = await supabase
    .from('tenants')
    .update({ plan: 'pro' })
    .eq('slug', tenantSlug);

  if (error) throw error;
};

export const getHealth = async () => {
  return { status: 'ok' };
};