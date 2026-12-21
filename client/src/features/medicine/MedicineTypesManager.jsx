import { useState } from 'react';
import { Tag, Plus, X } from 'lucide-react';

export default function MedicineTypesManager({ types, onAddType, onDeleteType }) {
  const [newType, setNewType] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleAdd(e) {
    e.preventDefault();
    if (!newType.trim()) return;

    setError('');
    setSubmitting(true);
    try {
      await onAddType(newType.trim());
      setNewType('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(type) {
    const confirmed = window.confirm(
      `Delete tag "${type.name}"? Medicines using this tag will stay in your inventory as untagged.`
    );
    if (!confirmed) return;

    setError('');
    try {
      await onDeleteType(type.id);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Tag className="w-4 h-4 text-emerald-600" />
        <h3 className="text-sm font-semibold text-slate-900">
          Manage Medicine Types / Tags
        </h3>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={newType}
          onChange={(e) => setNewType(e.target.value)}
          placeholder="Add custom type (e.g. Baby Care, Ayurvedic)"
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white text-sm font-medium px-4 py-2 rounded-lg transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{submitting ? 'Adding...' : 'Add Type'}</span>
        </button>
      </form>

      {types.length === 0 ? (
        <p className="text-xs text-slate-500">
          No medicine types yet. Add your first tag above.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {types.map((type) => (
            <span
              key={type.id}
              className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 text-xs font-medium pl-3 pr-2 py-1.5 rounded-full"
            >
              <span>{type.name}</span>
              <button
                type="button"
                onClick={() => handleDelete(type)}
                className="p-0.5 rounded-full text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                title={`Delete ${type.name}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}