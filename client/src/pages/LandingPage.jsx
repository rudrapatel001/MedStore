import { Link } from 'react-router-dom';
import { Pill, Bell, Layers, TrendingUp } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top bar */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xl text-emerald-700">
            <Pill className="w-6 h-6" />
            <span>MedStore</span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-sm font-medium text-slate-600 hover:text-slate-900 px-3 py-2"
            >
              Log in
            </Link>
            <Link
              to="/signup"
              className="text-sm font-semibold bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition"
            >
              Portal
            </Link>
          </div>
        </div>
      </header>

      {/* Hero section */}
      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <div className="max-w-2xl">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900">
            Simple stock management built for medical stores.
          </h1>
          <p className="mt-5 text-lg text-slate-600">
            Track every medicine batch, agency supplier, MRP, purchase rate, shelf location, and
            expiry alert from your desktop or phone.
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              to="/signup"
              className="bg-emerald-600 text-white font-semibold px-6 py-3 rounded-lg hover:bg-emerald-700 transition"
            >
              Open Portal
            </Link>
            <Link
              to="/login"
              className="bg-white text-slate-700 font-semibold px-6 py-3 rounded-lg border border-slate-300 hover:bg-slate-100 transition"
            >
              Sign In to Store
            </Link>
          </div>
        </div>

        {/* Feature highlights */}
        <div className="mt-16 grid gap-6 sm:grid-cols-3">
          <div className="bg-white p-6 rounded-xl border border-slate-200">
            <Bell className="w-6 h-6 text-emerald-600 mb-3" />
            <h2 className="font-semibold text-lg">Expiry Alerts</h2>
            <p className="mt-1 text-sm text-slate-600">
              Catch medicines nearing expiry before your agency return window closes.
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200">
            <Layers className="w-6 h-6 text-emerald-600 mb-3" />
            <h2 className="font-semibold text-lg">Shelf &amp; Batch Tracking</h2>
            <p className="mt-1 text-sm text-slate-600">
              Know exact quantities, batch numbers, agencies, and which shelf each medicine sits on.
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200">
            <TrendingUp className="w-6 h-6 text-emerald-600 mb-3" />
            <h2 className="font-semibold text-lg">Sells &amp; Expenses</h2>
            <p className="mt-1 text-sm text-slate-600">
              Update stock as you sell and keep daily store expenses organized in one place.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}