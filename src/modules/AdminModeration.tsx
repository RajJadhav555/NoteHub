import React, { useState } from 'react';
import { Shield, CheckCircle, Trash2, FileText, AlertCircle } from 'lucide-react/dist/esm/lucide-react';
import { useToast } from '../components/ToastProvider';

export function AdminModerationPage({ notes, onVerify, onDeleteNote }) {
  const { toast, confirm } = useToast();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pendingNotes = (notes || []).filter((n) => !n.verified);
  const verifiedNotes = (notes || []).filter((n) => n.verified);

  const handleVerifyClick = async (noteId: number) => {
    try {
      setBusyId(noteId);
      setError(null);
      await onVerify(noteId);
    } catch (err: any) {
      setError(err?.message || 'Verification failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteClick = async (noteId: number) => {
    const confirmed = await confirm({
      title: 'Delete Note',
      message: 'Delete this note permanently? This cannot be undone.',
      confirmText: 'Delete',
      danger: true,
    });
    if (!confirmed) return;
    try {
      setBusyId(noteId);
      setError(null);
      await onDeleteNote(noteId);
      toast.success('Note deleted');
    } catch (err: any) {
      setError(err?.message || 'Deletion failed');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="pt-24 pb-12 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto min-h-screen">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
          <Shield className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl font-bold font-heading text-stone-900 dark:text-white">Admin Moderation Console</h1>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            Review pending notes ({pendingNotes.length}) and manage verified library content ({verifiedNotes.length})
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 flex items-center gap-2 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-4">
        <h2 className="text-lg font-bold text-stone-900 dark:text-white">Pending Review Queue</h2>
        {pendingNotes.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-center text-stone-500">
            All notes are reviewed and up to date.
          </div>
        ) : (
          pendingNotes.map((note) => (
            <div key={note.id} className="p-5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <FileText className="w-5 h-5 text-amber-500 mt-1 shrink-0" />
                <div>
                  <h3 className="font-bold text-stone-900 dark:text-white">{note.title}</h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    {note.subject} • Uploaded by {note.uploader_name || 'Student'} • AI Score: {note.ai_verification_score ?? 'N/A'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  disabled={busyId === note.id}
                  onClick={() => handleVerifyClick(note.id)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <CheckCircle className="w-4 h-4" /> Approve
                </button>
                <button
                  disabled={busyId === note.id}
                  onClick={() => handleDeleteClick(note.id)}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" /> Reject & Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
