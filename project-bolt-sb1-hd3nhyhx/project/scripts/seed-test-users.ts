import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

const testAccounts = [
  { email: 'admin@acme.test', role: 'admin', tenantSlug: 'acme' },
  { email: 'user@acme.test', role: 'member', tenantSlug: 'acme' },
  { email: 'admin@globex.test', role: 'admin', tenantSlug: 'globex' },
  { email: 'user@globex.test', role: 'member', tenantSlug: 'globex' },
];

async function seedTestUsers() {
  console.log('Starting to seed test users...');

  for (const account of testAccounts) {
    try {
      console.log(`Creating user: ${account.email}`);
      
      // Create auth user
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: account.email,
        password: 'password',
        email_confirm: true
      });

      if (authError) {
        if (authError.message.includes('already registered')) {
          console.log(`User ${account.email} already exists, skipping...`);
          continue;
        }
        throw authError;
      }

      if (!authData.user) {
        throw new Error('No user returned from auth creation');
      }

      // Get tenant ID
      const { data: tenantData, error: tenantError } = await supabase
        .from('tenants')
        .select('id')
        .eq('slug', account.tenantSlug)
        .single();

      if (tenantError || !tenantData) {
        throw new Error(`Tenant ${account.tenantSlug} not found`);
      }

      // Create user profile
      const { error: profileError } = await supabase
        .from('users')
        .insert({
          id: authData.user.id,
          tenant_id: tenantData.id,
          email: account.email,
          role: account.role,
        });

      if (profileError) {
        if (profileError.message.includes('duplicate key')) {
          console.log(`Profile for ${account.email} already exists, skipping...`);
          continue;
        }
        throw profileError;
      }

      console.log(`✅ Created user: ${account.email} (${account.role}) for ${account.tenantSlug}`);
      
    } catch (error) {
      console.error(`❌ Failed to create user ${account.email}:`, error);
    }
  }

  console.log('Test user seeding completed!');
}

// Run if called directly
if (require.main === module) {
  seedTestUsers().catch(console.error);
}

export { seedTestUsers };