import React from 'react';
import { Link } from 'react-router-dom';
import { Sortie } from '../types/sortie';
import { useAuth } from '../hooks/useAuth';
import StatusBadge from './StatusBadge';
import { 
  Plane, Calendar, Clock, MapPin, User as UserIcon, ArrowRight,
  Play, CheckCircle, AlertTriangle, XCircle, Check
} from 'lucide-react';

interface SortieCardProps {
  sortie: Sortie;
  onAction: (sortieId: number, action: 'release' | 'airborne' | 'landed' | 'cancel' | 'close') => void;
  isActionLoading: boolean;
}

export const SortieCard: React.FC<SortieCardProps> = ({
  sortie,
  onAction,
  isActionLoading,
}) => {
  const { user, isDispatcher, isAdmin } = useAuth();
  
  const canManage = isDispatcher || isAdmin;
  const isAircraftGrounded = sortie.aircraft?.status === 'GROUNDED';

  // Format date helper
  const formatTime = (isoString: string) => {
    return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-5 shadow-lg backdrop-blur-sm hover:border-slate-600/80 transition-all flex flex-col justify-between">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <div className="bg-brand-950 text-brand-400 p-2 rounded-lg border border-brand-900">
              <Plane size={18} />
            </div>
            <div>
              <h3 className="font-bold text-slate-100">{sortie.sortie_number}</h3>
              <p className="text-xs text-slate-400">{sortie.lesson_type}</p>
            </div>
          </div>
          <StatusBadge status={sortie.status} />
        </div>

        {/* Details grid */}
        <div className="grid grid-cols-2 gap-4 mb-5 text-sm">
          {/* Cadet & Instructor */}
          <div className="space-y-2">
            <div className="flex items-center text-slate-300">
              <UserIcon size={14} className="mr-2 text-slate-500" />
              <span className="truncate">C: <span className="font-medium text-slate-200">{sortie.cadet?.full_name || 'Unassigned'}</span></span>
            </div>
            <div className="flex items-center text-slate-300">
              <UserIcon size={14} className="mr-2 text-slate-500" />
              <span className="truncate">I: <span className="font-medium text-slate-200">{sortie.instructor?.full_name || 'Unassigned'}</span></span>
            </div>
          </div>

          {/* Aircraft & Base */}
          <div className="space-y-2">
            <div className="flex items-center text-slate-300">
              <Plane size={14} className="mr-2 text-slate-500" />
              <span className="truncate">
                {sortie.aircraft?.registration || 'None'} 
                <span className="text-xs text-slate-500 ml-1">({sortie.aircraft?.aircraft_type})</span>
              </span>
            </div>
            <div className="flex items-center text-slate-300">
              <MapPin size={14} className="mr-2 text-slate-500" />
              <span className="font-medium text-slate-200">{sortie.aircraft?.base_id ? 'MFC' : 'MFC'}</span>
            </div>
          </div>
        </div>

        {/* Schedule */}
        <div className="bg-slate-900/40 border border-slate-800 p-3 rounded-lg flex items-center justify-between text-xs mb-5">
          <div className="flex items-center text-slate-400">
            <Calendar size={14} className="mr-1.5" />
            <span>{formatDate(sortie.scheduled_start)}</span>
          </div>
          <div className="flex items-center text-slate-400">
            <Clock size={14} className="mr-1.5" />
            <span>{formatTime(sortie.scheduled_start)} - {formatTime(sortie.scheduled_end)}</span>
          </div>
          {sortie.delay_minutes > 0 && (
            <div className="flex items-center text-amber-400 font-medium bg-amber-950/40 px-1.5 py-0.5 rounded border border-amber-900/60">
              <span>+{sortie.delay_minutes}m Delay</span>
            </div>
          )}
        </div>
      </div>

      {/* Footer / Actions */}
      <div className="flex items-center space-x-2 pt-2 border-t border-slate-700/40">
        <Link 
          to={`/sorties/${sortie.id}`}
          className="flex-1 text-center py-2 px-3 bg-slate-700/50 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-600/50 transition-colors flex items-center justify-center space-x-1"
        >
          <span>View Details</span>
          <ArrowRight size={14} />
        </Link>
        
        {/* Role-based action buttons */}
        {canManage && (
          <>
            {/* Release Sortie */}
            {sortie.status === 'SCHEDULED' && (
              <button
                onClick={() => onAction(sortie.id, 'release')}
                disabled={isActionLoading || isAircraftGrounded}
                title={isAircraftGrounded ? "Aircraft is grounded" : "Release Sortie"}
                className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1 ${
                  isAircraftGrounded 
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700' 
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-950/40'
                }`}
              >
                <Play size={14} />
                <span>Release</span>
              </button>
            )}

            {/* Mark Airborne */}
            {sortie.status === 'RELEASED' && (
              <button
                onClick={() => onAction(sortie.id, 'airborne')}
                disabled={isActionLoading}
                className="py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1 shadow-lg shadow-emerald-950/40"
              >
                <Plane size={14} />
                <span>Takeoff</span>
              </button>
            )}

            {/* Mark Landed */}
            {sortie.status === 'AIRBORNE' && (
              <button
                onClick={() => onAction(sortie.id, 'landed')}
                disabled={isActionLoading}
                className="py-2 px-3 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1 shadow-lg shadow-amber-950/40"
              >
                <Plane size={14} className="rotate-90" />
                <span>Land</span>
              </button>
            )}

            {/* Close Sortie */}
            {(sortie.status === 'TRAINING_APPROVED' || sortie.status === 'RECOVERY_REQUIRED') && (
              <button
                onClick={() => onAction(sortie.id, 'close')}
                disabled={isActionLoading}
                className="py-2 px-3 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1 shadow-lg shadow-teal-950/40"
              >
                <CheckCircle size={14} />
                <span>Close</span>
              </button>
            )}

            {/* Cancel Sortie */}
            {['SCHEDULED', 'RELEASED'].includes(sortie.status) && (
              <button
                onClick={() => onAction(sortie.id, 'cancel')}
                disabled={isActionLoading}
                className="p-2 bg-red-950/40 hover:bg-red-900/40 text-red-400 rounded-lg border border-red-900/60 transition-colors"
                title="Cancel Sortie"
              >
                <XCircle size={16} />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};
export default SortieCard;
