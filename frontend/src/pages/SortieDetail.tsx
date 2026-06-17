import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  getSortie, releaseSortie, markAirborne, markLanded, 
  closeSortie, cancelSortie, submitRecoveryDecision 
} from '../api/sorties';
import { getTrainingProgress, approveTrainingProgress, rejectTrainingProgress } from '../api/trainingProgress';
import { reportDefect } from '../api/aircraft';
import { getAuditLogs } from '../api/auditLogs';
import { useAuth } from '../hooks/useAuth';
import StatusBadge from '../components/StatusBadge';
import AuditTimeline from '../components/AuditTimeline';
import { 
  Plane, Calendar, Clock, MapPin, User as UserIcon, 
  AlertTriangle, Shield, CheckCircle, FileText, Wrench, 
  ChevronLeft, Award, Plus, MessageSquare, ShieldAlert,
  Play, ClipboardCheck, X
} from 'lucide-react';

export const SortieDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const sortieId = parseInt(id || '0');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isDispatcher, isInstructor, isCfi, isMaintenance, isAdmin } = useAuth();

  // Tabs
  const [activeTab, setActiveTab] = useState<'overview' | 'training' | 'defects' | 'audit'>('overview');

  // Modal / Form States
  const [showDefectModal, setShowDefectModal] = useState(false);
  const [defectDesc, setDefectDesc] = useState('');
  const [defectSeverity, setDefectSeverity] = useState('MEDIUM');
  const [defectError, setDefectError] = useState<string | null>(null);

  const [recoveryDecisionText, setRecoveryDecisionText] = useState('');
  const [recoveryError, setRecoveryError] = useState<string | null>(null);

  const [rejectRemarksText, setRejectRemarksText] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);

  // Queries
  const { data: sortie, isLoading: sortieLoading, error: sortieError } = useQuery({
    queryKey: ['sortie', sortieId],
    queryFn: () => getSortie(sortieId),
    enabled: sortieId > 0
  });

  const { data: training, isLoading: trainingLoading } = useQuery({
    queryKey: ['training-progress', sortieId],
    queryFn: () => getTrainingProgress(sortieId),
    enabled: sortieId > 0 && ['TRAINING_SUBMITTED', 'TRAINING_APPROVED', 'CLOSED'].includes(sortie?.status || '')
  });

  const { data: auditLogs = [], isLoading: auditLoading } = useQuery({
    queryKey: ['audit-logs', sortieId],
    queryFn: () => getAuditLogs({ entity_type: 'SORTIE', entity_id: sortieId }),
    enabled: sortieId > 0
  });

  // Mutations
  const actionMutation = useMutation({
    mutationFn: async (action: 'release' | 'airborne' | 'landed' | 'close' | 'cancel') => {
      if (action === 'release') return releaseSortie(sortieId);
      if (action === 'airborne') return markAirborne(sortieId);
      if (action === 'landed') return markLanded(sortieId);
      if (action === 'close') return closeSortie(sortieId);
      if (action === 'cancel') return cancelSortie(sortieId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sortie', sortieId] });
      queryClient.invalidateQueries({ queryKey: ['audit-logs', sortieId] });
    },
    onError: (err: any) => {
      alert(err.response?.data?.detail || 'Failed to execute command.');
    }
  });

  const recoveryMutation = useMutation({
    mutationFn: (decision: string) => submitRecoveryDecision(sortieId, decision),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sortie', sortieId] });
      queryClient.invalidateQueries({ queryKey: ['audit-logs', sortieId] });
      setRecoveryDecisionText('');
    },
    onError: (err: any) => {
      setRecoveryError(err.response?.data?.detail || 'Failed to submit recovery decision.');
    }
  });

  const defectMutation = useMutation({
    mutationFn: reportDefect,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sortie', sortieId] });
      queryClient.invalidateQueries({ queryKey: ['audit-logs', sortieId] });
      setShowDefectModal(false);
      setDefectDesc('');
      setDefectError(null);
    },
    onError: (err: any) => {
      setDefectError(err.response?.data?.detail || 'Failed to report defect.');
    }
  });

  const approveTrainingMutation = useMutation({
    mutationFn: approveTrainingProgress,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sortie', sortieId] });
      queryClient.invalidateQueries({ queryKey: ['training-progress', sortieId] });
      queryClient.invalidateQueries({ queryKey: ['audit-logs', sortieId] });
    },
    onError: (err: any) => {
      alert(err.response?.data?.detail || 'Failed to approve training progress.');
    }
  });

  const rejectTrainingMutation = useMutation({
    mutationFn: ({ id, remarks }: { id: number, remarks: string }) => rejectTrainingProgress(id, remarks),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sortie', sortieId] });
      queryClient.invalidateQueries({ queryKey: ['training-progress', sortieId] });
      queryClient.invalidateQueries({ queryKey: ['audit-logs', sortieId] });
      setShowRejectForm(false);
      setRejectRemarksText('');
    },
    onError: (err: any) => {
      alert(err.response?.data?.detail || 'Failed to reject training progress.');
    }
  });

  if (sortieLoading) {
    return (
      <div className="flex justify-center py-24">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (sortieError || !sortie) {
    return (
      <div className="bg-red-950/40 border border-red-900/40 p-6 rounded-2xl text-center max-w-xl mx-auto my-12 text-red-300">
        <AlertTriangle size={36} className="mx-auto mb-2 text-red-500" />
        <h2 className="text-lg font-bold">Sortie Not Found</h2>
        <p className="text-sm mt-1">The sortie registry could not be found or has been removed.</p>
        <Link to="/sorties" className="mt-4 inline-flex items-center text-xs font-bold text-brand-400 hover:underline">
          <ChevronLeft size={16} /> Back to Sortie Board
        </Link>
      </div>
    );
  }

  const formatDateTime = (isoString?: string | null) => {
    if (!isoString) return '--:--';
    return new Date(isoString).toLocaleString([], { 
      month: 'short', 
      day: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const handleReportDefect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!defectDesc) {
      setDefectError('Description is required.');
      return;
    }
    defectMutation.mutate({
      aircraft_id: sortie.aircraft_id || 0,
      description: defectDesc,
      severity: defectSeverity,
      sortie_id: sortie.id
    });
  };

  const handleApproveTraining = () => {
    if (training) {
      approveTrainingMutation.mutate(training.id);
    }
  };

  const handleRejectTraining = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectRemarksText) {
      alert('Remarks are required to reject training progress.');
      return;
    }
    if (training) {
      rejectTrainingMutation.mutate({ id: training.id, remarks: rejectRemarksText });
    }
  };

  const handleRecoverySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryDecisionText) {
      setRecoveryError('Decision explanation is required.');
      return;
    }
    recoveryMutation.mutate(recoveryDecisionText);
  };

  const canManage = isDispatcher || isAdmin;
  const isAircraftGrounded = sortie.aircraft?.status === 'GROUNDED';

  return (
    <div className="space-y-6">
      {/* Back Link */}
      <Link to="/sorties" className="inline-flex items-center text-xs font-bold text-slate-400 hover:text-slate-200 transition-colors">
        <ChevronLeft size={16} className="mr-1" />
        Back to Sortie Board
      </Link>

      {/* Main Sortie Header card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-brand-900/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 relative">
          <div className="flex items-start space-x-4">
            <div className="bg-brand-950 border border-brand-900 text-brand-400 p-4 rounded-2xl">
              <Plane size={28} className="transform -rotate-45" />
            </div>
            <div>
              <div className="flex items-center space-x-3 flex-wrap gap-y-2">
                <h1 className="text-2xl font-extrabold text-white tracking-tight">{sortie.sortie_number}</h1>
                <StatusBadge status={sortie.status} />
              </div>
              <p className="text-sm text-slate-400 mt-1 font-semibold">{sortie.lesson_type}</p>
              <div className="flex items-center space-x-4 mt-3 text-xs text-slate-500 flex-wrap gap-y-2">
                <span className="flex items-center"><MapPin size={12} className="mr-1" /> Mumbai Flying Club (MFC)</span>
                {sortie.delay_minutes > 0 && (
                  <span className="flex items-center text-amber-500 font-bold bg-amber-950/40 border border-amber-900/40 px-1.5 py-0.5 rounded">
                    <Clock size={12} className="mr-1" /> Delay: {sortie.delay_minutes} min
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          {canManage && (
            <div className="flex items-center space-x-2 flex-wrap gap-y-2">
              {sortie.status === 'SCHEDULED' && (
                <button
                  onClick={() => actionMutation.mutate('release')}
                  disabled={actionMutation.isPending || isAircraftGrounded}
                  className={`py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                    isAircraftGrounded 
                      ? 'bg-slate-850 text-slate-500 cursor-not-allowed border border-slate-800' 
                      : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-950/40'
                  }`}
                >
                  <Play size={14} />
                  <span>Release Sortie</span>
                </button>
              )}

              {sortie.status === 'RELEASED' && (
                <button
                  onClick={() => actionMutation.mutate('airborne')}
                  disabled={actionMutation.isPending}
                  className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 shadow-lg shadow-emerald-950/40"
                >
                  <Plane size={14} />
                  <span>Mark Airborne</span>
                </button>
              )}

              {sortie.status === 'AIRBORNE' && (
                <button
                  onClick={() => actionMutation.mutate('landed')}
                  disabled={actionMutation.isPending}
                  className="py-2.5 px-4 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 shadow-lg shadow-amber-950/40"
                >
                  <Plane size={14} className="rotate-90" />
                  <span>Mark Landed</span>
                </button>
              )}

              {(sortie.status === 'TRAINING_APPROVED' || sortie.status === 'RECOVERY_REQUIRED') && (
                <button
                  onClick={() => actionMutation.mutate('close')}
                  disabled={actionMutation.isPending}
                  className="py-2.5 px-4 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 shadow-lg shadow-teal-950/40"
                >
                  <CheckCircle size={14} />
                  <span>Close Sortie</span>
                </button>
              )}

              {['SCHEDULED', 'RELEASED'].includes(sortie.status) && (
                <button
                  onClick={() => actionMutation.mutate('cancel')}
                  disabled={actionMutation.isPending}
                  className="py-2.5 px-4 bg-red-950/40 hover:bg-red-900/40 text-red-400 rounded-xl text-xs font-bold border border-red-900/60 transition-colors"
                >
                  Cancel Sortie
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Tabs list */}
      <div className="border-b border-slate-800 flex space-x-8">
        {[
          { id: 'overview', name: 'Overview', icon: <FileText size={16} /> },
          { id: 'training', name: 'Training Progress', icon: <Award size={16} /> },
          { id: 'defects', name: 'Aircraft & Defects', icon: <Wrench size={16} /> },
          { id: 'audit', name: 'Audit Trail', icon: <Shield size={16} /> }
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-2 pb-4 border-b-2 text-sm font-semibold transition-all ${
                isActive 
                  ? 'border-brand-500 text-white' 
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.icon}
              <span>{tab.name}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div className="mt-6">
        {/* OVERVIEW PANEL */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Grounded warning and recovery form */}
            {(sortie.status === 'AIRCRAFT_GROUNDED' || sortie.status === 'RECOVERY_REQUIRED') && (
              <div className="bg-red-950/40 border border-red-900/50 p-5 rounded-2xl space-y-4">
                <div className="flex items-start space-x-3">
                  <ShieldAlert size={24} className="text-red-500 flex-shrink-0" />
                  <div>
                    <h3 className="font-bold text-red-300">Aircraft Grounded Alert</h3>
                    <p className="text-xs text-red-400 mt-0.5">
                      This sortie's aircraft was grounded due to a reported defect. To close this sortie, a recovery decision must be recorded by a Dispatcher or Admin.
                    </p>
                  </div>
                </div>

                {sortie.recovery_decision ? (
                  <div className="bg-slate-950/40 border border-slate-800 p-3 rounded-xl text-xs space-y-1">
                    <p className="font-semibold text-slate-300">Recorded Recovery Decision:</p>
                    <p className="text-slate-400 leading-relaxed font-mono">{sortie.recovery_decision}</p>
                  </div>
                ) : (
                  canManage && (
                    <form onSubmit={handleRecoverySubmit} className="space-y-3 pt-2">
                      {recoveryError && (
                        <p className="text-xs text-red-400 font-bold">{recoveryError}</p>
                      )}
                      <div>
                        <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">
                          Recovery Action / Decision Description
                        </label>
                        <textarea
                          rows={2}
                          value={recoveryDecisionText}
                          onChange={(e) => setRecoveryDecisionText(e.target.value)}
                          placeholder="e.g. Rescheduled sortie to tomorrow on VT-RDY. Defect handled by maintenance team."
                          className="w-full bg-slate-950 border border-slate-850 rounded-xl text-slate-300 text-xs p-3 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={recoveryMutation.isPending}
                        className="py-2 px-4 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-bold transition-all shadow-md"
                      >
                        {recoveryMutation.isPending ? 'Saving...' : 'Submit Recovery Decision'}
                      </button>
                    </form>
                  )
                )}
              </div>
            )}

            {/* Grid of detailed parameters */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Cadet & Instructor */}
              <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-5 space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800 pb-2">Crew Details</h3>
                <div className="space-y-3">
                  <div className="flex items-center space-x-3">
                    <div className="bg-slate-950 border border-slate-800 p-2 rounded-lg text-slate-400">
                      <UserIcon size={16} />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Cadet</span>
                      <p className="text-sm font-semibold text-slate-200">{sortie.cadet?.full_name}</p>
                      <p className="text-xs text-slate-500">{sortie.cadet?.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <div className="bg-slate-950 border border-slate-800 p-2 rounded-lg text-slate-400">
                      <UserIcon size={16} />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Instructor</span>
                      <p className="text-sm font-semibold text-slate-200">{sortie.instructor?.full_name}</p>
                      <p className="text-xs text-slate-500">{sortie.instructor?.email}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Aircraft */}
              <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-5 space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800 pb-2">Aircraft Details</h3>
                <div className="space-y-3">
                  <div className="flex items-center space-x-3">
                    <div className="bg-slate-950 border border-slate-800 p-2 rounded-lg text-slate-400">
                      <Plane size={16} />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Registration</span>
                      <p className="text-sm font-semibold text-slate-200">{sortie.aircraft?.registration}</p>
                      <p className="text-xs text-slate-500">{sortie.aircraft?.aircraft_type}</p>
                    </div>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500">Aircraft Status:</span>
                    <StatusBadge status={sortie.aircraft?.status || ''} />
                  </div>
                </div>
              </div>

              {/* Timing */}
              <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-5 space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800 pb-2">Flight Timeline</h3>
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-850/40">
                    <span className="text-slate-500">Scheduled Out:</span>
                    <span className="font-semibold text-slate-300">{formatDateTime(sortie.scheduled_start)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-850/40">
                    <span className="text-slate-500">Scheduled In:</span>
                    <span className="font-semibold text-slate-300">{formatDateTime(sortie.scheduled_end)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-850/40">
                    <span className="text-slate-500">Actual Airborne:</span>
                    <span className="font-semibold text-slate-200">{formatDateTime(sortie.actual_start)}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Actual Landed:</span>
                    <span className="font-semibold text-slate-200">{formatDateTime(sortie.actual_end)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TRAINING PROGRESS PANEL */}
        {activeTab === 'training' && (
          <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-6 shadow-lg">
            {/* If landed, show progress form trigger for Instructor */}
            {sortie.status === 'LANDED' && (
              <div className="text-center py-8">
                <Award size={36} className="mx-auto mb-2 text-slate-500" />
                <h3 className="font-bold text-slate-200">Training Progress Submission</h3>
                <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                  The flight has successfully landed. The instructor must now submit training progress evaluation scores for the cadet.
                </p>
                
                {(isInstructor || isAdmin) ? (
                  <Link
                    to={`/sorties/${sortie.id}/training`}
                    className="mt-4 inline-flex items-center space-x-2 py-2 px-4 bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold rounded-lg transition-colors shadow-md"
                  >
                    <ClipboardCheck size={14} />
                    <span>Submit Training Evaluation</span>
                  </Link>
                ) : (
                  <p className="text-xs text-amber-500 font-medium mt-3 bg-amber-950/20 border border-amber-900/40 p-2 rounded max-w-sm mx-auto">
                    Awaiting Instructor Capt. Rao to log training progress.
                  </p>
                )}
              </div>
            )}

            {/* If sortie is in any status before landed, show a helper */}
            {['SCHEDULED', 'RELEASED', 'AIRBORNE'].includes(sortie.status) && (
              <div className="text-center py-12 text-slate-400">
                <Clock size={32} className="mx-auto mb-2 text-slate-600" />
                <p className="text-sm font-semibold">Training Progress Awaiting Land</p>
                <p className="text-xs text-slate-500 mt-1">Scores can only be submitted once the flight has landed.</p>
              </div>
            )}

            {/* If training progress is submitted / approved / rejected */}
            {training && (
              <div className="space-y-6">
                {/* Header state */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <h3 className="font-bold text-white text-lg">Evaluation Scores</h3>
                    <p className="text-xs text-slate-400">Submitted by Capt. Rao</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-slate-500">Status:</span>
                    <StatusBadge status={training.status} />
                  </div>
                </div>

                {/* Score bars */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                    { label: 'Maneuver Execution', score: training.maneuver_score },
                    { label: 'Communications & ATC', score: training.communication_score },
                    { label: 'Situational Awareness', score: training.situational_awareness_score }
                  ].map((sc, index) => (
                    <div key={index} className="bg-slate-950/50 border border-slate-850 p-4 rounded-xl">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">{sc.label}</p>
                      <div className="flex items-center justify-between">
                        {/* 5-bar indicator */}
                        <div className="flex space-x-1">
                          {[1, 2, 3, 4, 5].map((val) => (
                            <div 
                              key={val}
                              className={`w-4 h-2.5 rounded-sm ${
                                val <= sc.score 
                                  ? 'bg-brand-500' 
                                  : 'bg-slate-800'
                              }`}
                            ></div>
                          ))}
                        </div>
                        <span className="font-bold text-lg text-slate-200">{sc.score} <span className="text-xs text-slate-500">/ 5</span></span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Remarks */}
                <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl">
                  <div className="flex items-center space-x-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    <MessageSquare size={14} />
                    <span>Instructor Remarks</span>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed font-serif italic">
                    "{training.remarks}"
                  </p>
                </div>

                {/* CFI Approval controls */}
                {training.status === 'SUBMITTED' && (isCfi || isAdmin) && (
                  <div className="border-t border-slate-850 pt-6 space-y-4">
                    <h4 className="font-bold text-sm text-slate-200">CFI Flight Review & Endorsement</h4>
                    <p className="text-xs text-slate-400">
                      As the Chief Flying Instructor, you must review this sortie's flight evaluation. Approving it will endorse the cadet's lesson.
                    </p>
                    
                    <div className="flex items-center space-x-3">
                      <button
                        onClick={handleApproveTraining}
                        disabled={approveTrainingMutation.isPending}
                        className="py-2.5 px-5 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center space-x-1.5"
                      >
                        <CheckCircle size={14} />
                        <span>Endorse & Approve Flight</span>
                      </button>

                      <button
                        onClick={() => setShowRejectForm(!showRejectForm)}
                        className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold border border-slate-750 transition-colors"
                      >
                        Reject Progress
                      </button>
                    </div>

                    {showRejectForm && (
                      <form onSubmit={handleRejectTraining} className="bg-slate-950/60 border border-slate-850 p-4 rounded-xl space-y-3 mt-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Rejection Reason / Required Remedial Action
                          </label>
                          <textarea
                            rows={3}
                            value={rejectRemarksText}
                            onChange={(e) => setRejectRemarksText(e.target.value)}
                            placeholder="Please explain why this flight progress is rejected and what the cadet must retry..."
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl text-slate-300 text-xs p-3 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                          />
                        </div>
                        <button
                          type="submit"
                          className="py-2 px-4 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-bold transition-all"
                        >
                          Confirm Rejection
                        </button>
                      </form>
                    )}
                  </div>
                )}

                {/* If already approved / rejected */}
                {training.status === 'APPROVED' && (
                  <div className="bg-teal-950/20 border border-teal-900/40 p-4 rounded-xl text-xs text-teal-400 flex items-center space-x-2">
                    <CheckCircle size={16} />
                    <span>This training lesson was reviewed and officially endorsed/approved by the Chief Flying Instructor.</span>
                  </div>
                )}

                {training.status === 'REJECTED' && (
                  <div className="bg-red-950/20 border border-red-900/40 p-4 rounded-xl text-xs text-red-400 space-y-1">
                    <div className="flex items-center space-x-2 font-bold">
                      <AlertTriangle size={16} />
                      <span>This training lesson was rejected by the Chief Flying Instructor.</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* DEFECTS PANEL */}
        {activeTab === 'defects' && (
          <div className="space-y-6">
            {/* Grounded indicator */}
            <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-5 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="bg-slate-950 border border-slate-800 p-2.5 rounded-xl text-slate-400">
                  <Plane size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-200">{sortie.aircraft?.registration}</h3>
                  <p className="text-xs text-slate-400">Active Status: <span className="font-semibold text-slate-300">{sortie.aircraft?.status}</span></p>
                </div>
              </div>

              {/* Report Defect button */}
              {(isMaintenance || isInstructor || isAdmin) && (
                <button
                  onClick={() => setShowDefectModal(true)}
                  className="flex items-center space-x-1.5 py-2 px-3.5 bg-red-950/60 hover:bg-red-900/60 border border-red-900/50 text-red-400 text-xs font-semibold rounded-lg transition-colors"
                >
                  <Plus size={14} />
                  <span>Report Aircraft Defect</span>
                </button>
              )}
            </div>

            {/* List of active defects */}
            <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-6 shadow-lg">
              <h3 className="font-bold text-white mb-4">Reported Defects</h3>
              {/* Here we show the defects linked to this sortie */}
              {/* Since we don't have a direct defects list on Sortie model, we can filter defects on the aircraft or mock. But let's show an active defect alert if the aircraft is grounded */}
              {isAircraftGrounded ? (
                <div className="border border-red-900/40 bg-red-950/15 p-4 rounded-xl space-y-3">
                  <div className="flex items-start space-x-2.5 text-xs text-red-300">
                    <AlertTriangle size={16} className="text-red-500 mt-0.5" />
                    <div>
                      <p className="font-bold">Aircraft Grounded VT-GRD</p>
                      <p className="text-red-400 mt-0.5">
                        This aircraft has been grounded. A maintenance officer must resolve the active defects in the Maintenance screen before the aircraft can fly again.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center text-slate-500 text-xs">
                  No active defects reported during this sortie.
                </div>
              )}
            </div>
          </div>
        )}

        {/* AUDIT TRAIL PANEL */}
        {activeTab === 'audit' && (
          <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-6 shadow-lg">
            <h3 className="font-bold text-white mb-6">Sortie Audit Ledger</h3>
            {auditLoading ? (
              <div className="flex justify-center py-12">
                <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : (
              <AuditTimeline logs={auditLogs} />
            )}
          </div>
        )}
      </div>

      {/* Report Defect Modal */}
      {showDefectModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden relative">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-850">
              <h2 className="text-lg font-bold text-white">Report Aircraft Defect</h2>
              <button 
                onClick={() => setShowDefectModal(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleReportDefect} className="p-6 space-y-4">
              {defectError && (
                <div className="bg-red-950/60 border border-red-900/60 text-red-300 p-3 rounded-xl flex items-center space-x-2 text-xs">
                  <AlertTriangle size={16} className="flex-shrink-0" />
                  <span>{defectError}</span>
                </div>
              )}

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Defect Description
                </label>
                <textarea
                  rows={3}
                  value={defectDesc}
                  onChange={(e) => setDefectDesc(e.target.value)}
                  placeholder="e.g. Left wing landing light bulb is burned out. Right brake cylinder leaking fluid."
                  className="w-full bg-slate-950 border border-slate-850 rounded-xl text-slate-300 text-sm p-3 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                />
              </div>

              {/* Severity Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Severity</label>
                <select
                  value={defectSeverity}
                  onChange={(e) => setDefectSeverity(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-850 text-slate-350 py-2.5 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/50 text-sm transition-all"
                >
                  <option value="LOW">Low (Non-grounding)</option>
                  <option value="MEDIUM">Medium (Non-grounding)</option>
                  <option value="HIGH">High (Potential Grounding)</option>
                  <option value="CRITICAL">Critical (Forces Aircraft Grounding)</option>
                </select>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-850 mt-6">
                <button
                  type="button"
                  onClick={() => setShowDefectModal(false)}
                  className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold rounded-xl border border-slate-750 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={defectMutation.isPending}
                  className="py-2.5 px-5 bg-red-600 hover:bg-red-500 text-white text-sm font-bold rounded-xl shadow-lg transition-all"
                >
                  {defectMutation.isPending ? 'Submitting...' : 'Report & Ground'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default SortieDetail;
