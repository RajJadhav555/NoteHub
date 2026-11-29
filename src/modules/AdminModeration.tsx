import React, { useState } from 'react';
import { Shield, CheckCircle, XCircle, Trash2, FileText, AlertCircle, Eye } from 'lucide-react/dist/esm/lucide-react';
import { useToast } from '../components/ToastProvider';
import { NotePreviewModal } from '../components/NotePreviewModal';
import { notesAPI } from '../services/api';

type QueueFilter = 'pending' | 'verified' | 'rejected' | 'all';

export function AdminModerationPage({ notes, onVerify, onDeleteNote, userProfile, onRateUpdate }) {
  const { toast, confirm } = useToast();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<QueueFilter>('pending');
  const [previewNote, setPreviewNote] = useState<any>(null);

  const allNotes = notes || [];
  const pendingNotes = allNotes.filter((n) => !n.verified && n.verification_status !== 'rejected');
  const verifiedNotes = allNotes.filter((n) => n.verified);
  const rejectedNotes = allNotes.filter((n) => !n.verified && n.verification_status === 'rejected');

  const visibleNotes =
    filter === 'pending'
      ? pendingNotes
      : filter === 'verified'
      ? verifiedNotes
      : filter === 'rejected'
      ? rejectedNotes
      : allNotes;

  const handleDecisionClick = async (noteId: number, approve: boolean) => {
    try {
      setBusyId(noteId);
      setError(null);
      await onVerify(noteId, approve);
      toast.success(approve ? 'Note approved and published' : 'Note marked as rejected');
    } catch (err: any) {
      setError(err?.message || 'Verification update failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteClick = async (noteId: number) => {
    const confirmed = await confirm({
      title: 'Delete Note',
      message: 'Delete this note permanently from database and storage? This cannot be undone.',
      confirmText: 'Delete',
      danger: true,
    });
    if (!confirmed) return;
    try {
      setBusyId(noteId);
      setError(null);
      await notesAPI.deleteNote(noteId);
      if (onDeleteNote) onDeleteNote(noteId);
      if (previewNote?.id === noteId) setPreviewNote(null);
      toast.success('Note deleted');
    } catch (err: any) {
      setError(err?.message || 'Deletion failed');
    } finally {
      setBusyId(null);
    }
  };

  const tabs: { key: QueueFilter; label: string; count: number }[] = [
    { key: 'pending', label: 'Pending Review', count: pendingNotes.length },
    { key: 'verified', label: 'Verified', count: verifiedNotes.length },
    { key: 'rejected', label: 'Rejected', count: rejectedNotes.length },
    { key: 'all', label: 'All Notes', count: allNotes.length },
  ];

  return (
    <div className="pt-24 pb-12 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto min-h-screen">
      <div className="flex items-center gap-3 mb-6">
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

      {/* Queue Filter Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 border ${
              filter === tab.key
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                : 'bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                filter === tab.key ? 'bg-white/20 text-white' : 'bg-stone-100 dark:bg-stone-800 text-stone-500 dark:text-stone-400'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 flex items-center gap-2 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-4">
        {visibleNotes.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-center text-stone-500">
            {filter === 'pending' ? 'All notes are reviewed and up to date.' : `No ${filter} notes found.`}
          </div>
        ) : (
          visibleNotes.map((note) => {
            const isRejected = !note.verified && note.verification_status === 'rejected';
            const statusBadge = note.verified
              ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300'
              : isRejected
              ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
              : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300';
            const statusText = note.verified ? 'Verified' : isRejected ? 'Rejected' : 'Pending';

            return (
              <div key={note.id} className="p-5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <FileText className="w-5 h-5 text-indigo-500 mt-1 shrink-0" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-stone-900 dark:text-white truncate">{note.title}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${statusBadge}`}>
                        {statusText}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                      {note.subject} • Uploaded by {note.uploader_name || 'Student'} • AI Score: {note.ai_verification_score ?? 'N/A'}
                      {note.plagiarism_score != null ? ` • Originality: ${note.plagiarism_score}%` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewNote(note)}
                    className="px-3.5 py-2 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 text-xs font-bold flex items-center gap-1.5 transition"
                  >
                    <Eye className="w-4 h-4" /> Preview
                  </button>
                  {!note.verified && (
                    <button
                      type="button"
                      disabled={busyId === note.id}
                      onClick={() => handleDecisionClick(note.id, true)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 transition"
                    >
                      <CheckCircle className="w-4 h-4" /> Approve
                    </button>
                  )}
                  {!isRejected && (
                    <button
                      type="button"
                      disabled={busyId === note.id}
                      onClick={() => handleDecisionClick(note.id, false)}
                      className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 transition"
                    >
                      <XCircle className="w-4 h-4" /> Reject
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === note.id}
                    onClick={() => handleDeleteClick(note.id)}
                    className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 transition"
                  >
                    <Trash2 className="w-4 h-4" /> Delete
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <NotePreviewModal
        note={previewNote}
        isOpen={!!previewNote}
        onClose={() => setPreviewNote(null)}
        onDownload={() => {}}
        userProfile={userProfile}
        onRateUpdate={(noteId, newRating) => {
          if (onRateUpdate) onRateUpdate(noteId, newRating);
          setPreviewNote((prev: any) => (prev ? { ...prev, rating: newRating } : prev));
        }}
      />
    </div>
  );
}
