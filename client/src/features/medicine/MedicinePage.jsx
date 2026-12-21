import { useEffect, useMemo, useState } from 'react';
import {
  Pill,
  Plus,
  Search,
  Tag,
  Pencil,
  Trash2,
  X,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  fetchMedicineTypes,
  createMedicineType,
  deleteMedicineType,
  fetchMedicines,
  createMedicine,
  updateMedicine,
  deleteMedicine,
} from './medicineApi';
import MedicineTypesManager from './MedicineTypesManager';

const EMPTY_FORM = {
  name: '',
  companyName: '',
  agencyName: '',
  batchNumber: '',
  typeId: '',
  expiryDate: '',
  purchasePrice: '',
  mrp: '',
  quantity: '',
  notes: '',
};

function getExpiryInfo(expiryDateStr, alertDays) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const datePart = String(expiryDateStr).slice(0, 10);
  const [year, month, day] = datePart.split('-').map(Number);
  const expiry = new Date(year, month - 1, day);

  const diffDays = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      status: 'expired',
      label: 'Expired',
      badgeClass: 'bg-red-100 text-red-700',
    };
  }
  if (diffDays <= alertDays) {
    return {
      status: 'expiring',
      label: diffDays === 0 ? 'Expires today' : `${diffDays}d left`,
      badgeClass: 'bg-amber-100 text-amber-800',
    };
  }
  return {
    status: 'good',
    label: 'In date',
    badgeClass: 'bg-emerald-100 text-emerald-700',
  };
}

function formatDate(dateStr) {
  const datePart = String(dateStr).slice(0, 10);
  const [year, month, day] = datePart.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function MedicinePage() {
  const { user } = useAuth();
  const alertDays = user?.store?.expiryAlertDays ?? 30;

  const [medicines, setMedicines] = useState([]);
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // UI panels
  const [showForm, setShowForm] = useState(false);
  const [showTypesManager, setShowTypesManager] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Form state
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  // Search & Filters
  const [search, setSearch] = useState('');
  const [filterTypeId, setFilterTypeId] = useState('');
  const [expiryFilter, setExpiryFilter] = useState('all'); // all | expiring | expired

  useEffect(() => {
    loadInitialData();
  }, []);

  async function loadInitialData() {
    setLoading(true);
    setError('');
    try {
      const [typesRes, medsRes] = await Promise.all([
        fetchMedicineTypes(),
        fetchMedicines(),
      ]);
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
    setMedicines((prev) =>
      prev.map((m) =>
        m.typeId === typeId ? { ...m, typeId: null, type: null } : m
      )
    );
    if (filterTypeId === typeId) setFilterTypeId('');
    if (form.typeId === typeId) setForm((prev) => ({ ...prev, typeId: '' }));
  }

  function openAddForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setShowForm(true);
  }

  function openEditForm(med) {
    setEditingId(med.id);
    setForm({
      name: med.name,
      companyName: med.companyName,
      agencyName: med.agencyName,
      batchNumber: med.batchNumber || '',
      typeId: med.typeId || '',
      expiryDate: String(med.expiryDate).slice(0, 10),
      purchasePrice: String(med.purchasePrice),
      mrp: String(med.mrp),
      quantity: String(med.quantity),
      notes: med.notes || '',
    });
    setError('');
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  function handleFieldChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const payload = {
      ...form,
      typeId: form.typeId || null,
    };

    try {
      if (editingId) {
        const res = await updateMedicine(editingId, payload);
        setMedicines((prev) =>
          prev
            .map((m) => (m.id === editingId ? res.medicine : m))
            .sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate))
        );
      } else {
        const res = await createMedicine(payload);
        setMedicines((prev) =>
          [...prev, res.medicine].sort(
            (a, b) => new Date(a.expiryDate) - new Date(b.expiryDate)
          )
        );
      }
      closeForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteMedicine(med) {
    const confirmed = window.confirm(
      `Delete "${med.name}" (${med.companyName}) from inventory?`
    );
    if (!confirmed) return;

    setError('');
    try {
      await deleteMedicine(med.id);
      setMedicines((prev) => prev.filter((m) => m.id !== med.id));
    } catch (err) {
      setError(err.message);
    }
  }

  const filteredMedicines = useMemo(() => {
    const q = search.trim().toLowerCase();

    return medicines.filter((med) => {
      if (filterTypeId && med.typeId !== filterTypeId) return false;

      if (expiryFilter !== 'all') {
        const { status } = getExpiryInfo(med.expiryDate, alertDays);
        if (expiryFilter === 'expired' && status !== 'expired') return false;
        if (expiryFilter === 'expiring' && status !== 'expiring') return false;
      }

      if (q) {
        const haystack = [
          med.name,
          med.companyName,
          med.agencyName,
          med.batchNumber || '',
          med.type?.name || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [medicines, search, filterTypeId, expiryFilter, alertDays]);

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Medicine Stock ({medicines.length})
          </h2>
          <p className="text-xs text-slate-500">
            Sorted by earliest expiry date first. Alert threshold: {alertDays} days.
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
            <span>{showForm ? 'Close Form' : 'Add Medicine'}</span>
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

      {/* Add / Edit Medicine Form */}
      {showForm && (
        <section className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-base font-semibold text-slate-900 mb-4">
            {editingId ? 'Edit Medicine' : 'Add New Medicine Stock'}
          </h3>

          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Medicine Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => handleFieldChange('name', e.target.value)}
                placeholder="e.g. Dolo 650"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Company (Manufacturer) *
              </label>
              <input
                type="text"
                required
                value={form.companyName}
                onChange={(e) => handleFieldChange('companyName', e.target.value)}
                placeholder="e.g. Micro Labs"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Agency / Distributor *
              </label>
              <input
                type="text"
                required
                value={form.agencyName}
                onChange={(e) => handleFieldChange('agencyName', e.target.value)}
                placeholder="e.g. Shreeji Pharma Agency"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Medicine Type / Tag
              </label>
              <select
                value={form.typeId}
                onChange={(e) => handleFieldChange('typeId', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">-- Select Type (Optional) --</option>
                {types.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Batch Number
              </label>
              <input
                type="text"
                value={form.batchNumber}
                onChange={(e) => handleFieldChange('batchNumber', e.target.value)}
                placeholder="e.g. B2409A"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Expiry Date *
              </label>
              <input
                type="date"
                required
                value={form.expiryDate}
                onChange={(e) => handleFieldChange('expiryDate', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Purchase Price (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.purchasePrice}
                onChange={(e) => handleFieldChange('purchasePrice', e.target.value)}
                placeholder="0.00"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                MRP (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.mrp}
                onChange={(e) => handleFieldChange('mrp', e.target.value)}
                placeholder="0.00"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Quantity (Strips / Units) *
              </label>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={form.quantity}
                onChange={(e) => handleFieldChange('quantity', e.target.value)}
                placeholder="e.g. 50"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Notes (Optional)
              </label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => handleFieldChange('notes', e.target.value)}
                placeholder="e.g. 15 tablets per strip, Agency bill #1042"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-end gap-2 pt-2">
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
                  ? 'Update Medicine'
                  : 'Save Medicine'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Search & Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search medicine, company, agency, or batch..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <select
          value={filterTypeId}
          onChange={(e) => setFilterTypeId(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="">All Types</option>
          {types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>

        <select
          value={expiryFilter}
          onChange={(e) => setExpiryFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="all">All Expiry Status</option>
          <option value="expiring">Expiring Soon ({alertDays}d)</option>
          <option value="expired">Expired Only</option>
        </select>
      </div>

      {/* Inventory List */}
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Loading medicines...
        </div>
      ) : filteredMedicines.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
          <Pill className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700">
            {medicines.length === 0
              ? 'No medicines added yet'
              : 'No medicines match your filter'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {medicines.length === 0
              ? 'Click "Add Medicine" above to enter your first stock arrival.'
              : 'Try clearing your search or filter selections.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                  <th className="py-3 px-4">Medicine &amp; Company</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Agency / Batch</th>
                  <th className="py-3 px-4">Expiry</th>
                  <th className="py-3 px-4 text-right">Buy / MRP</th>
                  <th className="py-3 px-4 text-right">Qty</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMedicines.map((med) => {
                  const expiry = getExpiryInfo(med.expiryDate, alertDays);
                  return (
                    <tr key={med.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{med.name}</p>
                        <p className="text-xs text-slate-500">{med.companyName}</p>
                      </td>
                      <td className="py-3 px-4">
                        {med.type ? (
                          <span className="inline-block bg-slate-100 text-slate-700 text-xs font-medium px-2.5 py-0.5 rounded-full">
                            {med.type.name}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-slate-800">{med.agencyName}</p>
                        <p className="text-xs text-slate-500">
                          {med.batchNumber ? `Batch: ${med.batchNumber}` : 'No batch'}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-slate-800">{formatDate(med.expiryDate)}</p>
                        <span
                          className={`inline-flex items-center gap-1 mt-0.5 text-xs font-medium px-2 py-0.5 rounded-full ${expiry.badgeClass}`}
                        >
                          {expiry.status !== 'good' && (
                            <AlertTriangle className="w-3 h-3" />
                          )}
                          {expiry.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <p className="text-xs text-slate-500">
                          Buy: ₹{Number(med.purchasePrice).toFixed(2)}
                        </p>
                        <p className="font-semibold text-slate-900">
                          MRP: ₹{Number(med.mrp).toFixed(2)}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-slate-900">
                        {med.quantity}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditForm(med)}
                          className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-slate-100 rounded cursor-pointer"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMedicine(med)}
                          className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer ml-1"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden space-y-3">
            {filteredMedicines.map((med) => {
              const expiry = getExpiryInfo(med.expiryDate, alertDays);
              return (
                <div
                  key={med.id}
                  className="bg-white rounded-xl border border-slate-200 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-slate-900">{med.name}</h3>
                      <p className="text-xs text-slate-500">{med.companyName}</p>
                    </div>
                    <span
                      className={`text-xs font-medium px-2.5 py-0.5 rounded-full shrink-0 ${expiry.badgeClass}`}
                    >
                      {expiry.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                    <div>
                      <span className="text-slate-400">Agency:</span> {med.agencyName}
                    </div>
                    <div>
                      <span className="text-slate-400">Type:</span>{' '}
                      {med.type?.name || '—'}
                    </div>
                    <div>
                      <span className="text-slate-400">Expiry:</span>{' '}
                      {formatDate(med.expiryDate)}
                    </div>
                    <div>
                      <span className="text-slate-400">Qty:</span>{' '}
                      <span className="font-semibold text-slate-900">
                        {med.quantity}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Buy:</span> ₹
                      {Number(med.purchasePrice).toFixed(2)}
                    </div>
                    <div>
                      <span className="text-slate-400">MRP:</span>{' '}
                      <span className="font-semibold text-slate-900">
                        ₹{Number(med.mrp).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEditForm(med)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-emerald-700 px-2.5 py-1 rounded hover:bg-slate-100"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMedicine(med)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-red-600 px-2.5 py-1 rounded hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}