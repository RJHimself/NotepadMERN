import { useEffect, useMemo, useState } from 'react';
import {
  Lightbulb, Archive, Tag, Search, Menu, X, LogOut,
} from 'lucide-react';
import { type Note, notesApi } from './api';
import { useAuth } from './auth';
import { NoteCompose } from './NoteCompose';
import { NoteCard } from './NoteCard';

type View = 'notes' | 'archive';
type Toast = { id: number; text: string; kind: 'success' | 'error' } | null;

export function KeepApp() {
  const { user, logout } = useAuth();
  const [view, setView] = useState<View>('notes');
  const [notes, setNotes] = useState<Note[]>([]);
  const [labels, setLabels] = useState<string[]>([]);
  const [activeLabel, setActiveLabel] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<Toast>(null);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 200);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 2400);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const refresh = async () => {
    setLoading(true);
    try {
      const [list, labelList] = await Promise.all([
        notesApi.list({
          archived: view === 'archive',
          label: activeLabel || undefined,
          search: debouncedSearch || undefined,
        }),
        notesApi.labels(),
      ]);
      setNotes(list);
      setLabels(labelList as string[]);
    } catch (err) {
      setToast({ id: Date.now(), text: 'Failed to load notes', kind: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, activeLabel, debouncedSearch]);

  const handleCreate = (note: Note) => {
    if (view === 'archive' || (activeLabel && !note.labels.includes(activeLabel))) {
      setToast({ id: Date.now(), text: 'Note created', kind: 'success' });
      return;
    }
    setNotes((prev) => [note, ...prev.filter((n) => n.id !== note.id)]);
    setToast({ id: Date.now(), text: 'Note created', kind: 'success' });
    if (note.labels.length > 0) {
      notesApi.labels().then((l) => setLabels(l as string[]));
    }
  };

  const handleChange = (note: Note) => {
    setNotes((prev) => {
      const filtered = prev.filter((n) => n.id !== note.id);
      const matchesView = note.isArchived === (view === 'archive');
      const matchesLabel = !activeLabel || note.labels.includes(activeLabel);
      const q = debouncedSearch.toLowerCase();
      const matchesSearch =
        !q ||
        note.title.toLowerCase().includes(q) ||
        note.content.toLowerCase().includes(q) ||
        note.labels.some((l) => l.toLowerCase().includes(q));
      if (matchesView && matchesLabel && matchesSearch) {
        return [note, ...filtered].sort(
          (a, b) =>
            Number(b.isPinned) - Number(a.isPinned) ||
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      }
      return filtered;
    });
    setToast({ id: Date.now(), text: 'Note updated', kind: 'success' });
    notesApi.labels().then((l) => setLabels(l as string[]));
  };

  const handleDelete = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    setToast({ id: Date.now(), text: 'Note deleted', kind: 'success' });
  };

  // Group pinned separately for the notes view.
  const { pinned, others } = useMemo(() => {
    const pinned = notes.filter((n) => n.isPinned);
    const others = notes.filter((n) => !n.isPinned);
    return { pinned, others };
  }, [notes]);

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-100 transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 flex items-center px-4 border-b border-gray-100">
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-2 rounded-full hover:bg-gray-100"
          >
            <X size={20} />
          </button>
          <span className="text-sm font-medium text-gray-700 ml-2">Notes App</span>
        </div>
        <nav className="p-2">
          <SidebarItem
            label="Notes"
            icon={<Lightbulb size={18} />}
            active={view === 'notes' && !activeLabel}
            onClick={() => {
              setView('notes');
              setActiveLabel(null);
              setSidebarOpen(false);
            }}
          />
          <SidebarItem
            label="Archive"
            icon={<Archive size={18} />}
            active={view === 'archive' && !activeLabel}
            onClick={() => {
              setView('archive');
              setActiveLabel(null);
              setSidebarOpen(false);
            }}
          />
        </nav>

        {labels.length > 0 && (
          <>
            <div className="px-4 pt-4 pb-1 text-[11px] uppercase tracking-wide text-gray-400 font-semibold">
              Labels
            </div>
            <nav className="p-2 pt-0">
              {labels.map((l) => (
                <SidebarItem
                  key={l}
                  label={l}
                  icon={<Tag size={16} />}
                  active={activeLabel === l}
                  onClick={() => {
                    setActiveLabel(l);
                    setView('notes');
                    setSidebarOpen(false);
                  }}
                />
              ))}
            </nav>
          </>
        )}
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-4 flex items-center gap-3 border-b border-gray-100 bg-white">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-full hover:bg-gray-100"
          >
            <Menu size={20} />
          </button>
          <div className="flex-1 max-w-xl flex items-center gap-2">
            <Search size={18} className="text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search"
              className="w-full py-2 bg-transparent outline-none text-sm text-gray-700 placeholder:text-gray-400"
            />
            {search && (
              <button onClick={() => setSearch('')} className="text-gray-400 hover:text-gray-600">
                <X size={16} />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-yellow-400 text-gray-900 text-sm font-medium flex items-center justify-center">
              {user?.username?.[0]?.toUpperCase() || 'U'}
            </div>
            <button
              onClick={logout}
              className="hidden sm:inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900 px-3 py-1.5 rounded-full hover:bg-gray-100 transition"
            >
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-6xl mx-auto">
            {view === 'notes' && !activeLabel && (
              <NoteCompose onCreated={handleCreate} />
            )}

            {loading ? (
              <div className="text-center text-gray-400 mt-12 text-sm">Loading notes…</div>
            ) : notes.length === 0 ? (
              <div className="text-center text-gray-400 mt-16">
                <Lightbulb size={48} className="mx-auto mb-3 text-gray-300" />
                <p className="text-sm">
                  {search || activeLabel || view === 'archive'
                    ? 'Nothing here yet.'
                    : 'Your notes will appear here. Create one above.'}
                </p>
              </div>
            ) : view === 'notes' ? (
              <>
                {pinned.length > 0 && (
                  <>
                    <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                      Pinned
                    </h2>
                    <div className="notes-grid mb-6">
                      {pinned.map((n) => (
                        <NoteCard
                          key={n.id}
                          note={n}
                          archived={false}
                          onChange={handleChange}
                          onDelete={handleDelete}
                        />
                      ))}
                    </div>
                  </>
                )}
                {others.length > 0 && (
                  <>
                    {pinned.length > 0 && (
                      <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                        Others
                      </h2>
                    )}
                    <div className="notes-grid">
                      {others.map((n) => (
                        <NoteCard
                          key={n.id}
                          note={n}
                          archived={false}
                          onChange={handleChange}
                          onDelete={handleDelete}
                        />
                      ))}
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="notes-grid">
                {notes.map((n) => (
                  <NoteCard
                    key={n.id}
                    note={n}
                    archived={true}
                    onChange={handleChange}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-slide-up">
          <div
            className={`px-4 py-2 rounded-full text-sm shadow-lg text-white ${
              toast.kind === 'success' ? 'bg-gray-800' : 'bg-red-600'
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}
    </div>
  );
}

function SidebarItem({
  label,
  icon,
  active,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-full text-sm transition ${
        active
          ? 'bg-yellow-100 text-yellow-900 font-medium'
          : 'text-gray-600 hover:bg-gray-100'
      }`}
    >
      {icon}
      <span className="truncate">{label}</span>
    </button>
  );
}
