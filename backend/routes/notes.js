import { Router } from 'express';
import { db } from '../services/db.js';
import { requireAuth } from '../middleware/auth.js';
import {
  validateNoteCreatePayload,
  validateNotePatchPayload,
  validateNoteUpdatePayload,
} from '../validators/notePayload.js';

const router = Router();

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;

function parsePagination(query) {
  const page = Math.max(1, parseInt(query.page, 10) || DEFAULT_PAGE);
  const limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(query.limit, 10) || DEFAULT_LIMIT));
  return { page, limit };
}

/**
 * Coerce any incoming `labels` value into a clean array of trimmed,
 * non-empty, unique strings. Mongoose's default array-casting silently
 * drops undefined/null and non-string entries, which is why labels
 * appeared not to persist — we normalize before storage instead.
 */
function normalizeLabels(labels) {
  const arr = Array.isArray(labels) ? labels : labels == null ? [] : [labels];
  const seen = new Set();
  const out = [];
  for (const l of arr) {
    const s = String(l ?? '').trim();
    if (s && !seen.has(s.toLowerCase())) {
      seen.add(s.toLowerCase());
      out.push(s);
    }
  }
  return out;
}

// All note routes require authentication and enforce ownership.
router.use(requireAuth);

// GET /api/notes?archived=&label=&search=&page=&limit=
router.get('/', async (req, res) => {
  try {
    const { archived, label, search } = req.query;
    const { page, limit } = parsePagination(req.query);
    const result = await db().findNotesByUser(req.user.id, {
      archived: archived === 'true' || archived === '1',
      label: label || undefined,
      search: search || undefined,
      page,
      limit,
    });
    res.json(result);
  } catch (err) {
    console.error('[notes] list failed:', err);
    res.status(500).json({ error: 'Could not fetch notes' });
  }
});

// GET /api/notes/labels — distinct labels for the current user
router.get('/labels', async (req, res) => {
  try {
    const labels = await db().findLabelsByUser(req.user.id);
    res.json({ labels });
  } catch (err) {
    console.error('[notes] labels failed:', err);
    res.status(500).json({ error: 'Could not fetch labels' });
  }
});

// POST /api/notes
router.post('/', async (req, res) => {
  try {
    const validationErrors = validateNoteCreatePayload(req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({ error: validationErrors[0], errors: validationErrors });
    }

    const { title, content, labels, color, isPinned, isArchived } = req.body || {};
    const note = await db().createNote(req.user.id, {
      title: (title ?? '').toString(),
      content: (content ?? '').toString(),
      labels: normalizeLabels(labels),
      color,
      isPinned,
      isArchived,
    });
    res.status(201).json({ note });
  } catch (err) {
    console.error('[notes] create failed:', err);
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: 'Could not create note' });
  }
});

// GET /api/notes/:id
router.get('/:id', async (req, res) => {
  try {
    const note = await db().getNoteById(req.params.id);
    if (!note || String(note.userId) !== String(req.user.id))
      return res.status(404).json({ error: 'Note not found' });
    res.json({ note });
  } catch (err) {
    console.error('[notes] get failed:', err);
    res.status(500).json({ error: 'Could not fetch note' });
  }
});

// PUT /api/notes/:id — general edit
router.put('/:id', async (req, res) => {
  try {
    const validationErrors = validateNoteUpdatePayload(req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({ error: validationErrors[0], errors: validationErrors });
    }

    const existing = await db().getNoteById(req.params.id);
    if (!existing || String(existing.userId) !== String(req.user.id))
      return res.status(404).json({ error: 'Note not found' });

    const { title, content, labels, color } = req.body || {};
    const patch = {};
    if (title !== undefined) patch.title = String(title);
    if (content !== undefined) patch.content = String(content);
    if (labels !== undefined) patch.labels = normalizeLabels(labels);
    if (color !== undefined) patch.color = String(color);

    const note = await db().updateNote(req.params.id, patch);
    res.json({ note });
  } catch (err) {
    console.error('[notes] update failed:', err);
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: 'Could not update note' });
  }
});

// PATCH /api/notes/:id — pin/archive/labels deltas
router.patch('/:id', async (req, res) => {
  try {
    const validationErrors = validateNotePatchPayload(req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({ error: validationErrors[0], errors: validationErrors });
    }

    const existing = await db().getNoteById(req.params.id);
    if (!existing || String(existing.userId) !== String(req.user.id))
      return res.status(404).json({ error: 'Note not found' });

    const { isPinned, isArchived, color, addLabel, removeLabel } = req.body || {};
    const patch = {};
    if (isPinned !== undefined) patch.isPinned = !!isPinned;
    if (isArchived !== undefined) patch.isArchived = !!isArchived;
    if (color !== undefined) patch.color = String(color);

    let labels = [...(existing.labels || [])];
    if (addLabel && !labels.includes(addLabel)) labels.push(addLabel);
    if (removeLabel) labels = labels.filter((l) => l !== removeLabel);
    patch.labels = normalizeLabels(labels);

    const note = await db().updateNote(req.params.id, patch);
    res.json({ note });
  } catch (err) {
    console.error('[notes] patch failed:', err);
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: 'Could not update note' });
  }
});

// DELETE /api/notes/:id
router.delete('/:id', async (req, res) => {
  try {
    const existing = await db().getNoteById(req.params.id);
    if (!existing || String(existing.userId) !== String(req.user.id))
      return res.status(404).json({ error: 'Note not found' });
    await db().deleteNote(req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error('[notes] delete failed:', err);
    res.status(500).json({ error: 'Could not delete note' });
  }
});

export default router;
