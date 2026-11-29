import React from "react";
import { BookOpen, Pin, Download, Trash2 } from "lucide-react/dist/esm/lucide-react";
import type { LibraryNote, ThemePalette } from "./types";

interface LibraryTabProps {
  libraryNotes: LibraryNote[];
  activeTheme: ThemePalette;
  onCardClick: (noteId: number) => void;
  onDownloadNote: (note: LibraryNote) => void;
  onUnpinNote: (noteId: number) => void;
}

export function LibraryTab({
  libraryNotes,
  activeTheme,
  onCardClick,
  onDownloadNote,
  onUnpinNote,
}: LibraryTabProps) {
  return (
    <div className="flex-1 overflow-y-auto p-6 z-10">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-stone-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5" style={{ color: activeTheme.primary }} /> Shared Library
          </h3>
          <p className="text-xs text-stone-500 mt-1">Pinned notes shared by group members</p>
        </div>
      </div>

      {libraryNotes.length === 0 ? (
        <div className="text-center py-16">
          <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-20 text-stone-400" />
          <p className="text-stone-500 text-sm">No pinned notes yet.</p>
          <p className="text-stone-400 text-xs mt-1">
            Pin notes from your Notes page to share with the group.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {libraryNotes.map((note) => (
            <div
              key={note.id}
              onClick={() => onCardClick(note.note_id)}
              className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl p-4 shadow-sm hover:shadow-md transition group cursor-pointer"
            >
              <div className="flex items-start justify-between mb-2">
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center"
                  style={{ background: activeTheme.light }}
                >
                  <Pin className="w-4 h-4" style={{ color: activeTheme.primary }} />
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDownloadNote(note);
                    }}
                    className="p-1.5 text-stone-400 hover:text-indigo-500 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition"
                    title="Download Note"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onUnpinNote(note.note_id);
                    }}
                    className="p-1.5 text-stone-400 hover:text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition"
                    title="Unpin from Library"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <h4 className="font-bold text-sm text-stone-900 dark:text-white truncate">{note.title}</h4>
              {note.subject && (
                <span
                  className="text-[10px] font-medium px-2 py-0.5 rounded-full mt-1 inline-block"
                  style={{ background: activeTheme.light, color: activeTheme.text }}
                >
                  {note.subject}
                </span>
              )}
              <p className="text-[10px] text-stone-400 mt-2">
                Pinned by {note.pinned_by_name} · {new Date(note.pinned_at).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
