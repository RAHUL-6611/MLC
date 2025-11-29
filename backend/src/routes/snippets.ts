import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { pool } from '../db/connection';
import { z } from 'zod';
import crypto from 'crypto';

export const snippetsRouter = Router();

const createSnippetSchema = z.object({
  title: z.string().max(255).optional(),
  language: z.string(),
  code: z.string(),
  is_public: z.boolean().optional(),
});

// Get user's snippets
snippetsRouter.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT id, title, language, code, is_public, share_token, created_at FROM code_snippets WHERE user_id = $1 ORDER BY created_at DESC',
      [req.userId]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching snippets:', error);
    res.status(500).json({ error: 'Failed to fetch snippets' });
  }
});

// Get public snippet by token
snippetsRouter.get('/shared/:token', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT id, title, language, code, created_at FROM code_snippets WHERE share_token = $1 AND is_public = true',
      [req.params.token]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Snippet not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching shared snippet:', error);
    res.status(500).json({ error: 'Failed to fetch snippet' });
  }
});

// Create snippet
snippetsRouter.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { title, language, code, is_public } = createSnippetSchema.parse(req.body);
    const shareToken = crypto.randomBytes(16).toString('hex');

    const result = await pool.query(
      'INSERT INTO code_snippets (user_id, title, language, code, is_public, share_token) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, title, language, code, is_public, share_token, created_at',
      [req.userId, title || 'Untitled', language, code, is_public || false, shareToken]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    console.error('Error creating snippet:', error);
    res.status(500).json({ error: 'Failed to create snippet' });
  }
});

// Update snippet
snippetsRouter.put('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { title, code, is_public } = req.body;
    const snippetId = parseInt(req.params.id);

    // Verify ownership
    const checkResult = await pool.query(
      'SELECT user_id FROM code_snippets WHERE id = $1',
      [snippetId]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Snippet not found' });
    }

    if (checkResult.rows[0].user_id !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const result = await pool.query(
      'UPDATE code_snippets SET title = $1, code = $2, is_public = $3, updated_at = CURRENT_TIMESTAMP WHERE id = $4 RETURNING id, title, language, code, is_public, share_token, updated_at',
      [title, code, is_public, snippetId]
    );

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating snippet:', error);
    res.status(500).json({ error: 'Failed to update snippet' });
  }
});

// Delete snippet
snippetsRouter.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const snippetId = parseInt(req.params.id);

    // Verify ownership
    const checkResult = await pool.query(
      'SELECT user_id FROM code_snippets WHERE id = $1',
      [snippetId]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Snippet not found' });
    }

    if (checkResult.rows[0].user_id !== req.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await pool.query('DELETE FROM code_snippets WHERE id = $1', [snippetId]);
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting snippet:', error);
    res.status(500).json({ error: 'Failed to delete snippet' });
  }
});


