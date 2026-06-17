import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  getSorties, createSortie, releaseSortie, markAirborne, 
  markLanded, cancelSortie, closeSortie 
} from '../api/sorties';
import { getAircraft } from '../api/aircraft';
import { getUsers } from '../api/users';
import { useAuth } from '../hooks/useAuth';
import SortieCard from '../components/SortieCard';
import { Plus, Search, Filter, Plane, X, AlertCircle } from 'lucide-react';

export const SortieBoard: React.FC = () => {
  const queryClient = useQueryClient();
  const { user, isDispatcher, isAdmin } = useAuth();
  
  // States
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showModal, setShowModal] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  
  // Sortie Form State
  const [cadetId, setCadetId] = useState('');
  const [instructorId, setInstructorId] = useState('');
  const [aircraftId, setAircraftId] = useState('');
  const [baseId, setBaseId] = useState('1'); // Mumbai Flying Club
  const [lessonType, setLessonType] = useState('Circuit & Landings');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Queries
  const { data: sorties = [], isLoading: sortiesLoading } = useQuery({
    queryKey: ['sorties'],
    queryFn: getSorties
  });

  const { data: aircraftList = [] } = useQuery({
    queryKey: ['aircraft'],
    queryFn: getAircraft,
    enabled: showModal
  });

  const { data: usersList = [] } = useQuery({
    queryKey: ['users'],
    queryFn: getUsers,
    enabled: showModal
  });

  const cadets = usersList.filter(u => u.role === 'CADET');
  const instructors = usersList.filter(u => u.role === 'INSTRUCTOR');
  const activeAircraft = aircraftList.filter(a => a.status === 'READY');

  const canCreate = isDispatcher || isAdmin;

  // Mutations
  const createSortieMutation = useMutation({
    mutationFn: createSortie,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sorties'] });
      setShowModal(false);
      resetForm();
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.detail || 'Failed to schedule sortie.');
    }
  });

  const executeAction = async (sortieId: number, action: 'release' | 'airborne' | 'landed' | 'cancel' | 'close') => {
    setActionLoadingId(sortieId);
    try {
      if (action === 'release') await releaseSortie(sortieId);
      else if (action === 'airborne') await markAirborne(sortieId);
      else if (action === 'landed') await markLanded(sortieId);
      else if (action === 'cancel') await cancelSortie(sortieId);
      else if (action === 'close') await closeSortie(sortieId);
      
      queryClient.invalidateQueries({ queryKey: ['sorties'] });
    } catch (err: any) {
      alert(err.response?.data?.detail || `Failed to perform ${action} action.`);
    } finally {
      setActionLoadingId(null);
    }
  };

  const resetForm = () => {
    setCadetId('');
    setInstructorId('');
    setAircraftId('');
    setStartTime('');
    setEndTime('');
    setFormError(null);
  };

  const handleCreateSortie = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cadetId || !instructorId || !aircraftId || !startTime || !endTime) {
      setFormError('Please fill out all fields.');
      return;
    }
    
    createSortieMutation.mutate({
      cadet_id: parseInt(cadetId),
      instructor_id: parseInt(instructorId),
      aircraft_id: parseInt(aircraftId),
      base_id: parseInt(baseId),
      lesson_type: lessonType,
      scheduled_start: new Date(startTime).toISOString(),
      scheduled_end: new Date(endTime).toISOString(),
    });
  };

  // Filter and Search Sorties
  const filteredSorties = sorties.filter(s => {
    const matchSearch = 
      s.sortie_number.toLowerCase().includes(search.toLowerCase()) ||
      s.cadet?.full_name.toLowerCase().includes(search.toLowerCase()) ||
      s.instructor?.full_name.toLowerCase().includes(search.toLowerCase()) ||
      s.lesson_type.toLowerCase().includes(search.toLowerCase());
      
    const matchStatus = statusFilter === 'ALL' || s.status === statusFilter;
    
    return matchSearch && matchStatus;
  });

  const activeSortieStatuses = [
    'SCHEDULED', 'RELEASED', 'AIRBORNE', 'LANDED', 
    'TRAINING_SUBMITTED', 'TRAINING_APPROVED', 'CLOSED', 
    'CANCELLED', 'AIRCRAFT_GROUNDED', 'RECOVERY_REQUIRED'
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Sortie Board</h1>
          <p className="text-sm text-slate-400">Track and command cadet training flights.</p>
        </div>
        {canCreate && (
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center space-x-2 py-2.5 px-4 bg-brand-600 hover:bg-brand-500 text-white text-sm font-bold rounded-xl shadow-lg shadow-brand-950/20 hover:scale-[1.02] active:scale-[0.98] transition-all self-start"
          >
            <Plus size={18} />
            <span>Schedule Sortie</span>
          </button>
        )}
      </div>

      {/* Search and Filters Bar */}
      <div className="bg-slate-900/40 border border-slate-800 p-4 rounded-2xl flex flex-col md:flex-row gap-4 items-center">
        {/* Search */}
        <div className="relative w-full md:flex-1">
          <Search size={18} className="absolute left-3.5 top-3 text-slate-500" />
          <input
            type="text"
            placeholder="Search by sortie #, cadet, instructor, or lesson..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-950/80 border border-slate-850 rounded-xl text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500/80 transition-all placeholder-slate-600"
          />
        </div>

        {/* Filters */}
        <div className="flex w-full md:w-auto items-center space-x-3">
          <Filter size={18} className="text-slate-500 flex-shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full md:w-48 bg-slate-950/80 border border-slate-850 text-slate-300 py-2.5 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/50 text-sm transition-all"
          >
            <option value="ALL">All Statuses</option>
            {activeSortieStatuses.map((st) => (
              <option key={st} value={st}>
                {st.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sortie Grid */}
      {sortiesLoading ? (
        <div className="py-24 flex justify-center">
          <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : filteredSorties.length === 0 ? (
        <div className="py-24 border border-dashed border-slate-800 rounded-2xl text-center text-slate-400">
          <Plane size={48} className="mx-auto mb-3 text-slate-600 transform -rotate-45" />
          <p className="font-semibold text-lg">No sorties found.</p>
          <p className="text-xs text-slate-500 mt-1">Adjust your filter options or schedule a new flight sortie.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSorties.map((s) => (
            <SortieCard
              key={s.id}
              sortie={s}
              onAction={executeAction}
              isActionLoading={actionLoadingId === s.id}
            />
          ))}
        </div>
      )}

      {/* Schedule Sortie Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden relative">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-850">
              <h2 className="text-lg font-bold text-white">Schedule New Sortie</h2>
              <button 
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleCreateSortie} className="p-6 space-y-4">
              {formError && (
                <div className="bg-red-950/60 border border-red-900/60 text-red-300 p-3 rounded-xl flex items-center space-x-2 text-xs">
                  <AlertCircle size={16} className="flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Cadet Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Cadet</label>
                <select
                  value={cadetId}
                  onChange={(e) => setCadetId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-850 text-slate-300 py-2.5 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/50 text-sm transition-all"
                >
                  <option value="">Select Cadet</option>
                  {cadets.map(c => (
                    <option key={c.id} value={c.id}>{c.full_name}</option>
                  ))}
                </select>
              </div>

              {/* Instructor Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Instructor</label>
                <select
                  value={instructorId}
                  onChange={(e) => setInstructorId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-850 text-slate-300 py-2.5 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/50 text-sm transition-all"
                >
                  <option value="">Select Instructor</option>
                  {instructors.map(i => (
                    <option key={i.id} value={i.id}>{i.full_name}</option>
                  ))}
                </select>
              </div>

              {/* Aircraft Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Aircraft</label>
                <select
                  value={aircraftId}
                  onChange={(e) => setAircraftId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-850 text-slate-300 py-2.5 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/50 text-sm transition-all"
                >
                  <option value="">Select Ready Aircraft</option>
                  {activeAircraft.map(a => (
                    <option key={a.id} value={a.id}>{a.registration} ({a.aircraft_type})</option>
                  ))}
                </select>
              </div>

              {/* Base Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Base</label>
                <select
                  value={baseId}
                  onChange={(e) => setBaseId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-850 text-slate-300 py-2.5 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/50 text-sm transition-all"
                >
                  <option value="1">Mumbai Flying Club (MFC)</option>
                  <option value="2">Baramati Aviation (BAA)</option>
                </select>
              </div>

              {/* Lesson Type */}
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Lesson Type</label>
                <input
                  type="text"
                  value={lessonType}
                  onChange={(e) => setLessonType(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-850 text-slate-300 py-2.5 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/50 text-sm transition-all"
                  placeholder="e.g. Solo Flight, Instrument Rating"
                />
              </div>

              {/* Scheduled Start & End */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Scheduled Start</label>
                  <input
                    type="datetime-local"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 text-slate-300 py-2 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/50 text-xs transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Scheduled End</label>
                  <input
                    type="datetime-local"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 text-slate-300 py-2 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/50 text-xs transition-all"
                  />
                </div>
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
                  disabled={createSortieMutation.isPending}
                  className="py-2.5 px-5 bg-brand-600 hover:bg-brand-500 text-white text-sm font-bold rounded-xl shadow-lg shadow-brand-950/20 transition-all flex items-center space-x-2"
                >
                  {createSortieMutation.isPending ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <span>Schedule Sortie</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default SortieBoard;
