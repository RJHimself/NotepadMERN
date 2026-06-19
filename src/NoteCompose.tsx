import { useEffect, useRef, useState } from 'react';
import { Pin, Palette, Check, Plus } from 'lucide-react';
import { type Note, notesApi } from './api';
import { NOTE_COLORS, textColorFor } from './colors';

const DEFAULT_FORM = { title: '', content: '', labels: [] as string[], color: '#ffffff', isPinned: false };

export function NoteCompose({ onCreated }: { onCreated: (n: Note) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [labelInput, setLabelInput] = useState('');
  const [showColors, setShowColors] = useState(false);
  const [busy, setBusy] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (expanded) titleRef.current?.focus();
  }, [expanded]);

  const reset = () => {
    setForm(DEFAULT_FORM);
    setLabelInput('');
    setShowColors(false);
    setExpanded(false);
  };

  const submit = async () => {
    if (!form.title.trim() && !form.content.trim()) {
      reset();
      return;
    }
    setBusy(true);
    try {
      const note = await notesApi.create({
        title: form.title.trim(),
        content: form.content.trim(),
        labels: form.labels,
        color: form.color,
        isPinned: form.isPinned,
      });
      onCreated(note);
      reset();
    } catch {
      setBusy(false);
    }
  };

  const addLabel = () => {
    const v = labelInput.trim();
    if (v && !form.labels.includes(v)) {
      setForm((f) => ({ ...f, labels: [...f.labels, v] }));
    }
    setLabelInput('');
  };

  if (!expanded) {
    return (
      <div className="max-w-2xl mx-auto mb-8">
        <button
          onClick={() => setExpanded(true)}
          className="w-full text-left px-5 py-3.5 bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition text-gray-500"
        >
          Take a note…
        </button>
      </div>
    );
  }

  return (
    <div
      className="max-w-2xl mx-auto mb-8 rounded-2xl border border-gray-200 shadow-lg overflow-visible animate-scale-in relative"
      style={{ background: form.color, color: textColorFor(form.color) }}
    >
      <div className="p-4 pb-2">
        <div className="flex items-start gap-2">
          <input
            ref={titleRef}
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="Title"
            className="flex-1 bg-transparent text-base font-medium outline-none placeholder:text-gray-500"
            style={{ color: textColorFor(form.color) }}
          />
          <button
            onClick={() => setForm((f) => ({ ...f, isPinned: !f.isPinned }))}
            className={`p-1.5 rounded-full transition ${form.isPinned ? 'text-yellow-600' : 'text-gray-500 hover:bg-black/5'}`}
            title="Pin"
          >
            <Pin size={18} className={form.isPinned ? 'fill-current' : ''} />
          </button>
        </div>
        <textarea
          value={form.content}
          onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
          placeholder="Take a note…"
          rows={3}
          className="w-full mt-1 bg-transparent text-sm outline-none resize-none placeholder:text-gray-500"
          style={{ color: textColorFor(form.color) }}
        />
      </div>

      {form.labels.length > 0 && (
        <div className="px-4 pb-1 flex flex-wrap gap-1.5">
          {form.labels.map((l) => (
            <span
              key={l}
              className="px-2 py-0.5 rounded-full text-xs bg-black/10"
              style={{ color: textColorFor(form.color) }}
            >
              {l}
            </span>
          ))}
        </div>
      )}

      <div className="px-3 py-2 flex items-center justify-between">
        <div className="relative flex items-center gap-1">
          <button
            onClick={() => setShowColors((s) => !s)}
            className="p-1.5 rounded-full text-gray-500 hover:bg-black/5 transition"
            title="Color"
          >
            <Palette size={18} />
          </button>

          {/* inline label input */}
          <div className="flex items-center gap-1 ml-1">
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
              className="w-24 text-xs bg-transparent outline-none placeholder:text-gray-500"
            />
            {labelInput.trim() && (
              <button onClick={addLabel} className="text-gray-500 hover:text-gray-700">
                <Plus size={14} />
              </button>
            )}
          </div>

          {showColors && (
            <div className="absolute bottom-9 left-0 z-10 p-2 bg-white rounded-xl shadow-xl border border-gray-100 flex gap-1.5 animate-scale-in">
              {NOTE_COLORS.map((c) => (
                <button
                  key={c.name}
                  onClick={() => {
                    setForm((f) => ({ ...f, color: c.bg }));
                    setShowColors(false);
                  }}
                  className={`w-6 h-6 rounded-full ${c.chip} flex items-center justify-center`}
                  title={c.name}
                >
                  {form.color === c.bg && <Check size={12} className="text-gray-700" />}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={submit}
          disabled={busy}
          className="px-4 py-1.5 rounded-full text-xs font-medium bg-black/10 hover:bg-black/15 transition disabled:opacity-50"
          style={{ color: textColorFor(form.color) }}
        >
          {busy ? 'Saving…' : 'Done'}
        </button>
      </div>
    </div>
  );
}
