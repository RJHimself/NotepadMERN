import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { Note as NoteModel } from '../models/Note.js';
import { User as UserModel } from '../models/User.js';

/**
 * Unified Database Service.
 *
 * Two modes:
 *  - mock: in-memory arrays (USE_MOCK_DB=true or Mongoose unreachable)
 *  - mongo: real Mongoose models backing the same method shapes
 *
 * Every method returns plain JSON-safe objects so controllers do not care
 * which storage backend is active.
 */

const toNoteJSON = (n) => ({
  id: String(n._id || n.id),
  _id: String(n._id || n.id),
  title: n.title ?? '',
  content: n.content ?? '',
  labels: Array.isArray(n.labels) ? [...n.labels] : [],
  isPinned: !!n.isPinned,
  isArchived: !!n.isArchived,
  color: n.color ?? '#ffffff',
  userId: String(n.userId),
  createdAt: n.createdAt || new Date().toISOString(),
  updatedAt: n.updatedAt || new Date().toISOString(),
});

const toUserJSON = (u) => ({
  id: String(u._id || u.id),
  _id: String(u._id || u.id),
  username: u.username,
  email: u.email,
  createdAt: u.createdAt || new Date().toISOString(),
  updatedAt: u.updatedAt || new Date().toISOString(),
});

// ---------------- In-memory mock storage ----------------
const mockUsers = [];
const mockNotes = [];
const id = () => new mongoose.Types.ObjectId().toString();

// Seed dummy notes so the UI is immediately useful in preview mode.
const seedMockNotes = () => {
  if (mockNotes.length > 0) return;
  const ownerId = '000000000000000000000001'.padEnd(24, '0');
  mockUsers.push({
    _id: ownerId,
    id: ownerId,
    username: 'demo',
    email: 'demo@keep.local',
    password: bcrypt.hashSync('demo1234', 10),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  const seed = [
    { title: 'Welcome to Keep Clone', content: 'This is an in-memory note. Sign up to create your own.', labels: ['getting-started'], color: '#fde68a', isPinned: true },
    { title: 'Grocery list', content: 'Eggs, milk, oat milk, coffee beans, sourdough, avocados', labels: ['personal', 'shopping'], color: '#bbf7d0' },
    { title: 'Sprint plan', content: 'Wire up auth, finish notes grid, ship docker compose.', labels: ['work'], color: '#bfdbfe', isArchived: false },
    { title: 'Book recommendations', content: 'The Pragmatic Programmer, Designing Data-Intensive Apps, Refactoring.', labels: ['reading'], color: '#fbcfe8' },
    { title: 'Archived idea', content: 'Build a chrome extension for quick notes.', labels: ['work'], color: '#e5e7eb', isArchived: true },
  ];
  for (const s of seed) {
    mockNotes.push({
      _id: id(),
      id: undefined,
      title: s.title,
      content: s.content,
      labels: s.labels,
      isPinned: s.isPinned ?? false,
      isArchived: s.isArchived ?? false,
      color: s.color,
      userId: ownerId,
      createdAt: new Date(Date.now() - Math.random() * 1e9).toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }
};

// ---------------- Mock DB implementation ----------------
const mockDb = {
  isMock: true,

  async findNotesByUser(userId, { archived = false, label, search, page = 1, limit = 50 } = {}) {
    seedMockNotes();
    let list = mockNotes.filter((n) => String(n.userId) === String(userId));
    list = list.filter((n) => n.isArchived === !!archived);
    if (label) list = list.filter((n) => n.labels.map((l) => l.toLowerCase()).includes(label.toLowerCase()));
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((n) => {
        const matchesText =
          (n.title || '').toLowerCase().includes(q) ||
          (n.content || '').toLowerCase().includes(q);
        const matchesLabel = (n.labels || []).some((l) => l.toLowerCase().includes(q));
        return matchesText || matchesLabel;
      });
    }
    const sorted = list.sort(
      (a, b) => Number(b.isPinned) - Number(a.isPinned) || new Date(b.createdAt) - new Date(a.createdAt)
    );
    const total = sorted.length;
    const skip = (page - 1) * limit;
    const notes = sorted.slice(skip, skip + limit).map(toNoteJSON);
    return {
      notes,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async findLabelsByUser(userId) {
    seedMockNotes();
    const set = new Set();
    mockNotes
      .filter((n) => String(n.userId) === String(userId))
      .forEach((n) => n.labels.forEach((l) => set.add(l)));
    return [...set].sort();
  },

  async getNoteById(idStr) {
    const n = mockNotes.find((n) => String(n._id) === String(idStr));
    return n ? toNoteJSON(n) : null;
  },

  async createNote(userId, data) {
    const doc = {
      _id: id(),
      title: data.title ?? '',
      content: data.content ?? '',
      labels: Array.isArray(data.labels) ? data.labels.filter((l) => l != null).map(String) : [],
      isPinned: !!data.isPinned,
      isArchived: !!data.isArchived,
      color: data.color ?? '#ffffff',
      userId: String(userId),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockNotes.push(doc);
    return toNoteJSON(doc);
  },

  async updateNote(idStr, patch) {
    const n = mockNotes.find((n) => String(n._id) === String(idStr));
    if (!n) return null;
    Object.assign(n, patch, { updatedAt: new Date().toISOString() });
    return toNoteJSON(n);
  },

  async deleteNote(idStr) {
    const idx = mockNotes.findIndex((n) => String(n._id) === String(idStr));
    if (idx === -1) return false;
    mockNotes.splice(idx, 1);
    return true;
  },

  async findUserByEmail(email) {
    seedMockNotes();
    const u = mockUsers.find((u) => u.email.toLowerCase() === String(email).toLowerCase());
    return u ? toUserJSON(u) : null;
  },
  async findUserById(idStr) {
    const u = mockUsers.find((u) => String(u._id) === String(idStr));
    return u ? toUserJSON(u) : null;
  },
  async createUser({ username, email, password }) {
    const doc = {
      _id: id(),
      username,
      email: String(email).toLowerCase(),
      password,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockUsers.push(doc);
    return toUserJSON(doc);
  },
  async verifyPassword(user, plain) {
    const raw = mockUsers.find((u) => String(u._id) === String(user.id));
    if (!raw?.password) return false;
    return bcrypt.compareSync(plain, raw.password);
  },
  getUserRaw() {
    return null;
  },
};

// ---------------- Mongo DB implementation ----------------
const mongoDb = {
  isMock: false,

  async findNotesByUser(userId, { archived = false, label, search, page = 1, limit = 50 } = {}) {
    const filter = { userId, isArchived: !!archived };
    if (label) filter.labels = { $regex: `^${label}$`, $options: 'i' };
    let q = NoteModel.find(filter);
    if (search) {
      const rx = { $regex: search, $options: 'i' };
      q = NoteModel.find({
        ...filter,
        $or: [{ title: rx }, { content: rx }, { labels: rx }],
      });
    }
    const total = await q.clone().countDocuments();
    const skip = (page - 1) * limit;
    const docs = await q.sort({ isPinned: -1, createdAt: -1 }).skip(skip).limit(limit).exec();
    return {
      notes: docs.map(toNoteJSON),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async findLabelsByUser(userId) {
    const docs = await NoteModel.find({ userId, labels: { $exists: true, $ne: [] } })
      .select('labels -_id')
      .lean();
    const set = new Set();
    docs.forEach((d) => (d.labels || []).forEach((l) => set.add(l)));
    return [...set].sort();
  },

  async getNoteById(idStr) {
    try {
      const n = await NoteModel.findById(idStr).lean();
      return n ? toNoteJSON(n) : null;
    } catch {
      return null;
    }
  },

  async createNote(userId, data) {
    // Pick only known schema fields and coerce labels defensively so
    // unknown body fields never reach Mongoose and labels always persist.
    const doc = await NoteModel.create({
      title: data.title ?? '',
      content: data.content ?? '',
      labels: Array.isArray(data.labels) ? data.labels.filter((l) => typeof l === 'string' || typeof l === 'number').map(String) : [],
      isPinned: !!data.isPinned,
      isArchived: !!data.isArchived,
      color: data.color ?? '#ffffff',
      userId,
    });
    return toNoteJSON(doc.toObject());
  },

  async updateNote(idStr, patch) {
    // Also update any labels subfield using $set semantics so array
    // replacement through findByIdAndUpdate persists cleanly.
    const clean = {};
    if (patch.title !== undefined) clean.title = String(patch.title);
    if (patch.content !== undefined) clean.content = String(patch.content);
    if (Array.isArray(patch.labels)) clean.labels = patch.labels.filter((l) => l != null).map(String);
    if (patch.isPinned !== undefined) clean.isPinned = !!patch.isPinned;
    if (patch.isArchived !== undefined) clean.isArchived = !!patch.isArchived;
    if (patch.color !== undefined) clean.color = String(patch.color);
    const n = await NoteModel.findByIdAndUpdate(idStr, { $set: clean }, { new: true }).lean();
    return n ? toNoteJSON(n) : null;
  },

  async deleteNote(idStr) {
    const res = await NoteModel.deleteOne({ _id: idStr });
    return res.deletedCount > 0;
  },

  async findUserByEmail(email) {
    const u = await UserModel.findOne({ email: String(email).toLowerCase() }).lean();
    return u ? toUserJSON(u) : null;
  },
  async findUserById(idStr) {
    try {
      const u = await UserModel.findById(idStr).lean();
      return u ? toUserJSON(u) : null;
    } catch {
      return null;
    }
  },
  async createUser({ username, email, password }) {
    const doc = await UserModel.create({ username, email, password });
    return toUserJSON(doc.toObject());
  },
  async verifyPassword(user, plain) {
    const raw = await UserModel.findById(user._id).select('+password').lean();
    return bcrypt.compare(plain, raw.password);
  },
  getUserRaw() {
    return null;
  },
};

// ---------------- Bootstrap / mode selection ----------------
let activeDb = mockDb;
let mongoConnected = false;

export async function initDatabase() {
  const useMock = String(process.env.USE_MOCK_DB ?? '').toLowerCase() === 'true';
  if (useMock) {
    console.log('[db] USE_MOCK_DB=true → running in in-memory mock mode');
    activeDb = mockDb;
    seedMockNotes();
    return activeDb;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn('[db] No MONGODB_URI set → falling back to mock mode');
    activeDb = mockDb;
    seedMockNotes();
    return activeDb;
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
    mongoConnected = true;
    activeDb = mongoDb;
    console.log('[db] Connected to MongoDB via Mongoose');
    return activeDb;
  } catch (err) {
    console.warn('[db] Mongoose connection failed → falling back to mock mode:', err.message);
    mongoConnected = false;
    activeDb = mockDb;
    seedMockNotes();
    return activeDb;
  }
}

export function db() {
  return activeDb;
}
export function isMockMode() {
  return activeDb.isMock === true;
}
