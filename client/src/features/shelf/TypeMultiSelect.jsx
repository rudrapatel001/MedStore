import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export default function TypeMultiSelect({
  types,
  selectedIds,
  onChange,
  placeholder = 'Select medicine types...',
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  function toggleType(id) {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  }

  const selectedNames = types
    .filter((t) => selectedIds.includes(t.id))
    .map((t) => t.name);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-left focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
      >
        <span
          className={`truncate ${
            selectedNames.length === 0 ? 'text-slate-400' : 'text-slate-900'
          }`}
        >
          {selectedNames.length === 0
            ? placeholder
            : selectedNames.join(', ')}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute z-20 mt-1 w-full max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg p-1.5 space-y-0.5">
          {types.length === 0 ? (
            <p className="px-2.5 py-2 text-xs text-slate-500">
              No tags available. Click "Manage Tags" to create one.
            </p>
          ) : (
            types.map((type) => {
              const checked = selectedIds.includes(type.id);
              return (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => toggleType(type.id)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-md text-sm text-left transition cursor-pointer ${
                    checked
                      ? 'bg-emerald-50 text-emerald-800 font-medium'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="truncate">{type.name}</span>
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      checked
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}