import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { getSorties } from '../api/sorties';
import { getAircraft } from '../api/aircraft';
import { 
  Plane, Calendar, Clock, AlertTriangle, ShieldCheck, CheckCircle2,
  Users, RefreshCw, Landmark
} from 'lucide-react';
import { Link } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';

export const Dashboard: React.FC = () => {
  const { data: sorties = [], isLoading: sortiesLoading, refetch: refetchSorties } = useQuery({
    queryKey: ['sorties'],
    queryFn: getSorties
  });

  const { data: aircraft = [], isLoading: aircraftLoading, refetch: refetchAircraft } = useQuery({
    queryKey: ['aircraft'],
    queryFn: getAircraft
  });

  const refreshAll = () => {
    refetchSorties();
    refetchAircraft();
  };

  const loading = sortiesLoading || aircraftLoading;

  // Compute stats
  const totalSorties = sorties.length;
  const releasedSorties = sorties.filter(s => s.status === 'RELEASED').length;
  const airborneSorties = sorties.filter(s => s.status === 'AIRBORNE').length;
  const landedSorties = sorties.filter(s => s.status === 'LANDED').length;
  const groundedAircraft = aircraft.filter(a => a.status === 'GROUNDED').length;
  const pendingApprovals = sorties.filter(s => s.status === 'TRAINING_SUBMITTED').length;
  const delayedSorties = sorties.filter(s => s.delay_minutes > 0).length;

  const liveSorties = sorties.filter(s => ['RELEASED', 'AIRBORNE'].includes(s.status));

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 text-sm font-medium">Loading Skynet dashboard telemetry...</p>
      </div>
    );
  }

  const kpiCards = [
    {
      title: 'Total Sorties Today',
      value: totalSorties,
      icon: <Calendar className="text-blue-400" size={24} />,
      borderColor: 'border-blue-900/60',
      bgColor: 'bg-blue-950/20',
    },
    {
      title: 'Released Sorties',
      value: releasedSorties,
      icon: <Clock className="text-indigo-400" size={24} />,
      borderColor: 'border-indigo-900/60',
      bgColor: 'bg-indigo-950/20',
    },
    {
      title: 'Airborne Sorties',
      value: airborneSorties,
      icon: <Plane className="text-emerald-400 animate-bounce" size={24} />,
      borderColor: 'border-emerald-900/60',
      bgColor: 'bg-emerald-950/20',
    },
    {
      title: 'Landed Sorties',
      value: landedSorties,
      icon: <CheckCircle2 className="text-slate-400" size={24} />,
      borderColor: 'border-slate-800',
      bgColor: 'bg-slate-900/40',
    },
    {
      title: 'Grounded Aircraft',
      value: groundedAircraft,
      icon: <AlertTriangle className="text-rose-400" size={24} />,
      borderColor: 'border-rose-900/60',
      bgColor: 'bg-rose-950/20',
    },
    {
      title: 'Approvals Pending',
      value: pendingApprovals,
      icon: <ShieldCheck className="text-amber-400" size={24} />,
      borderColor: 'border-amber-900/60',
      bgColor: 'bg-amber-950/20',
    },
    {
      title: 'Delayed Sorties',
      value: delayedSorties,
      icon: <Clock className="text-orange-400" size={24} />,
      borderColor: 'border-orange-900/60',
      bgColor: 'bg-orange-950/20',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Operations Dashboard</h1>
          <p className="text-sm text-slate-400">Flight school daily sortie progress and readiness matrix.</p>
        </div>
        <button
          onClick={refreshAll}
          className="flex items-center space-x-2 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold rounded-xl border border-slate-700/60 transition-all shadow-md self-start"
        >
          <RefreshCw size={16} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpiCards.slice(0, 4).map((card, idx) => (
          <div key={idx} className={`border ${card.borderColor} ${card.bgColor} rounded-2xl p-5 flex items-center justify-between shadow-lg`}>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{card.title}</p>
              <h3 className="text-3xl font-extrabold text-white">{card.value}</h3>
            </div>
            <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800">
              {card.icon}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {kpiCards.slice(4).map((card, idx) => (
          <div key={idx} className={`border ${card.borderColor} ${card.bgColor} rounded-2xl p-5 flex items-center justify-between shadow-lg`}>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{card.title}</p>
              <h3 className="text-3xl font-extrabold text-white">{card.value}</h3>
            </div>
            <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800">
              {card.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Main Panel grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Live Flights list */}
        <div className="lg:col-span-2 bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-bold text-white mb-1">Live Air Operations</h2>
            <p className="text-xs text-slate-400 mb-5">Sorties currently released or active in air.</p>
            
            {liveSorties.length === 0 ? (
              <div className="py-12 border border-dashed border-slate-800 rounded-xl text-center text-slate-400">
                <Plane size={36} className="mx-auto mb-2 text-slate-600 transform -rotate-45" />
                <p className="text-sm font-semibold">No live air traffic at the moment.</p>
                <p className="text-xs text-slate-500 mt-1">Release a scheduled sortie to start flight operations.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {liveSorties.map((s) => (
                  <div key={s.id} className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="bg-slate-900 p-2 rounded-lg text-slate-400">
                        <Plane size={18} className={s.status === 'AIRBORNE' ? 'animate-pulse text-emerald-400' : ''} />
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-slate-200">{s.sortie_number}</span>
                          <span className="text-xs text-slate-500">|</span>
                          <span className="text-xs text-slate-300 font-semibold">{s.aircraft?.registration}</span>
                        </div>
                        <p className="text-xs text-slate-400">{s.lesson_type} - {s.cadet?.full_name}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <StatusBadge status={s.status} />
                      <Link to={`/sorties/${s.id}`} className="text-xs text-brand-400 hover:text-brand-300 font-bold">Manage</Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <div className="mt-5 pt-4 border-t border-slate-800 text-right">
            <Link to="/sorties" className="text-xs font-bold text-brand-400 hover:text-brand-300 flex items-center justify-end space-x-1">
              <span>View Sortie Board</span>
              <span>→</span>
            </Link>
          </div>
        </div>

        {/* Aircraft status grid */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-bold text-white mb-1">Fleet Summary</h2>
            <p className="text-xs text-slate-400 mb-5">Aircraft status and TBO intervals.</p>
            
            <div className="space-y-4">
              {aircraft.map((ac) => (
                <div key={ac.id} className="flex items-center justify-between py-2.5 border-b border-slate-850 last:border-0">
                  <div>
                    <span className="font-bold text-slate-200 text-sm">{ac.registration}</span>
                    <span className="text-xs text-slate-400 block">{ac.aircraft_type}</span>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={ac.status} />
                    <span className="text-[10px] text-slate-500 block mt-1">TBO: {ac.tbo_remaining_hours} hrs left</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="mt-5 pt-4 border-t border-slate-800 text-right">
            <Link to="/aircraft" className="text-xs font-bold text-brand-400 hover:text-brand-300 flex items-center justify-end space-x-1">
              <span>Go to Fleet Readiness</span>
              <span>→</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Dashboard;
