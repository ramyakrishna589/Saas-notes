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
    const noteId = req.query.id as string;

    if (!noteId) {
      return res.status(400).json({ error: 'Note ID is required' });
    }

    switch (req.method) {
      case 'GET':
        // Get specific note (with tenant isolation)
        const { data: note, error: noteError } = await supabase
          .from('notes')
          .select(`
            *,
            user:users!notes_user_id_fkey(tenant_id)
          `)
          .eq('id', noteId)
          .single();

        if (noteError || !note) {
          return res.status(404).json({ error: 'Note not found' });
        }

        // Verify user belongs to same tenant as note
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('tenant_id')
          .eq('id', userId)
          .single();

        if (userError || !userData) {
          return res.status(401).json({ error: 'User not found' });
        }

        if (note.user.tenant_id !== userData.tenant_id) {
          return res.status(403).json({ error: 'Access denied' });
        }

        return res.status(200).json(note);

      case 'PUT':
        const { title, content } = req.body;

        if (!title || typeof title !== 'string') {
          return res.status(400).json({ error: 'Title is required' });
        }

        // Update note (RLS will ensure user can only update their own notes)
        const { data: updatedNote, error: updateError } = await supabase
          .from('notes')
          .update({
            title,
            content: content || '',
            updated_at: new Date().toISOString(),
          })
          .eq('id', noteId)
          .eq('user_id', userId) // Ensure user owns the note
          .select()
          .single();

        if (updateError) {
          return res.status(500).json({ error: updateError.message });
        }

        if (!updatedNote) {
          return res.status(404).json({ error: 'Note not found or access denied' });
        }

        return res.status(200).json(updatedNote);

      case 'DELETE':
        // Delete note (RLS will ensure user can only delete their own notes)
        const { error: deleteError } = await supabase
          .from('notes')
          .delete()
          .eq('id', noteId)
          .eq('user_id', userId); // Ensure user owns the note

        if (deleteError) {
          return res.status(500).json({ error: deleteError.message });
        }

        return res.status(204).end();

      default:
        return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return res.status(401).json({ error: message });
  }
}