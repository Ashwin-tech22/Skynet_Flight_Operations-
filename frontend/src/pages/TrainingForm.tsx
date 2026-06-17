import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSortie } from '../api/sorties';
import { submitTrainingProgress } from '../api/trainingProgress';
import { useAuth } from '../hooks/useAuth';
import { Award, ChevronLeft, AlertCircle, Save, Star } from 'lucide-react';

export const TrainingForm: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const sortieId = parseInt(id || '0');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  // Form State
  const [maneuver, setManeuver] = useState<number>(4);
  const [communication, setCommunication] = useState<number>(4);
  const [sa, setSa] = useState<number>(4);
  const [remarks, setRemarks] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  // Query details of the sortie
  const { data: sortie, isLoading } = useQuery({
    queryKey: ['sortie', sortieId],
    queryFn: () => getSortie(sortieId),
    enabled: sortieId > 0
  });

  const submitMutation = useMutation({
    mutationFn: submitTrainingProgress,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sortie', sortieId] });
      queryClient.invalidateQueries({ queryKey: ['training-progress', sortieId] });
      navigate(`/sorties/${sortieId}`);
    },
    onError: (err: any) => {
      setError(err.response?.data?.detail || 'Failed to submit training evaluation.');
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remarks) {
      setError('Please add detailed instructor remarks about this flight lesson.');
      return;
    }

    if (!sortie) return;

    submitMutation.mutate({
      sortie_id: sortie.id,
      cadet_id: sortie.cadet_id || 0,
      instructor_id: user?.id || 0,
      lesson_type: sortie.lesson_type,
      maneuver_score: maneuver,
      communication_score: communication,
      situational_awareness_score: sa,
      remarks,
    });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-24">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!sortie) {
    return (
      <div className="bg-red-950/40 border border-red-900/40 p-6 rounded-2xl text-center max-w-xl mx-auto my-12 text-red-300">
        <AlertCircle size={36} className="mx-auto mb-2 text-red-500" />
        <h2 className="text-lg font-bold">Sortie Registry Not Found</h2>
        <Link to="/sorties" className="mt-4 inline-flex items-center text-xs font-bold text-brand-400 hover:underline">
          <ChevronLeft size={16} className="mr-1" /> Back to Sortie Board
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Back Link */}
      <Link to={`/sorties/${sortieId}`} className="inline-flex items-center text-xs font-bold text-slate-400 hover:text-slate-200 transition-colors">
        <ChevronLeft size={16} className="mr-1" />
        Back to Sortie Details
      </Link>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        {/* Header */}
        <div className="flex items-start space-x-3 mb-6">
          <div className="bg-brand-950 border border-brand-900 text-brand-400 p-3.5 rounded-xl">
            <Award size={24} />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-white tracking-tight">Log Flight Evaluation</h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Sortie: <span className="font-semibold text-slate-300">{sortie.sortie_number}</span> | Cadet: <span className="font-semibold text-slate-300">{sortie.cadet?.full_name}</span>
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 bg-red-950/60 border border-red-900/60 text-red-300 p-3 rounded-xl flex items-center space-x-2 text-xs">
            <AlertCircle size={16} className="flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Scoring Fields */}
          {[
            { label: 'Maneuver Execution', desc: 'Pre-flight planning, checklists, aircraft handling, steep turns, stall recoveries, and landing precision.', val: maneuver, setVal: setManeuver },
            { label: 'ATC Communications', desc: 'Radio technique, transmission clarity, callsign usage, reading back clearances, and coordination.', val: communication, setVal: setCommunication },
            { label: 'Situational Awareness', desc: 'Scan patterns, altitude/airspeed monitoring, airspace boundary checks, traffic awareness, and weather watch.', val: sa, setVal: setSa }
          ].map((field, idx) => (
            <div key={idx} className="bg-slate-950/50 border border-slate-850 p-5 rounded-xl space-y-3">
              <div>
                <h3 className="text-sm font-bold text-slate-200">{field.label}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{field.desc}</p>
              </div>

              {/* Star / Number grading selector */}
              <div className="flex items-center space-x-4">
                <div className="flex space-x-2">
                  {[1, 2, 3, 4, 5].map((num) => {
                    const isSelected = num <= field.val;
                    return (
                      <button
                        type="button"
                        key={num}
                        onClick={() => field.setVal(num)}
                        className={`p-1 rounded transition-all hover:scale-110 ${
                          isSelected ? 'text-brand-400' : 'text-slate-700'
                        }`}
                      >
                        <Star size={20} fill={isSelected ? 'currentColor' : 'none'} />
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs font-bold text-slate-400">Score: {field.val} / 5</span>
              </div>
            </div>
          ))}

          {/* Remarks */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
              Instructor Remarks & Flight Summary
            </label>
            <p className="text-[11px] text-slate-500">Provide feedback on cadet performance, failures, or remedial actions.</p>
            <textarea
              rows={4}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Cadet Arjun executed steep turns beautifully. Stall recovery was sharp but communication with Mumbai Tower needs more assertiveness during final approach."
              className="w-full bg-slate-950 border border-slate-850 rounded-xl text-slate-350 text-sm p-4 focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500/80 transition-colors"
            />
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-850 mt-8">
            <Link
              to={`/sorties/${sortieId}`}
              className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold rounded-xl border border-slate-750 transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitMutation.isPending}
              className="py-2.5 px-5 bg-brand-600 hover:bg-brand-500 text-white text-sm font-bold rounded-xl shadow-lg shadow-brand-950/20 transition-all flex items-center space-x-2"
            >
              {submitMutation.isPending ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Save size={16} />
                  <span>Submit Flight Grading</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
export default TrainingForm;
