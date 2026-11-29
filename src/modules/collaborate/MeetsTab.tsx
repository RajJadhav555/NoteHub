import React from "react";
import { Calendar, Plus, Clock, Trash2 } from "lucide-react/dist/esm/lucide-react";
import type { GroupMeet, ThemePalette } from "./types";

interface MeetsTabProps {
  groupMeets: GroupMeet[];
  activeTheme: ThemePalette;
  onOpenAddMeet: () => void;
  onDeleteMeet: (meetId: number) => void;
}

export function MeetsTab({
  groupMeets,
  activeTheme,
  onOpenAddMeet,
  onDeleteMeet,
}: MeetsTabProps) {
  return (
    <div className="flex-1 overflow-y-auto p-6 z-10">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-stone-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-5 h-5" style={{ color: activeTheme.primary }} /> Study Meets
          </h3>
          <p className="text-xs text-stone-500 mt-1">Upcoming study sessions</p>
        </div>
        <button
          onClick={onOpenAddMeet}
          className="flex items-center gap-1.5 px-4 py-2 text-white text-sm font-semibold rounded-xl shadow-lg transition hover:shadow-xl"
          style={{ background: activeTheme.primary, boxShadow: `0 4px 14px ${activeTheme.ring}` }}
        >
          <Plus className="w-4 h-4" /> Schedule Meet
        </button>
      </div>

      {groupMeets.length === 0 ? (
        <div className="text-center py-16">
          <Calendar className="w-12 h-12 mx-auto mb-3 opacity-20 text-stone-400" />
          <p className="text-stone-500 text-sm">No upcoming meets.</p>
          <p className="text-stone-400 text-xs mt-1">Schedule a voice or video study session.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {groupMeets.map((meet) => {
            const dt = new Date(meet.scheduled_at);
            const isToday = dt.toDateString() === new Date().toDateString();
            return (
              <div
                key={meet.id}
                className="flex items-center gap-4 p-4 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl hover:shadow-sm transition group"
              >
                <div
                  className="w-14 h-14 rounded-xl flex flex-col items-center justify-center shrink-0"
                  style={{ background: activeTheme.light }}
                >
                  <span className="text-[10px] font-bold uppercase" style={{ color: activeTheme.text }}>
                    {dt.toLocaleDateString("en", { month: "short" })}
                  </span>
                  <span className="text-lg font-black leading-tight" style={{ color: activeTheme.text }}>
                    {dt.getDate()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-sm text-stone-900 dark:text-white flex items-center gap-2">
                    {meet.title}
                    {isToday && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 animate-pulse">
                        TODAY
                      </span>
                    )}
                  </h4>
                  {meet.description && (
                    <p className="text-xs text-stone-500 truncate mt-0.5">{meet.description}</p>
                  )}
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className="text-[10px] font-medium text-stone-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                    <span className="text-[10px] font-medium text-stone-500">
                      {meet.duration_minutes}min
                    </span>
                    <span
                      className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                      style={{ background: activeTheme.light, color: activeTheme.text }}
                    >
                      {meet.meet_type === "video" ? "📹 Video" : "🔊 Voice"}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => onDeleteMeet(meet.id)}
                  className="p-1.5 text-stone-400 hover:text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition opacity-0 group-hover:opacity-100 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
