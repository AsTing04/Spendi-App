import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { Plane, PlusCircle, Trash2, Calendar, Eye, EyeOff } from 'lucide-react';

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

export default function PlannedTrips() {
  const [trips, setTrips] = useState([]);
  const [tripExpenses, setTripExpenses] = useState([]);
  const [loading, setLoading] = useState(false);

  // New Trip Form State
  const [tripName, setTripName] = useState('');
  const [durationDays, setDurationDays] = useState('');
  const [budget, setBudget] = useState('');

  // Per-trip Expense Form State: { [tripId]: { title, amount, category } }
  const [expenseForms, setExpenseForms] = useState({});
  // Per-trip Hide Items State: { [tripId]: boolean }
  const [hiddenTrips, setHiddenTrips] = useState({});

  const categories = ['Food', 'Transpo', 'Accommodation', 'Activities', 'Others'];

  useEffect(() => {
    fetchTripsAndExpenses();
  }, []);

  const fetchTripsAndExpenses = async () => {
    const { data: tripsData } = await supabase
      .from('trips')
      .select('*')
      .order('created_at', { ascending: false });

    const { data: expensesData } = await supabase
      .from('trip_expenses')
      .select('*')
      .order('created_at', { ascending: false });

    if (tripsData) setTrips(tripsData);
    if (expensesData) setTripExpenses(expensesData);
  };

  const handleAddTrip = async (e) => {
    e.preventDefault();
    const parsedDays = parseInt(durationDays, 10);
    const parsedBudget = parseFloat(budget);

    if (isNaN(parsedDays) || parsedDays <= 0 || isNaN(parsedBudget) || parsedBudget <= 0) {
      alert('Please enter a valid number of days and a budget greater than ₱0.');
      return;
    }

    setLoading(true);
    const { error } = await supabase.from('trips').insert([
      { name: tripName, duration_days: parsedDays, budget: parsedBudget }
    ]);

    if (error) {
      alert(`Error creating trip: ${error.message}`);
    } else {
      setTripName('');
      setDurationDays('');
      setBudget('');
      fetchTripsAndExpenses();
    }
    setLoading(false);
  };

  const handleDeleteTrip = async (tripId) => {
    if (!window.confirm('Delete this planned trip and all of its expenses?')) return;
    const { error } = await supabase.from('trips').delete().eq('id', tripId);
    if (!error) fetchTripsAndExpenses();
  };

  const updateExpenseForm = (tripId, field, value) => {
    setExpenseForms((prev) => ({
      ...prev,
      [tripId]: {
        title: prev[tripId]?.title || '',
        amount: prev[tripId]?.amount || '',
        category: prev[tripId]?.category || 'Food',
        [field]: value,
      },
    }));
  };

  const handleAddTripExpense = async (e, tripId) => {
    e.preventDefault();
    const form = expenseForms[tripId] || {};
    const parsedAmount = parseFloat(form.amount);

    if (!form.title || isNaN(parsedAmount) || parsedAmount <= 0) {
      alert('Please enter a valid expense title and amount greater than ₱0.');
      return;
    }

    setLoading(true);
    const { error } = await supabase.from('trip_expenses').insert([
      {
        trip_id: tripId,
        title: form.title,
        amount: parsedAmount,
        category: form.category || 'Food',
      },
    ]);

    if (error) {
      alert(`Error adding trip expense: ${error.message}`);
    } else {
      setExpenseForms((prev) => ({
        ...prev,
        [tripId]: { title: '', amount: '', category: form.category || 'Food' },
      }));
      fetchTripsAndExpenses();
    }
    setLoading(false);
  };

  const handleDeleteTripExpense = async (expenseId) => {
    const { error } = await supabase.from('trip_expenses').delete().eq('id', expenseId);
    if (!error) fetchTripsAndExpenses();
  };

  const toggleHideTripItems = (tripId) => {
    setHiddenTrips((prev) => ({ ...prev, [tripId]: !prev[tripId] }));
  };

  return (
    <div className="space-y-6">
      {/* Create Planned Trip Form */}
      <form
        onSubmit={handleAddTrip}
        className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm grid grid-cols-1 sm:grid-cols-5 gap-4 items-end"
      >
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Trip / Plan Name</label>
          <input
            type="text"
            value={tripName}
            onChange={(e) => setTripName(e.target.value)}
            placeholder="e.g. Baguio Getaway"
            className="w-full px-4 py-2 border rounded-xl text-sm dark:bg-slate-900 dark:text-white dark:border-slate-700"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Duration (Days)</label>
          <input
            type="number"
            min="1"
            value={durationDays}
            onChange={(e) => setDurationDays(e.target.value)}
            placeholder="3"
            className="w-full px-4 py-2 border rounded-xl text-sm dark:bg-slate-900 dark:text-white dark:border-slate-700"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Planned Budget (₱)</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            placeholder="10000.00"
            className="w-full px-4 py-2 border rounded-xl text-sm dark:bg-slate-900 dark:text-white dark:border-slate-700"
            required
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2"
        >
          <PlusCircle className="w-4 h-4" /> Add Trip
        </button>
      </form>

      {/* Planned Trips List */}
      {trips.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 text-center text-xs text-slate-400 border border-slate-200 dark:border-slate-700">
          No planned trips yet. Add a trip and set your budget above.
        </div>
      ) : (
        <div className="space-y-6">
          {trips.map((trip) => {
            const items = tripExpenses.filter((e) => e.trip_id === trip.id);
            const totalSpent = items.reduce((sum, e) => sum + Number(e.amount), 0);
            const remainingBalance = Number(trip.budget) - totalSpent;
            const percentUsed = Math.min((totalSpent / Number(trip.budget)) * 100, 100);
            const isOverBudget = remainingBalance < 0;
            const isHidden = !!hiddenTrips[trip.id];
            const form = expenseForms[trip.id] || { title: '', amount: '', category: 'Food' };

            return (
              <div
                key={trip.id}
                className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden"
              >
                {/* Trip Summary Header */}
                <div className="p-6 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700">
                  <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-xl">
                        <Plane className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-800 dark:text-white">{trip.name}</h3>
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" /> {trip.duration_days} {trip.duration_days === 1 ? 'Day' : 'Days'} Plan
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleHideTripItems(trip.id)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                      >
                        {isHidden ? <Eye className="w-3.5 h-3.5 text-indigo-500" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
                        {isHidden ? 'Show Expenses' : 'Hide Expenses'}
                      </button>
                      <button
                        onClick={() => handleDeleteTrip(trip.id)}
                        className="p-2 text-slate-400 hover:text-red-500 transition"
                        title="Delete Trip"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Budget Metrics */}
                  <div className="grid grid-cols-3 gap-3 text-center sm:text-left mb-3">
                    <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                      <span className="text-[11px] uppercase text-slate-400 font-semibold block">Planned Budget</span>
                      <strong className="text-sm sm:text-base text-slate-800 dark:text-white">
                        {formatCurrency(Number(trip.budget))}
                      </strong>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                      <span className="text-[11px] uppercase text-slate-400 font-semibold block">Trip Expenses</span>
                      <strong className="text-sm sm:text-base text-red-600 dark:text-red-400">
                        -{formatCurrency(totalSpent)}
                      </strong>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                      <span className="text-[11px] uppercase text-slate-400 font-semibold block">Remaining Balance</span>
                      <strong className={`text-sm sm:text-base ${isOverBudget ? 'text-red-600' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {formatCurrency(remainingBalance)}
                      </strong>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${isOverBudget ? 'bg-red-500' : 'bg-indigo-600'}`}
                      style={{ width: `${percentUsed}%` }}
                    />
                  </div>
                </div>

                {/* Add Expense to Trip Form */}
                <form
                  onSubmit={(e) => handleAddTripExpense(e, trip.id)}
                  className="p-4 px-6 bg-white dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700/50 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
                >
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      value={form.title}
                      onChange={(e) => updateExpenseForm(trip.id, 'title', e.target.value)}
                      placeholder="Expense item (e.g. Hotel, Bus Ticket)"
                      className="w-full px-3 py-2 border rounded-xl text-xs dark:bg-slate-900 dark:text-white dark:border-slate-700"
                      required
                    />
                  </div>
                  <div>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={form.amount}
                      onChange={(e) => updateExpenseForm(trip.id, 'amount', e.target.value)}
                      placeholder="Amount (₱)"
                      className="w-full px-3 py-2 border rounded-xl text-xs dark:bg-slate-900 dark:text-white dark:border-slate-700"
                      required
                    />
                  </div>
                  <div>
                    <select
                      value={form.category}
                      onChange={(e) => updateExpenseForm(trip.id, 'category', e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-xs dark:bg-slate-900 dark:text-white dark:border-slate-700"
                    >
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1"
                  >
                    <PlusCircle className="w-3.5 h-3.5" /> Add Expense
                  </button>
                </form>

                {/* Trip Expenses List (Collapsible) */}
                {!isHidden && (
                  <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
                    {items.length === 0 ? (
                      <p className="p-4 text-center text-xs text-slate-400">No expenses logged for this trip yet.</p>
                    ) : (
                      items.map((item) => (
                        <div key={item.id} className="p-3.5 px-6 flex items-center justify-between hover:bg-slate-50/50 dark:hover:bg-slate-700/20">
                          <div>
                            <h5 className="text-sm font-semibold text-slate-800 dark:text-white">{item.title}</h5>
                            <span className="text-xs text-slate-400">{item.category} • {new Date(item.created_at).toLocaleDateString()}</span>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
                              -{formatCurrency(Number(item.amount))}
                            </span>
                            <button
                              onClick={() => handleDeleteTripExpense(item.id)}
                              className="text-slate-400 hover:text-red-500 transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
