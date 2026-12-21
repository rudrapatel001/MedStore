import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Layers,
  Plus,
  Search,
  Tag,
  Pencil,
  Trash2,
  X,
  Pill,
} from 'lucide-react';
import {
  fetchMedicineTypes,
  createMedicineType,
  deleteMedicineType,
  fetchMedicines,
} from '../medicine/medicineApi';
import MedicineTypesManager from '../medicine/MedicineTypesManager';
import TypeMultiSelect from './TypeMultiSelect';
import {
  fetchShelves,
  createShelf,
  updateShelf,
  deleteShelf,
  addMedicineToShelf,
  removeMedicineFromShelf,
} from './shelfApi';

const EMPTY_FORM = {
  name: '',
  description: '',
  typeIds: [],
};

export default function ShelfPage() {
  const [shelves, setShelves] = useState([]);
  const [types, setTypes] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Panels
  const [showForm, setShowForm] = useState(false);
  const [showTypesManager, setShowTypesManager] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Add / Edit shelf form
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  // Search & filter
  const [search, setSearch] = useState('');
  const [filterTypeId, setFilterTypeId] = useState('');

  // Per-shelf "add medicine" picker state
  const [selectedMedicineByShelf, setSelectedMedicineByShelf] = useState({});
  const [busyShelfId, setBusyShelfId] = useState(null);

  useEffect(() => {
    loadInitialData();
  }, []);

  async function loadInitialData() {
    setLoading(true);
    setError('');
    try {
      const [shelvesRes, typesRes, medsRes] = await Promise.all([
        fetchShelves(),
        fetchMedicineTypes(),
        fetchMedicines(),
      ]);
      setShelves(shelvesRes.shelves);
      setTypes(typesRes.types);
      setMedicines(medsRes.medicines);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddType(name) {
    const res = await createMedicineType(name);
    setTypes((prev) =>
      [...prev, res.type].sort((a, b) => a.name.localeCompare(b.name))
    );
  }

  async function handleDeleteType(typeId) {
    await deleteMedicineType(typeId);
    setTypes((prev) => prev.filter((t) => t.id !== typeId));
    setShelves((prev) =>
      prev.map((shelf) => ({
        ...shelf,
        types: shelf.types.filter((t) => t.id !== typeId),
      }))
    );
    setForm((prev) => ({
      ...prev,
      typeIds: prev.typeIds.filter((id) => id !== typeId),
    }));
    if (filterTypeId === typeId) setFilterTypeId('');
  }

  function openAddForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setShowForm(true);
  }

  function openEditForm(shelf) {
    setEditingId(shelf.id);
    setForm({
      name: shelf.name,
      description: shelf.description || '',
      typeIds: shelf.types.map((t) => t.id),
    });
    setError('');
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmitShelf(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (editingId) {
        const res = await updateShelf(editingId, form);
        setShelves((prev) =>
          prev
            .map((s) => (s.id === editingId ? res.shelf : s))
            .sort((a, b) => a.name.localeCompare(b.name))
        );
      } else {
        const res = await createShelf(form);
        setShelves((prev) =>
          [...prev, res.shelf].sort((a, b) => a.name.localeCompare(b.name))
        );
      }
      closeForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteShelf(shelf) {
    const confirmed = window.confirm(
      `Delete shelf "${shelf.name}"? Medicines placed on this shelf will stay safe in your Medicine inventory.`
    );
    if (!confirmed) return;

    setError('');
    try {
      await deleteShelf(shelf.id);
      setShelves((prev) => prev.filter((s) => s.id !== shelf.id));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddMedicineToShelf(shelfId) {
    const medicineId = selectedMedicineByShelf[shelfId];
    if (!medicineId) return;

    setError('');
    setBusyShelfId(shelfId);
    try {
      const res = await addMedicineToShelf(shelfId, medicineId);
      setShelves((prev) =>
        prev.map((s) => (s.id === shelfId ? res.shelf : s))
      );
      setSelectedMedicineByShelf((prev) => ({ ...prev, [shelfId]: '' }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyShelfId(null);
    }
  }

  async function handleRemoveMedicine(shelfId, medicineId) {
    setError('');
    setBusyShelfId(shelfId);
    try {
      const res = await removeMedicineFromShelf(shelfId, medicineId);
      setShelves((prev) =>
        prev.map((s) => (s.id === shelfId ? res.shelf : s))
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyShelfId(null);
    }
  }

  const filteredShelves = useMemo(() => {
    const q = search.trim().toLowerCase();

    return shelves.filter((shelf) => {
      if (filterTypeId && !shelf.types.some((t) => t.id === filterTypeId)) {
        return false;
      }

      if (q) {
        const haystack = [
          shelf.name,
          shelf.description || '',
          ...shelf.types.map((t) => t.name),
          ...shelf.medicines.map((m) => `${m.name} ${m.companyName}`),
        ]
          .join(' ')
          .toLowerCase();

        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [shelves, search, filterTypeId]);

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Shelves ({shelves.length})
          </h2>
          <p className="text-xs text-slate-500">
            Create shelves (e.g. A, B, C per category), tag medicine types, and place medicines.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowTypesManager((prev) => !prev)}
            className="inline-flex items-center gap-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-medium px-3.5 py-2 rounded-lg transition cursor-pointer"
          >
            <Tag className="w-4 h-4" />
            <span>Manage Tags</span>
          </button>

          <button
            type="button"
            onClick={showForm ? closeForm : openAddForm}
            className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition cursor-pointer"
          >
            {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{showForm ? 'Close Form' : 'Add Shelf'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Collapsible Tag Manager */}
      {showTypesManager && (
        <MedicineTypesManager
          types={types}
          onAddType={handleAddType}
          onDeleteType={handleDeleteType}
        />
      )}

      {/* Add / Edit Shelf Form */}
      {showForm && (
        <section className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-base font-semibold text-slate-900 mb-4">
            {editingId ? 'Edit Shelf' : 'Create New Shelf'}
          </h3>

          <form onSubmit={handleSubmitShelf} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Shelf Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. A, B, C, or Fridge"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Medicine Types on This Shelf (Multi-Select)
              </label>
              <TypeMultiSelect
                types={types}
                selectedIds={form.typeIds}
                onChange={(typeIds) => setForm((prev) => ({ ...prev, typeIds }))}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Notes (Optional)
              </label>
              <input
                type="text"
                value={form.description}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder="e.g. Left wall, top row"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={closeForm}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white text-sm font-semibold px-5 py-2 rounded-lg transition cursor-pointer"
              >
                {submitting
                  ? 'Saving...'
                  : editingId
                  ? 'Update Shelf'
                  : 'Create Shelf'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shelf name, tag, or find which shelf holds a medicine..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <select
          value={filterTypeId}
          onChange={(e) => setFilterTypeId(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="">All Shelf Types</option>
          {types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      {/* Shelves Grid */}
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Loading shelves...
        </div>
      ) : filteredShelves.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
          <Layers className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700">
            {shelves.length === 0
              ? 'No shelves created yet'
              : 'No shelves match your search'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {shelves.length === 0
              ? 'Click "Add Shelf" above to create your first alphabet or category shelf.'
              : 'Try clearing your search or type filter.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredShelves.map((shelf) => {
            const shelfTypeIds = new Set(shelf.types.map((t) => t.id));
            const existingMedIds = new Set(shelf.medicines.map((m) => m.id));
            const availableMeds = medicines.filter((m) => !existingMedIds.has(m.id));

            const matchingMeds =
              shelfTypeIds.size > 0
                ? availableMeds.filter((m) => m.typeId && shelfTypeIds.has(m.typeId))
                : [];
            const otherMeds =
              shelfTypeIds.size > 0
                ? availableMeds.filter((m) => !m.typeId || !shelfTypeIds.has(m.typeId))
                : availableMeds;

            const isBusy = busyShelfId === shelf.id;

            return (
              <div
                key={shelf.id}
                className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col gap-4"
              >
                {/* Shelf Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-sm flex items-center justify-center shrink-0">
                        {shelf.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-slate-900 truncate">
                          Shelf: {shelf.name}
                        </h3>
                        {shelf.description && (
                          <p className="text-xs text-slate-500 truncate">
                            {shelf.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Multi-type tags */}
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {shelf.types.length > 0 ? (
                        shelf.types.map((t) => (
                          <span
                            key={t.id}
                            className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium px-2.5 py-0.5 rounded-full"
                          >
                            {t.name}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-slate-400">No types tagged</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditForm(shelf)}
                      className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-slate-100 rounded cursor-pointer"
                      title="Edit shelf"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteShelf(shelf)}
                      className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                      title="Delete shelf"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Medicines inside this shelf */}
                <div className="border-t border-slate-100 pt-3 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                    <span>Medicines on this shelf ({shelf.medicines.length})</span>
                  </div>

                  {shelf.medicines.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">
                      No medicines placed on this shelf yet.
                    </p>
                  ) : (
                    <ul className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {shelf.medicines.map((med) => (
                        <li
                          key={med.id}
                          className="flex items-center justify-between gap-2 bg-slate-50 rounded-lg px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-slate-800 truncate flex items-center gap-1.5">
                              <Pill className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span className="truncate">{med.name}</span>
                            </p>
                            <p className="text-slate-500 truncate pl-5">
                              {med.companyName} • Qty: {med.quantity}
                              {med.type ? ` • ${med.type.name}` : ''}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRemoveMedicine(shelf.id, med.id)}
                            className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded shrink-0 cursor-pointer"
                            title="Remove from this shelf"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Add Medicine Picker */}
                  {medicines.length === 0 ? (
                    <p className="text-xs text-slate-500 pt-1">
                      No medicines in inventory yet.{' '}
                      <Link
                        to="/app/medicine"
                        className="text-emerald-700 font-medium hover:underline"
                      >
                        Add medicines first
                      </Link>
                      .
                    </p>
                  ) : availableMeds.length === 0 ? (
                    <p className="text-xs text-slate-400 pt-1">
                      All medicines from your inventory are already on this shelf.
                    </p>
                  ) : (
                    <div className="flex gap-2 pt-1">
                      <select
                        value={selectedMedicineByShelf[shelf.id] || ''}
                        onChange={(e) =>
                          setSelectedMedicineByShelf((prev) => ({
                            ...prev,
                            [shelf.id]: e.target.value,
                          }))
                        }
                        className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="">-- Select medicine to place here --</option>
                        {matchingMeds.length > 0 ? (
                          <>
                            <optgroup label="Matching Shelf Types">
                              {matchingMeds.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.name} ({m.companyName}) — Qty: {m.quantity}
                                </option>
                              ))}
                            </optgroup>
                            {otherMeds.length > 0 && (
                              <optgroup label="Other Medicines">
                                {otherMeds.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.name} ({m.companyName}) — Qty: {m.quantity}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                          </>
                        ) : (
                          availableMeds.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name} ({m.companyName}) — Qty: {m.quantity}
                            </option>
                          ))
                        )}
                      </select>

                      <button
                        type="button"
                        disabled={isBusy || !selectedMedicineByShelf[shelf.id]}
                        onClick={() => handleAddMedicineToShelf(shelf.id)}
                        className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}