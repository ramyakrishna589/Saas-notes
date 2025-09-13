import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import jwt from 'jsonwebtoken';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

function setCorsHeaders(res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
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

  try {
    const userId = await getAuthUser(req);

    // Get user's tenant
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('tenant_id, tenant:tenants(plan)')
      .eq('id', userId)
      .single();

    if (userError || !userData) {
      return res.status(404).json({ error: 'User not found' });
    }

    switch (req.method) {
      case 'GET':
        // List all notes for the user's tenant
        const { data: notes, error: notesError } = await supabase
          .from('notes')
          .select('*')
          .eq('tenant_id', userData.tenant_id)
          .order('created_at', { ascending: false });

        if (notesError) {
          return res.status(500).json({ error: notesError.message });
        }

        return res.status(200).json(notes);

      case 'POST':
        const { title, content = '' } = req.body;

        if (!title || typeof title !== 'string') {
          return res.status(400).json({ error: 'Title is required' });
        }

        // Check note limit for free plans
        if (userData.tenant?.plan === 'free') {
          const { count, error: countError } = await supabase
            .from('notes')
            .select('*', { count: 'exact', head: true })
            .eq('tenant_id', userData.tenant_id);

          if (countError) {
            return res.status(500).json({ error: countError.message });
          }

          if (count !== null && count >= 3) {
            return res.status(403).json({ 
              error: 'Free plan limited to 3 notes. Upgrade to Pro for unlimited notes.' 
            });
          }
        }

        const { data: newNote, error: createError } = await supabase
          .from('notes')
          .insert({
            tenant_id: userData.tenant_id,
            user_id: userId,
            title,
            content,
          })
          .select()
          .single();

        if (createError) {
          return res.status(500).json({ error: createError.message });
        }

        return res.status(201).json(newNote);

      default:
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return res.status(401).json({ error: message });
  }
}