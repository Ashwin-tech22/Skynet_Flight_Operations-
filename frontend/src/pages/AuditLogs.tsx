import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAuditLogs } from '../api/auditLogs';
import AuditTimeline from '../components/AuditTimeline';
import { ShieldCheck, Filter, RefreshCw, Layers, UserCheck } from 'lucide-react';

export const AuditLogs: React.FC = () => {
  const [entityFilter, setEntityFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  const { data: logs = [], isLoading, refetch } = useQuery({
    queryKey: ['audit-logs', entityFilter, roleFilter, actionFilter],
    queryFn: () => getAuditLogs({
      entity_type: entityFilter || undefined,
      actor_role: roleFilter || undefined,
      action: actionFilter || undefined
    })
  });

  const uniqueRoles = ['ADMIN', 'DISPATCHER', 'INSTRUCTOR', 'CFI', 'CADET', 'MAINTENANCE_OFFICER'];
  const uniqueEntities = ['SORTIE', 'AIRCRAFT', 'DEFECT', 'TRAINING_PROGRESS'];
  const uniqueActions = [
    'SORTIE_CREATED', 'SORTIE_RELEASED', 'SORTIE_AIRBORNE', 'SORTIE_LANDED',
    'SORTIE_CLOSED', 'SORTIE_CANCELLED', 'TRAINING_SUBMITTED', 'TRAINING_APPROVED',
    'TRAINING_REJECTED', 'AIRCRAFT_GROUNDED', 'AIRCRAFT_READY', 'DEFECT_REPORTED', 'DEFECT_RESOLVED'
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">System Audit Ledger</h1>
          <p className="text-sm text-slate-400">Security audit logs, state transitions, and operator logs.</p>
        </div>
        <button
          onClick={() => refetch()}
          className="flex items-center space-x-2 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold rounded-xl border border-slate-700/60 transition-all shadow-md self-start"
        >
          <RefreshCw size={16} />
          <span>Refresh Ledger</span>
        </button>
      </div>

      {/* Filter Options Widget */}
      <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Entity Type Filter */}
        <div className="space-y-1">
          <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1 flex items-center">
            <Layers size={12} className="mr-1" /> Entity Target
          </label>
          <select
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="w-full bg-slate-950 border border-slate-850 text-slate-300 py-2.5 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/50 text-sm transition-all"
          >
            <option value="">All Entities</option>
            {uniqueEntities.map((ent) => (
              <option key={ent} value={ent}>{ent}</option>
            ))}
          </select>
        </div>

        {/* Actor Role Filter */}
        <div className="space-y-1">
          <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1 flex items-center">
            <UserCheck size={12} className="mr-1" /> Operator Role
          </label>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="w-full bg-slate-950 border border-slate-850 text-slate-300 py-2.5 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/50 text-sm transition-all"
          >
            <option value="">All Roles</option>
            {uniqueRoles.map((role) => (
              <option key={role} value={role}>{role.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>

        {/* Action Type Filter */}
        <div className="space-y-1">
          <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1 flex items-center">
            <Filter size={12} className="mr-1" /> Action Event
          </label>
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="w-full bg-slate-950 border border-slate-850 text-slate-300 py-2.5 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/50 text-sm transition-all"
          >
            <option value="">All Actions</option>
            {uniqueActions.map((act) => (
              <option key={act} value={act}>{act.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Audit Logs list */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        {isLoading ? (
          <div className="flex justify-center py-24">
            <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <AuditTimeline logs={logs} />
        )}
      </div>
    </div>
  );
};
export default AuditLogs;
