import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getAircraft, groundAircraft, readyAircraft, getDefects, resolveDefect, reportDefect } from '../api/aircraft';
import { useAuth } from '../hooks/useAuth';
import StatusBadge from '../components/StatusBadge';
import { 
  Plane, Wrench, ShieldAlert, AlertTriangle, ShieldCheck, 
  Settings, Check, Plus, X, Activity, User, Landmark
} from 'lucide-react';

export const AircraftReadiness: React.FC = () => {
  const queryClient = useQueryClient();
  const { user, isMaintenance, isAdmin } = useAuth();

  // Selected aircraft ID for detail pane
  const [selectedAcId, setSelectedAcId] = useState<number>(1);
  
  // Defect Modal State
  const [showModal, setShowModal] = useState(false);
  const [desc, setDesc] = useState('');
  const [severity, setSeverity] = useState('MEDIUM');
  const [modalError, setModalError] = useState<string | null>(null);

  // Queries
  const { data: aircraft = [], isLoading: acLoading } = useQuery({
    queryKey: ['aircraft'],
    queryFn: getAircraft
  });

  const { data: defects = [], isLoading: defectsLoading } = useQuery({
    queryKey: ['defects'],
    queryFn: getDefects
  });

  const canManage = isMaintenance || isAdmin;

  // Mutations
  const groundMutation = useMutation({
    mutationFn: groundAircraft,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['aircraft'] });
    },
    onError: (err: any) => {
      alert(err.response?.data?.detail || 'Failed to ground aircraft.');
    }
  });

  const readyMutation = useMutation({
    mutationFn: readyAircraft,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['aircraft'] });
    },
    onError: (err: any) => {
      alert(err.response?.data?.detail || 'Failed to make aircraft ready.');
    }
  });

  const resolveDefectMutation = useMutation({
    mutationFn: resolveDefect,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['defects'] });
      queryClient.invalidateQueries({ queryKey: ['aircraft'] });
    },
    onError: (err: any) => {
      alert(err.response?.data?.detail || 'Failed to resolve defect.');
    }
  });

  const createDefectMutation = useMutation({
    mutationFn: reportDefect,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['defects'] });
      queryClient.invalidateQueries({ queryKey: ['aircraft'] });
      setShowModal(false);
      setDesc('');
      setModalError(null);
    },
    onError: (err: any) => {
      setModalError(err.response?.data?.detail || 'Failed to report defect.');
    }
  });

  const selectedAircraft = aircraft.find(a => a.id === selectedAcId);
  const selectedDefects = defects.filter(d => d.aircraft_id === selectedAcId);

  const handleCreateDefect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!desc) {
      setModalError('Description is required.');
      return;
    }
    createDefectMutation.mutate({
      aircraft_id: selectedAcId,
      description: desc,
      severity: severity,
    });
  };

  const activeDefects = selectedDefects.filter(d => d.status === 'ACTIVE');
  const resolvedDefects = selectedDefects.filter(d => d.status === 'RESOLVED');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Fleet Readiness Panel</h1>
        <p className="text-sm text-slate-400">Monitor airworthiness, log defects, and toggle grounding status.</p>
      </div>

      {/* Main split screen */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Side: Aircraft list */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <h2 className="text-lg font-bold text-white mb-4">Aviation Fleet ({aircraft.length})</h2>
            
            {acLoading ? (
              <div className="py-12 flex justify-center">
                <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {aircraft.map((ac) => {
                  const isSelected = ac.id === selectedAcId;
                  const acDefects = defects.filter(d => d.aircraft_id === ac.id && d.status === 'ACTIVE');
                  
                  return (
                    <div
                      key={ac.id}
                      onClick={() => setSelectedAcId(ac.id)}
                      className={`cursor-pointer p-4 rounded-xl border transition-all flex flex-col justify-between ${
                        isSelected 
                          ? 'bg-slate-800/80 border-brand-500 shadow-lg' 
                          : 'bg-slate-800/40 border-slate-700/60 hover:border-slate-650'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-2">
                            <div className={`p-2 rounded-lg ${isSelected ? 'bg-brand-950 text-brand-400' : 'bg-slate-900 text-slate-500'}`}>
                              <Plane size={18} />
                            </div>
                            <div>
                              <h3 className="font-bold text-slate-200">{ac.registration}</h3>
                              <p className="text-xs text-slate-500">{ac.aircraft_type}</p>
                            </div>
                          </div>
                          <StatusBadge status={ac.status} />
                        </div>

                        <div className="flex items-center justify-between text-xs text-slate-400 mb-3 bg-slate-950/40 border border-slate-850 p-2 rounded-lg">
                          <span>Base: Mumbai (MFC)</span>
                          <span>TBO: {ac.tbo_remaining_hours} hrs</span>
                        </div>
                      </div>

                      {/* Footer count alert */}
                      <div className="flex items-center justify-between pt-2 border-t border-slate-700/40">
                        {acDefects.length > 0 ? (
                          <span className="text-xs text-red-400 font-bold flex items-center">
                            <AlertTriangle size={12} className="mr-1 animate-pulse" />
                            {acDefects.length} Active Defects
                          </span>
                        ) : (
                          <span className="text-xs text-emerald-400 font-semibold flex items-center">
                            <ShieldCheck size={12} className="mr-1" />
                            No Defects
                          </span>
                        )}

                        {canManage && (
                          <div className="flex space-x-1" onClick={(e) => e.stopPropagation()}>
                            {ac.status === 'READY' ? (
                              <button
                                onClick={() => groundMutation.mutate(ac.id)}
                                className="py-1 px-2.5 bg-red-950 text-red-400 hover:bg-red-900 text-[10px] font-bold rounded border border-red-900/40 transition-colors"
                              >
                                Ground
                              </button>
                            ) : (
                              <button
                                onClick={() => readyMutation.mutate(ac.id)}
                                className="py-1 px-2.5 bg-emerald-950 text-emerald-400 hover:bg-emerald-900 text-[10px] font-bold rounded border border-emerald-900/40 transition-colors"
                              >
                                Release
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Detail pane */}
        <div className="space-y-6">
          {selectedAircraft && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between h-full">
              <div>
                <div className="flex items-start justify-between border-b border-slate-800 pb-3 mb-4">
                  <div>
                    <h3 className="font-extrabold text-white text-lg">{selectedAircraft.registration}</h3>
                    <p className="text-xs text-slate-400">{selectedAircraft.aircraft_type}</p>
                  </div>
                  <StatusBadge status={selectedAircraft.status} />
                </div>

                {/* KPI block details */}
                <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl space-y-3 mb-6 text-xs text-slate-400">
                  <div className="flex justify-between">
                    <span>Base Location:</span>
                    <span className="font-semibold text-slate-200">Mumbai Flying Club (MFC)</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Time Between Overhauls (TBO):</span>
                    <span className={`font-semibold ${selectedAircraft.tbo_remaining_hours < 50 ? 'text-amber-400' : 'text-slate-200'}`}>
                      {selectedAircraft.tbo_remaining_hours} hours remaining
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total Active Defects:</span>
                    <span className={`font-semibold ${activeDefects.length > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                      {activeDefects.length} active
                    </span>
                  </div>
                </div>

                {/* Report Defect button */}
                {(isMaintenance || isAdmin) && (
                  <button
                    onClick={() => setShowModal(true)}
                    className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700/60 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors mb-6 shadow-sm"
                  >
                    <Plus size={14} />
                    <span>Report Defect / Ground Aircraft</span>
                  </button>
                )}

                {/* Active defects list */}
                <div className="space-y-4">
                  <h4 className="font-bold text-xs text-slate-400 uppercase tracking-wider">Active Defects ({activeDefects.length})</h4>
                  
                  {activeDefects.length === 0 ? (
                    <p className="text-xs text-slate-500 py-3 italic border border-dashed border-slate-850 rounded-lg text-center">
                      No active defects. Ready for flight dispatch.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {activeDefects.map((def) => (
                        <div key={def.id} className="bg-red-950/25 border border-red-900/40 p-3 rounded-xl flex items-start justify-between">
                          <div>
                            <div className="flex items-center space-x-1.5 mb-1.5">
                              <StatusBadge status={def.severity} />
                              <span className="text-[9px] text-slate-500 uppercase font-mono">ID: {def.id}</span>
                            </div>
                            <p className="text-xs text-slate-200 leading-relaxed">{def.description}</p>
                          </div>
                          
                          {/* Resolve button */}
                          {canManage && (
                            <button
                              onClick={() => resolveDefectMutation.mutate(def.id)}
                              disabled={resolveDefectMutation.isPending}
                              className="ml-3 p-1.5 bg-emerald-950 hover:bg-emerald-900 text-emerald-400 rounded-lg border border-emerald-900/40 transition-colors"
                              title="Resolve Defect"
                            >
                              <Check size={14} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Resolved defects list */}
                {resolvedDefects.length > 0 && (
                  <div className="space-y-4 mt-6">
                    <h4 className="font-bold text-xs text-slate-500 uppercase tracking-wider">Defect Log History ({resolvedDefects.length})</h4>
                    <div className="space-y-2.5 max-h-[160px] overflow-y-auto pr-1">
                      {resolvedDefects.map((def) => (
                        <div key={def.id} className="bg-slate-950/40 border border-slate-850 p-3 rounded-xl text-xs text-slate-500">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[10px] text-slate-400 font-bold bg-slate-850 px-1 rounded">RESOLVED</span>
                            <span className="text-[9px] font-mono">ID: {def.id}</span>
                          </div>
                          <p className="line-clamp-2 leading-relaxed">{def.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Report Defect Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden relative">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-850">
              <h2 className="text-lg font-bold text-white">Report Aircraft Defect</h2>
              <button 
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleCreateDefect} className="p-6 space-y-4">
              {modalError && (
                <div className="bg-red-950/60 border border-red-900/60 text-red-300 p-3 rounded-xl flex items-center space-x-2 text-xs">
                  <AlertTriangle size={16} className="flex-shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Defect Description
                </label>
                <textarea
                  rows={3}
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="e.g. Avionics screen flickering, exhaust pipe cracked..."
                  className="w-full bg-slate-950 border border-slate-850 rounded-xl text-slate-350 text-sm p-3 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                />
              </div>

              {/* Severity Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Severity</label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-850 text-slate-300 py-2.5 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/50 text-sm transition-all"
                >
                  <option value="LOW">Low (Maintenance advisory)</option>
                  <option value="MEDIUM">Medium (Pre-flight warning)</option>
                  <option value="HIGH">High (Awaiting ground decision)</option>
                  <option value="CRITICAL">Critical (Forces Aircraft Grounding)</option>
                </select>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-850 mt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold rounded-xl border border-slate-750 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createDefectMutation.isPending}
                  className="py-2.5 px-5 bg-red-600 hover:bg-red-500 text-white text-sm font-bold rounded-xl shadow-lg transition-all"
                >
                  {createDefectMutation.isPending ? 'Logging...' : 'Report Defect & Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default AircraftReadiness;
