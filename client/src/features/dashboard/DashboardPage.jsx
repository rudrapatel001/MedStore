import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Clock,
  IndianRupee,
  TrendingUp,
  Receipt,
  Package,
  ArrowRight,
  ShoppingCart,
  Pill,
  Layers,
} from 'lucide-react';
import { fetchDashboard } from './dashboardApi';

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

function getDaysLeft(dateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [year, month, day] = String(dateStr)
    .slice(0, 10)
    .split('-')
    .map(Number);
  const expiry = new Date(year, month - 1, day);
  return Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
}

function formatDateTime(dateStr) {
  return new Date(dateStr).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    setLoading(true);
    setError('');
    try {
      const res = await fetchDashboard();
      setDashboard(res.dashboard);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        Loading store overview...
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
        {error || 'Could not load dashboard data.'}
      </div>
    );
  }

  const { store, inventory, finance, expiryAlerts, lowStockItems, recentSells } =
    dashboard;

  const allExpiryAlerts = [
    ...expiryAlerts.expired.map((m) => ({ ...m, isExpired: true })),
    ...expiryAlerts.expiringSoon.map((m) => ({ ...m, isExpired: false })),
  ];

  return (
    <div className="space-y-6">
      {/* Welcome & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{store.name}</h2>
          <p className="text-xs text-slate-500">
            Daily overview • Alerting for medicines expiring within{' '}
            <Link
              to="/app/profile"
              className="text-emerald-700 font-medium hover:underline"
            >
              {store.expiryAlertDays} days
            </Link>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/app/medicine"
            className="inline-flex items-center gap-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3.5 py-2 rounded-lg transition"
          >
            <Pill className="w-4 h-4 text-emerald-600" />
            <span>Add Stock</span>
          </Link>
          <Link
            to="/app/sells"
            className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Record Sale</span>
          </Link>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Today&apos;s Sales</p>
            <IndianRupee className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            ₹{finance.todaySales.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Profit:{' '}
            <span className="font-medium text-emerald-700">
              ₹{finance.todayProfit.toFixed(2)}
            </span>{' '}
            • {finance.todayUnitsSold} units
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">This Month Net</p>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <p
            className={`mt-2 text-2xl font-bold ${
              finance.monthNetCashflow < 0 ? 'text-red-600' : 'text-slate-900'
            }`}
          >
            ₹{finance.monthNetCashflow.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Sales ₹{finance.monthSales.toFixed(0)} − Exp ₹
            {finance.monthExpenses.toFixed(0)}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Total Inventory</p>
            <Package className="w-4 h-4 text-slate-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {inventory.totalMedicines}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {inventory.totalUnits} total units across {inventory.totalShelves} shelves
          </p>
        </div>

        <div
          className={`rounded-xl border p-4 ${
            inventory.expiredCount > 0
              ? 'bg-red-50 border-red-200'
              : inventory.expiringSoonCount > 0
              ? 'bg-amber-50 border-amber-200'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-700">Expiry Alerts</p>
            <AlertTriangle
              className={`w-4 h-4 ${
                inventory.expiredCount > 0
                  ? 'text-red-600'
                  : inventory.expiringSoonCount > 0
                  ? 'text-amber-600'
                  : 'text-emerald-600'
              }`}
            />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {inventory.expiredCount + inventory.expiringSoonCount}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {inventory.expiredCount} expired • {inventory.expiringSoonCount} expiring soon
          </p>
        </div>
      </div>

      {/* Main Alerts & Low Stock Section */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Expiry Alerts Panel */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600" />
              <h3 className="text-base font-semibold text-slate-900">
                Expired &amp; Expiring Soon ({allExpiryAlerts.length})
              </h3>
            </div>
            <Link
              to="/app/medicine"
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {allExpiryAlerts.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              No in-stock medicines are expired or expiring within{' '}
              {store.expiryAlertDays} days.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 max-h-80 overflow-y-auto pr-1">
              {allExpiryAlerts.map((med) => {
                const daysLeft = getDaysLeft(med.expiryDate);
                return (
                  <li
                    key={med.id}
                    className="py-3 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {med.name}{' '}
                        <span className="font-normal text-xs text-slate-500">
                          ({med.companyName})
                        </span>
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Agency: <strong className="text-slate-700">{med.agencyName}</strong>
                        {med.batchNumber ? ` • Batch: ${med.batchNumber}` : ''}
                        {' • '}Qty: {med.quantity}
                      </p>
                      {med.shelves.length > 0 && (
                        <p className="text-[11px] text-emerald-700 mt-0.5 flex items-center gap-1">
                          <Layers className="w-3 h-3 shrink-0" />
                          <span>
                            Shelf: {med.shelves.map((s) => s.name).join(', ')}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full ${
                          med.isExpired
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {med.isExpired
                          ? 'Expired'
                          : daysLeft === 0
                          ? 'Today'
                          : `${daysLeft}d left`}
                      </span>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {formatDate(med.expiryDate)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Low Stock Panel */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-red-600" />
              <h3 className="text-base font-semibold text-slate-900">
                Low / Out of Stock ({inventory.lowStockCount})
              </h3>
            </div>
            <Link
              to="/app/medicine"
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
            >
              <span>Restock</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {lowStockItems.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              All medicines have more than {inventory.lowStockThreshold} units in stock.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 max-h-80 overflow-y-auto pr-1">
              {lowStockItems.map((med) => (
                <li
                  key={med.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {med.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      Agency: {med.agencyName} • {med.companyName}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                      med.quantity === 0
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {med.quantity === 0 ? 'Out of stock' : `${med.quantity} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Bottom Row: Recent Sales + Today's Expenses */}
      <section className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-emerald-600" />
            <h3 className="text-base font-semibold text-slate-900">Recent Sales</h3>
          </div>
          <Link
            to="/app/sells"
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
          >
            <span>All sales</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentSells.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">
            No sales recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentSells.map((sell) => (
              <div
                key={sell.id}
                className="py-2.5 flex items-center justify-between gap-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 truncate">
                    {sell.medicineName}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      × {sell.quantity}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatDateTime(sell.soldAt)} • {sell.paymentMode}
                    {sell.customerName ? ` • ${sell.customerName}` : ''}
                  </p>
                </div>
                <p className="font-semibold text-slate-900 shrink-0">
                  ₹{Number(sell.totalAmount).toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}