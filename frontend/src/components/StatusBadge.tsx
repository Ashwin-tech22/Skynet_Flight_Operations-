import React from 'react';

interface StatusBadgeProps {
  status: string;
}

const statusStyles: Record<string, string> = {
  // Sortie & Aircraft Statuses
  SCHEDULED: 'bg-blue-950 text-blue-300 border border-blue-800/60',
  RELEASED: 'bg-indigo-950 text-indigo-300 border border-indigo-800/60',
  AIRBORNE: 'bg-emerald-950 text-emerald-300 border border-emerald-800/60 animate-pulse',
  LANDED: 'bg-slate-800 text-slate-300 border border-slate-700/60',
  TRAINING_SUBMITTED: 'bg-amber-950/80 text-amber-300 border border-amber-800/60',
  TRAINING_APPROVED: 'bg-teal-950 text-teal-300 border border-teal-800/60',
  CLOSED: 'bg-slate-900 text-slate-400 border border-slate-800/60',
  CANCELLED: 'bg-red-950/80 text-red-300 border border-red-950',
  AIRCRAFT_GROUNDED: 'bg-red-950 text-red-300 border border-red-800/60 font-bold',
  RECOVERY_REQUIRED: 'bg-orange-950 text-orange-300 border border-orange-800/60 font-bold',
  
  // Aircraft specific statuses
  READY: 'bg-emerald-950 text-emerald-300 border border-emerald-800/60',
  GROUNDED: 'bg-red-950 text-red-300 border border-red-800/60 font-bold',
  MAINTENANCE: 'bg-amber-950/80 text-amber-300 border border-amber-800/60',

  // Training specific statuses
  DRAFT: 'bg-slate-800 text-slate-300 border border-slate-700/60',
  SUBMITTED: 'bg-amber-950/80 text-amber-300 border border-amber-800/60',
  APPROVED: 'bg-teal-950 text-teal-300 border border-teal-800/60',
  REJECTED: 'bg-red-950/80 text-red-300 border border-red-950',

  // Defect statuses
  ACTIVE: 'bg-red-950 text-red-300 border border-red-800/60 font-bold',
  RESOLVED: 'bg-emerald-950 text-emerald-300 border border-emerald-800/60',
  
  // Defect severities
  LOW: 'bg-slate-800 text-slate-300 border border-slate-700/60',
  MEDIUM: 'bg-blue-950 text-blue-300 border border-blue-800/60',
  HIGH: 'bg-orange-950 text-orange-300 border border-orange-800/60 font-bold',
  CRITICAL: 'bg-red-950 text-red-300 border border-red-800/60 font-bold animate-bounce',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const normalizedStatus = status.toUpperCase();
  const style = statusStyles[normalizedStatus] || 'bg-slate-800 text-slate-300 border border-slate-700';

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide shadow-sm ${style}`}>
      <span className="w-1.5 h-1.5 mr-1.5 rounded-full bg-current opacity-75"></span>
      {status.replace('_', ' ')}
    </span>
  );
};
export default StatusBadge;
