/**
 * API client with in-browser mock fallback.
 *
 *  - If `VITE_API_BASE` is set or `/api/health` responds, calls the real backend.
 *  - Otherwise, transparently falls back to an in-browser mock so the preview
 *    is always interactive even when the Express server is not running.
 *
 * The mock implementation mirrors the backend's search/filter/label logic.
 */

export type User = {
  id: string;
  username: string;
  email: string;
};

export type Note = {
  id: string;
  title: string;
  content: string;
  labels: string[];
  isPinned: boolean;
  isArchived: boolean;
  color: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
};

const TOKEN_KEY = 'keep_clone_token';
const USER_KEY = 'keep_clone_user';

const API_BASE = import.meta.env.VITE_API_BASE || '';
let useMockFlag: boolean | null = null;

// ---------------- Mock storage (persisted to localStorage) ----------------
// The mock store is persisted to localStorage so created/edited notes and
// their labels survive a page refresh — mirroring how the real backend
// would persist to MongoDB. Without this, the in-memory array was reset on
// every reload and labels appeared "not to save".
const STORE_KEY = 'keep_clone_mock_store';

type MockUser = { id: string; username: string; email: string; password: string };
type MockStore = { users: MockUser[]; notes: Note[] };

const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

function emptyStore(): MockStore {
  return { users: [], notes: [] };
}

function loadStore(): MockStore {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as MockStore;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
    };
  } catch {
    return emptyStore();
  }
}

let mockStore: MockStore = loadStore();

function saveStore() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(mockStore));
  } catch (err) {
    console.warn('[api] could not persist mock store', err);
  }
}

// Backwards-compatible accessors for the rest of the module.
const mockUsers = {
  find(pred: (u: MockUser) => boolean) { return mockStore.users.find(pred); },
  some(pred: (u: MockUser) => boolean) { return mockStore.users.some(pred); },
  push(u: MockUser) { mockStore.users.push(u); saveStore(); },
};
const mockNotes = {
  filter(pred: (n: Note) => boolean) { return mockStore.notes.filter(pred); },
  find(pred: (n: Note) => boolean) { return mockStore.notes.find(pred); },
  map<T>(fn: (n: Note, i: number) => T) { return mockStore.notes.map(fn); },
  push(n: Note) { mockStore.notes.push(n); saveStore(); },
  set All(list: Note[]) { mockStore.notes = list; saveStore(); },
  get length() { return mockStore.notes.length; },
};

const seededFor = (userId: string) =>
  mockStore.notes.filter((n) => n.userId === userId).length === 0;

function seedMockFor(userId: string) {
  if (!seededFor(userId)) return;
  const base = [
    {
      title: 'Welcome to your notes',
      content: 'This is a fully working mock. Sign up to sync with the real backend later.',
      labels: ['getting-started'],
      color: '#fde68a',
      isPinned: true,
    },
    {
      title: 'Grocery list',
      content: 'Eggs, oat milk, coffee, sourdough, avocados, dark chocolate',
      labels: ['personal', 'shopping'],
      color: '#bbf7d0',
    },
    {
      title: 'Sprint plan',
      content: 'Finish auth, grid view, labels, Docker, README.',
      labels: ['work'],
      color: '#bfdbfe',
    },
    {
      title: 'Reading list',
      content: 'The Pragmatic Programmer · Designing Data-Intensive Apps · Refactoring.',
      labels: ['reading'],
      color: '#fbcfe8',
    },
    {
      title: 'Archived idea',
      content: 'Build a small chrome extension for quick-capture notes.',
      labels: ['work'],
      color: '#e5e7eb',
      isArchived: true,
    },
  ];
  const now = Date.now();
  for (let i = 0; i < base.length; i++) {
    const b = base[i];
    mockNotes.push({
      id: uid(),
      title: b.title,
      content: b.content,
      labels: b.labels,
      color: b.color,
      isPinned: b.isPinned ?? false,
      isArchived: b.isArchived ?? false,
      userId,
      createdAt: new Date(now - i * 86400000).toISOString(),
      updatedAt: new Date(now - i * 3600000).toISOString(),
    });
  }
}

function filterNotes(userId: string, opts: { archived?: boolean; label?: string; search?: string }) {
  let list = mockNotes.filter((n) => n.userId === userId);
  list = list.filter((n) => n.isArchived === !!opts.archived);
  if (opts.label)
    list = list.filter((n) =>
      n.labels.map((l) => l.toLowerCase()).includes(opts.label!.toLowerCase())
    );
  if (opts.search) {
    const q = opts.search.toLowerCase();
    list = list.filter((n) => {
      const text =
        (n.title || '').toLowerCase().includes(q) ||
        (n.content || '').toLowerCase().includes(q);
      const label = (n.labels || []).some((l) => l.toLowerCase().includes(q));
      return text || label;
    });
  }
  return list
    .sort(
      (a, b) =>
        Number(b.isPinned) - Number(a.isPinned) ||
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .map((n) => ({ ...n }));
}

// ---------------- Transport probe ----------------
async function probeApi(): Promise<boolean> {
  if (useMockFlag !== null) return !useMockFlag;
  if (API_BASE) {
    useMockFlag = false;
    return true;
  }
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 1500);
    const res = await fetch('/api/health', { signal: ctrl.signal });
    clearTimeout(t);
    useMockFlag = !res.ok;
  } catch {
    useMockFlag = true;
    console.warn('[api] backend unreachable — using in-browser mock. Start `backend` for full API.');
  }
  return !useMockFlag;
}

async function ensureMockUser(): Promise<User> {
  let raw = localStorage.getItem(USER_KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as User;
    } catch {
      /* ignore */
    }
  }
  const demo: User = { id: 'demo-user-' + uid(), username: 'demo', email: 'demo@keep.local' };
  mockUsers.push({ id: demo.id, username: demo.username, email: demo.email, password: 'demo1234' });
  localStorage.setItem(USER_KEY, JSON.stringify(demo));
  seedMockFor(demo.id);
  return demo;
}

// ---------------- Public API ----------------
export const auth = {
  async register(username: string, email: string, password: string): Promise<{ token: string; user: User }> {
    if (await probeApi()) {
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      return data;
    }
    // Mock
    if (mockUsers.some((u) => u.email.toLowerCase() === email.toLowerCase()))
      throw new Error('Email already registered');
    const user: User = { id: uid(), username, email };
    mockUsers.push({ id: user.id, username, email, password });
    const token = 'mock.' + btoa(user.id);
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    seedMockFor(user.id);
    return { token, user };
  },

  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    if (await probeApi()) {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      return data;
    }
    // Mock — allow demo creds and any previously registered mock user
    const existing = mockUsers.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (email.toLowerCase() === 'demo@keep.local' && password === 'demo1234') {
      const user: User = existing
        ? { id: existing.id, username: existing.username, email: existing.email }
        : { id: 'demo-user-' + uid(), username: 'demo', email: 'demo@keep.local' };
      if (!existing) mockUsers.push({ id: user.id, username: user.username, email: user.email, password });
      const token = 'mock.' + btoa(user.id);
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      seedMockFor(user.id);
      return { token, user };
    }
    if (existing && existing.password === password) {
      const user: User = { id: existing.id, username: existing.username, email: existing.email };
      const token = 'mock.' + btoa(user.id);
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      seedMockFor(user.id);
      return { token, user };
    }
    throw new Error('Invalid credentials');
  },

  async me(): Promise<User | null> {
    if (await probeApi()) {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) return null;
      const res = await fetch(`${API_BASE}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data.user as User;
    }
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      const u = JSON.parse(raw) as User;
      seedMockFor(u.id);
      return u;
    } catch {
      return null;
    }
  },

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },

  getToken() {
    return localStorage.getItem(TOKEN_KEY);
  },
};

export const notesApi = {
  async list(opts: { archived?: boolean; label?: string; search?: string } = {}): Promise<Note[]> {
    if (await probeApi()) {
      const token = auth.getToken();
      const params = new URLSearchParams();
      if (opts.archived) params.set('archived', 'true');
      if (opts.label) params.set('label', opts.label);
      if (opts.search) params.set('search', opts.search);
      const res = await fetch(`${API_BASE}/api/notes?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load notes');
      return data.notes as Note[];
    }
    const u = await ensureMockUser();
    return filterNotes(u.id, opts);
  },

  async create(input: Partial<Note>): Promise<Note> {
    // Always send a clean labels array; undefined would cause the backend
    // (and mock) to default to [] and lose any labels the user just added.
    const payload = {
      title: input.title || '',
      content: input.content || '',
      labels: Array.isArray(input.labels) ? input.labels.filter((l) => l != null).map(String) : [],
      isPinned: !!input.isPinned,
      isArchived: !!input.isArchived,
      color: input.color || '#ffffff',
    };
    if (await probeApi()) {
      const token = auth.getToken();
      const res = await fetch(`${API_BASE}/api/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create note');
      return data.note as Note;
    }
    const u = await ensureMockUser();
    const now = new Date().toISOString();
    const note: Note = {
      id: uid(),
      title: payload.title,
      content: payload.content,
      labels: payload.labels,
      isPinned: payload.isPinned,
      isArchived: payload.isArchived,
      color: payload.color,
      userId: u.id,
      createdAt: now,
      updatedAt: now,
    };
    mockNotes.push(note);
    return { ...note };
  },

  async update(id: string, patch: Partial<Note>): Promise<Note> {
    // Send a normalized patch; always include labels as an array when provided.
    const payload: Partial<Note> = { ...patch };
    if (payload.labels !== undefined) {
      payload.labels = (patch.labels as string[]).filter((l) => l != null).map(String);
    }
    if (await probeApi()) {
      const token = auth.getToken();
      const res = await fetch(`${API_BASE}/api/notes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update note');
      return data.note as Note;
    }
    await ensureMockUser();
    // Spread patch onto the matched note and persist via the store wrapper
    // so labels/edits survive a page refresh (backed by localStorage).
    const next = mockStore.notes.map((n) =>
      n.id === id ? { ...n, ...payload, updatedAt: new Date().toISOString() } : n
    );
    mockNotes.All = next;
    return { ...(mockNotes.find((n) => n.id === id) as Note) };
  },

  async patch(
    id: string,
    patch: { isPinned?: boolean; isArchived?: boolean; color?: string; addLabel?: string; removeLabel?: string }
  ): Promise<Note> {
    if (await probeApi()) {
      const token = auth.getToken();
      const res = await fetch(`${API_BASE}/api/notes/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update note');
      return data.note as Note;
    }
    const existing = mockNotes.find((n) => n.id === id);
    if (!existing) throw new Error('Note not found');
    let labels = [...existing.labels];
    if (patch.addLabel && !labels.includes(patch.addLabel)) labels.push(patch.addLabel);
    if (patch.removeLabel) labels = labels.filter((l) => l !== patch.removeLabel);
    return this.update(id, {
      isPinned: patch.isPinned,
      isArchived: patch.isArchived,
      color: patch.color,
      labels,
    });
  },

  async remove(id: string): Promise<void> {
    if (await probeApi()) {
      const token = auth.getToken();
      const res = await fetch(`${API_BASE}/api/notes/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not delete note');
      }
      return;
    }
    const next = mockStore.notes.filter((n) => n.id !== id);
    mockNotes.All = next;
  },

  async labels(): Promise<string[]> {
    if (await probeApi()) {
      const token = auth.getToken();
      const res = await fetch(`${API_BASE}/api/notes/labels`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) return [];
      return data.labels as string[];
    }
    const u = await ensureMockUser();
    const set = new Set<string>();
    mockNotes
      .filter((n) => n.userId === u.id)
      .forEach((n) => n.labels.forEach((l) => set.add(l)));
    return [...set].sort();
  },
};
