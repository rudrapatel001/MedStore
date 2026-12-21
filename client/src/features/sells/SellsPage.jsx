import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingCart,
  Plus,
  Search,
  Trash2,
  AlertTriangle,
  IndianRupee,
  TrendingUp,
  Package,
} from 'lucide-react';
import { fetchMedicines } from '../medicine/medicineApi';
import { fetchSells, createSell, deleteSell } from './sellsApi';

const PAYMENT_MODES = ['CASH', 'UPI', 'CARD', 'CREDIT'];

function isExpired(expiryDateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [year, month, day] = String(expiryDateStr)
    .slice(0, 10)
    .split('-')
    .map(Number);
  const expiry = new Date(year, month - 1, day);
  return expiry < today;
}

function formatDate(dateStr) {
  const [year, month, day] = String(dateStr)
    .slice(0, 10)
    .split('-')
    .map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateTime(dateStr) {
  return new Date(dateStr).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isToday(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export default function SellsPage() {
  const [medicines, setMedicines] = useState([]);
  const [sells, setSells] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Record sale form state
  const [medicineId, setMedicineId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [paymentMode, setPaymentMode] = useState('CASH');
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState('');

  useEffect(() => {
    loadInitialData();
  }, []);

  async function loadInitialData() {
    setLoading(true);
    setError('');
    try {
      const [medsRes, sellsRes] = await Promise.all([
        fetchMedicines(),
        fetchSells(),
      ]);
      setMedicines(medsRes.medicines);
      setSells(sellsRes.sells);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const inStockMedicines = useMemo(
    () => medicines.filter((m) => m.quantity > 0),
    [medicines]
  );

  const selectedMedicine = useMemo(
    () => medicines.find((m) => m.id === medicineId) || null,
    [medicines, medicineId]
  );

  function handleSelectMedicine(id) {
    setMedicineId(id);
    const found = medicines.find((m) => m.id === id);
    if (found) {
      setUnitPrice(String(Number(found.mrp)));
      setQuantity('1');
    } else {
      setUnitPrice('');
    }
  }

  const previewTotal = useMemo(() => {
    const q = Number(quantity) || 0;
    const p = Number(unitPrice) || 0;
    return q * p;
  }, [quantity, unitPrice]);

  const previewProfit = useMemo(() => {
    if (!selectedMedicine) return 0;
    const q = Number(quantity) || 0;
    const p = Number(unitPrice) || 0;
    const buy = Number(selectedMedicine.purchasePrice) || 0;
    return (p - buy) * q;
  }, [selectedMedicine, quantity, unitPrice]);

  async function handleRecordSale(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await createSell({
        medicineId,
        quantity: Number(quantity),
        unitPrice: unitPrice === '' ? undefined : Number(unitPrice),
        paymentMode,
        customerName,
        notes,
      });

      setSells((prev) => [res.sell, ...prev]);
      setMedicines((prev) =>
        prev.map((m) =>
          m.id === medicineId
            ? { ...m, quantity: res.remainingQuantity }
            : m
        )
      );

      // Reset form
      setMedicineId('');
      setQuantity('1');
      setUnitPrice('');
      setCustomerName('');
      setNotes('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancelSale(sell) {
    const confirmed = window.confirm(
      `Cancel sale of ${sell.quantity} × "${sell.medicineName}"? Stock will be restored automatically.`
    );
    if (!confirmed) return;

    setError('');
    try {
      const res = await deleteSell(sell.id);
      setSells((prev) => prev.filter((s) => s.id !== sell.id));

      if (res.restoredMedicineId) {
        setMedicines((prev) =>
          prev.map((m) =>
            m.id === res.restoredMedicineId
              ? { ...m, quantity: m.quantity + res.restoredQuantity }
              : m
          )
        );
      }
    } catch (err) {
      setError(err.message);
    }
  }

  const todayStats = useMemo(() => {
    const todaySells = sells.filter((s) => isToday(s.soldAt));
    return todaySells.reduce(
      (acc, s) => ({
        revenue: acc.revenue + Number(s.totalAmount),
        profit: acc.profit + Number(s.profit),
        units: acc.units + s.quantity,
      }),
      { revenue: 0, profit: 0, units: 0 }
    );
  }, [sells]);

  const filteredSells = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sells.filter((sell) => {
      if (filterMode && sell.paymentMode !== filterMode) return false;
      if (q) {
        const haystack = [
          sell.medicineName,
          sell.companyName,
          sell.batchNumber || '',
          sell.customerName || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [sells, search, filterMode]);

  const selectedIsExpired = selectedMedicine
    ? isExpired(selectedMedicine.expiryDate)
    : false;

  return (
    <div className="space-y-5">
      {/* Today's Quick Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Today&apos;s Sales</p>
            <p className="text-lg font-bold text-slate-900">
              ₹{todayStats.revenue.toFixed(2)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Today&apos;s Profit</p>
            <p
              className={`text-lg font-bold ${
                todayStats.profit < 0 ? 'text-red-600' : 'text-slate-900'
              }`}
            >
              ₹{todayStats.profit.toFixed(2)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Units Sold Today</p>
            <p className="text-lg font-bold text-slate-900">{todayStats.units}</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Record a Sale Form */}
      <section className="bg-white rounded-xl border border-slate-200 p-5">
        <h2 className="text-base font-semibold text-slate-900">Record a Sale</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Selecting a medicine automatically deducts quantity from stock (earliest expiry listed first).
        </p>

        {inStockMedicines.length === 0 && !loading ? (
          <p className="mt-4 text-sm text-slate-600">
            No medicines currently in stock.{' '}
            <Link
              to="/app/medicine"
              className="text-emerald-700 font-medium hover:underline"
            >
              Add medicine stock first
            </Link>
            .
          </p>
        ) : (
          <form
            onSubmit={handleRecordSale}
            className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Select Medicine *
              </label>
              <select
                required
                value={medicineId}
                onChange={(e) => handleSelectMedicine(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">-- Choose an in-stock medicine --</option>
                {inStockMedicines.map((med) => (
                  <option key={med.id} value={med.id}>
                    {isExpired(med.expiryDate) ? '[EXPIRED] ' : ''}
                    {med.name} ({med.companyName})
                    {med.batchNumber ? ` • Batch ${med.batchNumber}` : ''} — Exp:{' '}
                    {formatDate(med.expiryDate)} — Stock: {med.quantity} — MRP: ₹
                    {Number(med.mrp).toFixed(2)}
                  </option>
                ))}
              </select>

              {selectedIsExpired && (
                <div className="mt-2 flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    Warning: This batch expired on{' '}
                    {formatDate(selectedMedicine.expiryDate)}. Double-check before selling!
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Quantity Sold *{' '}
                {selectedMedicine && (
                  <span className="text-slate-400 font-normal">
                    (Max: {selectedMedicine.quantity})
                  </span>
                )}
              </label>
              <input
                type="number"
                min="1"
                max={selectedMedicine?.quantity || undefined}
                step="1"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Selling Price / Unit (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                placeholder="Auto-fills MRP"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Payment Mode
              </label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {PAYMENT_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {mode}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Customer Name (Optional)
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Walk-in customer"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Notes (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. 5% discount given"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Live Total Preview & Submit */}
            <div className="sm:col-span-2 lg:col-span-3 pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <span className="text-slate-600">
                  Total:{' '}
                  <strong className="text-slate-900">
                    ₹{previewTotal.toFixed(2)}
                  </strong>
                </span>
                {selectedMedicine && (
                  <span className="text-slate-600">
                    Est. Profit:{' '}
                    <strong
                      className={
                        previewProfit < 0 ? 'text-red-600' : 'text-emerald-700'
                      }
                    >
                      ₹{previewProfit.toFixed(2)}
                    </strong>
                  </span>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting || !medicineId}
                className="inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{submitting ? 'Recording...' : 'Record Sale'}</span>
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Search & Filter History */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by medicine, company, batch, or customer..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <select
          value={filterMode}
          onChange={(e) => setFilterMode(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="">All Payment Modes</option>
          {PAYMENT_MODES.map((mode) => (
            <option key={mode} value={mode}>
              {mode}
            </option>
          ))}
        </select>
      </div>

      {/* Sales History List */}
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Loading sales history...
        </div>
      ) : filteredSells.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
          <ShoppingCart className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700">
            {sells.length === 0
              ? 'No sales recorded yet'
              : 'No sales match your filter'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {sells.length === 0
              ? 'Record your first sale above and watch your stock update automatically.'
              : 'Try clearing your search or payment filter.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Medicine</th>
                  <th className="py-3 px-4">Customer / Mode</th>
                  <th className="py-3 px-4 text-right">Qty × Rate</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Profit</th>
                  <th className="py-3 px-4 text-right">Cancel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSells.map((sell) => (
                  <tr key={sell.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {formatDateTime(sell.soldAt)}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">
                        {sell.medicineName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {sell.companyName}
                        {sell.batchNumber ? ` • Batch: ${sell.batchNumber}` : ''}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-slate-800 text-xs">
                        {sell.customerName || 'Walk-in'}
                      </p>
                      <span className="inline-block mt-0.5 bg-slate-100 text-slate-700 text-[11px] font-medium px-2 py-0.5 rounded-full">
                        {sell.paymentMode}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-700 whitespace-nowrap">
                      {sell.quantity} × ₹{Number(sell.unitPrice).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-slate-900 whitespace-nowrap">
                      ₹{Number(sell.totalAmount).toFixed(2)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-medium whitespace-nowrap ${
                        Number(sell.profit) < 0
                          ? 'text-red-600'
                          : 'text-emerald-700'
                      }`}
                    >
                      ₹{Number(sell.profit).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleCancelSale(sell)}
                        className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                        title="Cancel sale and restore stock"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filteredSells.map((sell) => (
              <div
                key={sell.id}
                className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-900">
                      {sell.medicineName}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {formatDateTime(sell.soldAt)} • {sell.paymentMode}
                    </p>
                  </div>
                  <p className="font-bold text-slate-900">
                    ₹{Number(sell.totalAmount).toFixed(2)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-xs text-slate-600">
                  <div>
                    <span className="text-slate-400">Qty:</span> {sell.quantity} × ₹
                    {Number(sell.unitPrice).toFixed(2)}
                  </div>
                  <div>
                    <span className="text-slate-400">Profit:</span>{' '}
                    <span
                      className={
                        Number(sell.profit) < 0
                          ? 'text-red-600 font-medium'
                          : 'text-emerald-700 font-medium'
                      }
                    >
                      ₹{Number(sell.profit).toFixed(2)}
                    </span>
                  </div>
                  {sell.customerName && (
                    <div className="col-span-2">
                      <span className="text-slate-400">Customer:</span>{' '}
                      {sell.customerName}
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleCancelSale(sell)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-red-600 px-2.5 py-1 rounded hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Cancel &amp; Restore Stock</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}