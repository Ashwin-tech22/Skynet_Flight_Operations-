import React from 'react';
import { AuditLog } from '../types/trainingProgress';
import { Clock, User, ArrowRight, Activity } from 'lucide-react';

interface AuditTimelineProps {
  logs: AuditLog[];
}

export const AuditTimeline: React.FC<AuditTimelineProps> = ({ logs }) => {
  if (logs.length === 0) {
    return (
      <div className="bg-slate-800/40 border border-slate-700/40 rounded-xl p-8 text-center text-slate-400">
        <Activity size={24} className="mx-auto mb-2 text-slate-500" />
        <p className="text-sm">No audit logs recorded for this entity yet.</p>
      </div>
    );
  }

  // Format date helper
  const formatDateTime = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleString([], { 
      month: 'short', 
      day: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getActionColor = (action: string) => {
    if (action.includes('CREATED')) return 'text-blue-400 bg-blue-950 border-blue-900';
    if (action.includes('RELEASED')) return 'text-indigo-400 bg-indigo-950 border-indigo-900';
    if (action.includes('AIRBORNE')) return 'text-emerald-400 bg-emerald-950 border-emerald-900';
    if (action.includes('LANDED')) return 'text-slate-400 bg-slate-900 border-slate-800';
    if (action.includes('SUBMITTED')) return 'text-amber-400 bg-amber-950 border-amber-900';
    if (action.includes('APPROVED')) return 'text-teal-400 bg-teal-950 border-teal-900';
    if (action.includes('REJECTED')) return 'text-red-400 bg-red-950 border-red-900';
    if (action.includes('GROUNDED')) return 'text-rose-400 bg-rose-950 border-rose-900';
    if (action.includes('READY')) return 'text-emerald-400 bg-emerald-950 border-emerald-900';
    if (action.includes('CLOSED')) return 'text-slate-500 bg-slate-950 border-slate-900';
    return 'text-slate-300 bg-slate-800 border-slate-700';
  };

  return (
    <div className="relative border-l border-slate-700/60 ml-4 py-2 space-y-8">
      {logs.map((log) => {
        const badgeColor = getActionColor(log.action);
        
        return (
          <div key={log.id} className="relative pl-8 group">
            {/* Timeline Circle */}
            <div className={`absolute -left-[11px] top-1 w-5 h-5 rounded-full border-2 flex items-center justify-center ${badgeColor} transition-transform group-hover:scale-110 shadow-md`}>
              <div className="w-1.5 h-1.5 rounded-full bg-current"></div>
            </div>

            {/* Audit Log Card */}
            <div className="bg-slate-800/30 border border-slate-800/80 rounded-xl p-4 hover:border-slate-700/80 transition-colors">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
                <span className="text-sm font-bold tracking-wide text-slate-200">
                  {log.action.replace(/_/g, ' ')}
                </span>
                <div className="flex items-center text-xs text-slate-500 space-x-1">
                  <Clock size={12} />
                  <span>{formatDateTime(log.created_at)}</span>
                </div>
              </div>

              {/* Actor */}
              <div className="flex items-center text-xs text-slate-400 mb-2 space-x-2">
                <User size={12} className="text-slate-500" />
                <span>By:</span>
                <span className="font-semibold text-slate-300">{log.actor_name}</span>
                <span className="px-1.5 py-0.2 bg-slate-800 rounded text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  {log.actor_role}
                </span>
              </div>

              {/* Value Changes */}
              {(log.old_value || log.new_value) && (
                <div className="mt-3 text-xs bg-slate-900/60 border border-slate-800/50 p-2.5 rounded-lg flex items-center flex-wrap gap-2 text-slate-400">
                  {log.old_value && (
                    <>
                      <span className="bg-red-950/40 text-red-400 px-1.5 py-0.5 rounded border border-red-900/40 line-through">
                        {log.old_value}
                      </span>
                      <ArrowRight size={12} className="text-slate-600" />
                    </>
                  )}
                  {log.new_value && (
                    <span className="bg-emerald-950/40 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-900/40">
                      {log.new_value}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
export default AuditTimeline;
