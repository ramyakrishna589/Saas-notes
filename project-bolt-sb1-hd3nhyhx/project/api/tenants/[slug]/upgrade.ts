import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import jwt from 'jsonwebtoken';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

function setCorsHeaders(res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

async function getAuthUser(req: VercelRequest) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('No authorization token provided');
  }

  const token = authHeader.substring(7);
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any;
    return decoded.userId;
  } catch (error) {
    throw new Error('Invalid token');
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const userId = await getAuthUser(req);
    const tenantSlug = req.query.slug as string;

    if (!tenantSlug) {
      return res.status(400).json({ error: 'Tenant slug is required' });
    }

    // Verify user is admin of the tenant
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role, tenant:tenants(slug)')
      .eq('id', userId)
      .single();

    if (userError || !userData) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (userData.role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can upgrade subscriptions' });
    }

    if (userData.tenant?.slug !== tenantSlug) {
      return res.status(403).json({ error: 'You can only upgrade your own tenant' });
    }

    // Update tenant plan to pro
    const { data: updatedTenant, error: updateError } = await supabase
      .from('tenants')
      .update({ plan: 'pro' })
      .eq('slug', tenantSlug)
      .select()
      .single();

    if (updateError) {
      return res.status(500).json({ error: updateError.message });
    }

    return res.status(200).json({ 
      message: 'Tenant upgraded successfully',
      tenant: updatedTenant 
    });

  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return res.status(401).json({ error: message });
  }
}