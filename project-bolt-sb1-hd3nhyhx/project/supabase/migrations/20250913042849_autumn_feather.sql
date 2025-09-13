/*
# Multi-Tenant SaaS Notes Database Schema

1. New Tables
  - `tenants` - Company/organization records with subscription plans
    - `id` (uuid, primary key)
    - `name` (text) - Company name
    - `slug` (text, unique) - URL-friendly identifier
    - `plan` (text) - 'free' or 'pro'
    - `created_at` (timestamp)
  
  - `users` - User accounts with tenant association and roles
    - `id` (uuid, primary key, references auth.users)
    - `tenant_id` (uuid, foreign key to tenants)
    - `email` (text, unique)
    - `role` (text) - 'admin' or 'member'
    - `created_at` (timestamp)
  
  - `notes` - Notes belonging to users within tenants
    - `id` (uuid, primary key)
    - `tenant_id` (uuid, foreign key to tenants)
    - `user_id` (uuid, foreign key to users)
    - `title` (text)
    - `content` (text)
    - `created_at` (timestamp)
    - `updated_at` (timestamp)

2. Security
  - Enable RLS on all tables
  - Policies ensure strict tenant isolation
  - Users can only access data within their tenant
  - Role-based access for admin vs member actions

3. Test Data
  - Pre-populated with Acme and Globex tenants
  - Test user accounts with proper roles
*/

-- Create tenants table
CREATE TABLE IF NOT EXISTS tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  plan text NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro')),
  created_at timestamptz DEFAULT now()
);

-- Create users table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  created_at timestamptz DEFAULT now()
);

-- Create notes table
CREATE TABLE IF NOT EXISTS notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;

-- Tenants policies
CREATE POLICY "Users can read their own tenant"
  ON tenants
  FOR SELECT
  TO authenticated
  USING (id IN (SELECT tenant_id FROM users WHERE id = auth.uid()));

CREATE POLICY "Admins can update their tenant"
  ON tenants
  FOR UPDATE
  TO authenticated
  USING (
    id IN (
      SELECT tenant_id FROM users 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Users policies
CREATE POLICY "Users can read users in their tenant"
  ON users
  FOR SELECT
  TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM users WHERE id = auth.uid()));

CREATE POLICY "Users can read their own profile"
  ON users
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "Admins can insert users in their tenant"
  ON users
  FOR INSERT
  TO authenticated
  WITH CHECK (
    tenant_id IN (
      SELECT tenant_id FROM users 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Notes policies
CREATE POLICY "Users can read notes in their tenant"
  ON notes
  FOR SELECT
  TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM users WHERE id = auth.uid()));

CREATE POLICY "Users can insert notes in their tenant"
  ON notes
  FOR INSERT
  TO authenticated
  WITH CHECK (
    tenant_id IN (SELECT tenant_id FROM users WHERE id = auth.uid()) AND
    user_id = auth.uid()
  );

CREATE POLICY "Users can update their own notes"
  ON notes
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own notes"
  ON notes
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Insert test tenants
INSERT INTO tenants (id, name, slug, plan) VALUES 
  ('00000000-0000-0000-0000-000000000001', 'Acme Corporation', 'acme', 'free'),
  ('00000000-0000-0000-0000-000000000002', 'Globex Industries', 'globex', 'free')
ON CONFLICT (slug) DO NOTHING;

-- Function to create test users (will be called after auth users are created)
CREATE OR REPLACE FUNCTION create_test_users()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  -- Insert test users (these will be created via the API)
  -- This is just a placeholder function
  NULL;
END;
$$;