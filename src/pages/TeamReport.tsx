import React, { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, ArrowLeft, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAccess } from '../lib/access';
import { useLoad } from '../hooks/useLoad';
import { COMPANY_STATUSES, errorMessage, loadContacts } from '../lib/data';
import { ErrorNote, PageState } from '../components/ui/States';

const inputClass = 'w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:border-primary outline-none bg-white';

/** Adds a dated note to one company, and can update its status. */
export const TeamReport = () => {
  const navigate = useNavigate();
  const { season, canEdit } = useAccess();
  const load = useCallback(() => loadContacts('companies', season.id), [season.id]);
  const { data, error: loadError, reload } = useLoad(load);
  const [companyId, setCompanyId] = useState('');
  const [status, setStatus] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  if (!data) return <PageState error={loadError} reload={reload} />;
  const companies = data.filter(canEdit).sort((a, b) => a.name.localeCompare(b.name));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) return setError('Write a note.');
    setSaving(true);
    setError(undefined);
    // Read the latest notes first, so a change made elsewhere is kept.
    const latest = await supabase.from('companies').select('notes').eq('id', Number(companyId)).single();
    const entry = `[${new Date().toISOString().slice(0, 10)}] ${notes.trim()}`;
    const result = latest.error
      ? latest
      : await supabase
          .from('companies')
          .update({ notes: [latest.data.notes, entry].filter(Boolean).join('\n'), ...(status ? { status } : {}) })
          .eq('id', Number(companyId))
          .select('id');
    setSaving(false);
    if (result.error) return setError(errorMessage(result.error));
    if (Array.isArray(result.data) && !result.data.length) return setError('Nothing was saved. You may no longer have access to this company.');
    navigate('/teams');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <button onClick={() => navigate('/teams')} className="flex items-center gap-2 min-h-11 text-gray-500 hover:text-text transition-colors">
        <ArrowLeft size={18} /> Back to Teams
      </button>

      <div className="glass-card p-4 md:p-8">
        <h1 className="text-2xl font-bold mb-2">Contact Report</h1>
        <p className="text-sm text-gray-500 mb-6">Your note is added to the company, with today&apos;s date.</p>

        {companies.length === 0 ? (
          <p className="text-gray-600">There is no company you can edit in {season.name}.</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <ErrorNote>{error}</ErrorNote>
            <div>
              <label htmlFor="report-company" className="block text-sm font-medium text-gray-700 mb-1">Company</label>
              <select id="report-company" className={inputClass} value={companyId} onChange={(e) => setCompanyId(e.target.value)} required>
                <option value="">Select a company</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.status ?? 'pending'})</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="report-status" className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select id="report-status" className={inputClass} value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">Keep current status</option>
                {COMPANY_STATUSES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="report-notes" className="block text-sm font-medium text-gray-700 mb-1">Notes / Status Update</label>
              <textarea id="report-notes" rows={4} maxLength={2000} className={inputClass} placeholder="Call summary, next steps, etc." value={notes} onChange={(e) => setNotes(e.target.value)} required />
            </div>
            <button type="submit" disabled={saving} className="w-full py-3 bg-primary text-white rounded-lg font-medium hover:bg-blue-600 transition-colors flex items-center justify-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 className="animate-spin" /> : <><Save size={18} /> Save Report</>}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
