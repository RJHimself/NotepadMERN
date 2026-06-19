import { useEffect, useRef, useState } from 'react';
import { Pin, Archive, Palette, Trash2, Check, X, Plus, ArchiveRestore } from 'lucide-react';
import { type Note, notesApi } from './api';
import { NOTE_COLORS, textColorFor } from './colors';

type Props = {
  note: Note;
  archived: boolean;
  onChange: (n: Note) => void;
  onDelete: (id: string) => void;
};

export function NoteCard({ note, archived, onChange, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ title: note.title, content: note.content, labels: note.labels, color: note.color });
  const [labelInput, setLabelInput] = useState('');
  const [showColors, setShowColors] = useState(false);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const startEdit = () => {
    setDraft({ title: note.title, content: note.content, labels: [...note.labels], color: note.color });
    setEditing(true);
    setShowColors(false);
    setLabelInput('');
  };

  const cancelEdit = () => {
    setEditing(false);
    setLabelInput('');
    setShowColors(false);
  };

  const saveEdit = async () => {
    setSaving(true);
    try {
      const updated = await notesApi.update(note.id, {
        title: draft.title.trim(),
        content: draft.content.trim(),
        labels: draft.labels,
        color: draft.color,
      });
      onChange(updated);
      setEditing(false);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const addLabel = () => {
    const v = labelInput.trim();
    if (v && !draft.labels.includes(v)) setDraft((d) => ({ ...d, labels: [...d.labels, v] }));
    setLabelInput('');
  };

  const togglePin = async () => {
    try {
      const updated = await notesApi.patch(note.id, { isPinned: !note.isPinned });
      onChange(updated);
    } catch {}
  };

  const toggleArchive = async () => {
    try {
      const updated = await notesApi.patch(note.id, { isArchived: !note.isArchived });
      onChange(updated);
    } catch {}
  };

  const setColor = async (color: string) => {
    if (editing) {
      setDraft((d) => ({ ...d, color }));
    } else {
      try {
        const updated = await notesApi.patch(note.id, { color });
        onChange(updated);
      } catch {}
    }
  };

  const removeLabel = async (label: string) => {
    if (editing) {
      setDraft((d) => ({ ...d, labels: d.labels.filter((l) => l !== label) }));
      return;
    }
    try {
      const updated = await notesApi.patch(note.id, { removeLabel: label });
      onChange(updated);
    } catch {}
  };

  const remove = async () => {
    try {
      await notesApi.remove(note.id);
      onDelete(note.id);
    } catch {}
  };

  const bg = editing ? draft.color : note.color;
  const shownLabels = editing ? draft.labels : note.labels;

  return (
    <div
      className="rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow p-4 group animate-fade-in"
      style={{ background: bg, color: textColorFor(bg) }}
    >
      {editing ? (
        <>
          <input
            value={draft.title}
            onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
            className="w-full bg-transparent font-medium outline-none placeholder:text-gray-500 mb-1"
            placeholder="Title"
          />
          <textarea
            ref={inputRef}
            value={draft.content}
            onChange={(e) => setDraft((d) => ({ ...d, content: e.target.value }))}
            className="w-full bg-transparent text-sm outline-none resize-none placeholder:text-gray-500"
            rows={Math.min(10, Math.max(2, draft.content.split('\n').length))}
            placeholder="Take a note…"
          />
        </>
      ) : (
        <>
          <div className="flex items-start gap-2">
            {note.title && (
              <h3 className="flex-1 font-medium break-words whitespace-pre-wrap">{note.title}</h3>
            )}
            <button
              onClick={togglePin}
              className={`p-1 rounded-full transition shrink-0 ${note.isPinned ? 'text-yellow-600' : 'text-gray-500 hover:bg-black/5'}`}
              title={note.isPinned ? 'Unpin' : 'Pin'}
            >
              <Pin size={16} className={note.isPinned ? 'fill-current' : ''} />
            </button>
          </div>
          {note.content && (
            <p
              className="text-sm whitespace-pre-wrap break-words mt-1 cursor-text"
              onClick={startEdit}
            >
              {note.content}
            </p>
          )}
        </>
      )}

      {shownLabels.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {shownLabels.map((l) => (
            <span
              key={l}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-black/10"
            >
              {l}
              {editing && (
                <button
                  onClick={() => removeLabel(l)}
                  className="opacity-60 hover:opacity-100"
                  title="Remove label"
                >
                  <X size={10} />
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      {/* Action bar */}
      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition relative">
          {!editing && (
            <>
              <button
                onClick={togglePin}
                className="p-1.5 rounded-full text-gray-500 hover:bg-black/5 transition"
              >
                <Pin size={16} className={note.isPinned ? 'fill-current text-yellow-600' : ''} />
              </button>
              <button
                onClick={toggleArchive}
                className="p-1.5 rounded-full text-gray-500 hover:bg-black/5 transition"
                title={archived ? 'Unarchive' : 'Archive'}
              >
                {archived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
              </button>
              <button
                onClick={() => setShowColors((s) => !s)}
                className="p-1.5 rounded-full text-gray-500 hover:bg-black/5 transition"
              >
                <Palette size={16} />
              </button>
              <button
                onClick={remove}
                className="p-1.5 rounded-full text-gray-500 hover:bg-red-50 hover:text-red-600 transition"
              >
                <Trash2 size={16} />
              </button>
            </>
          )}

          {showColors && (
            <div className="absolute bottom-8 left-0 z-10 p-2 bg-white rounded-xl shadow-xl border border-gray-100 flex gap-1.5 animate-scale-in">
              {NOTE_COLORS.map((c) => (
                <button
                  key={c.name}
                  onClick={() => { setColor(c.bg); setShowColors(false); }}
                  className={`w-6 h-6 rounded-full ${c.chip} flex items-center justify-center`}
                >
                  {(editing ? draft.color === c.bg : note.color === c.bg) && (
                    <Check size={12} className="text-gray-700" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {editing ? (
          <div className="flex items-center gap-1">
            <input
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addLabel();
                }
              }}
              placeholder="Add label"
              className="w-20 text-xs bg-transparent outline-none placeholder:text-gray-500"
            />
            {labelInput.trim() && (
              <button onClick={addLabel} className="text-gray-500 hover:text-gray-700">
                <Plus size={14} />
              </button>
            )}
            <button
              onClick={cancelEdit}
              className="px-3 py-1 rounded-full text-xs hover:bg-black/5 transition"
            >
              <X size={14} />
            </button>
            <button
              onClick={saveEdit}
              disabled={saving}
              className="px-3 py-1 rounded-full text-xs bg-black/10 hover:bg-black/15 transition disabled:opacity-50 inline-flex items-center gap-1"
            >
              <Check size={14} />
            </button>
          </div>
        ) : (
          <button
            onClick={startEdit}
            className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 opacity-0 group-hover:opacity-100 transition"
          >
            Edit
          </button>
        )}
      </div>
    </div>
  );
}
