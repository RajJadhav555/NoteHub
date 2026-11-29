import React from "react";
import { Target, Plus, CheckCircle2, Circle, Trash2 } from "lucide-react/dist/esm/lucide-react";
import type { GroupGoal, ThemePalette } from "./types";

interface GoalsTabProps {
  groupGoals: GroupGoal[];
  activeTheme: ThemePalette;
  onOpenAddGoal: () => void;
  onToggleGoal: (goalId: number, completed: boolean) => void;
  onDeleteGoal: (goalId: number) => void;
}

export function GoalsTab({
  groupGoals,
  activeTheme,
  onOpenAddGoal,
  onToggleGoal,
  onDeleteGoal,
}: GoalsTabProps) {
  const completedCount = groupGoals.filter((g) => g.is_completed).length;

  return (
    <div className="flex-1 overflow-y-auto p-6 z-10">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-stone-900 dark:text-white flex items-center gap-2">
            <Target className="w-5 h-5" style={{ color: activeTheme.primary }} /> Study Goals
          </h3>
          <p className="text-xs text-stone-500 mt-1">
            {completedCount}/{groupGoals.length} completed
          </p>
        </div>
        <button
          onClick={onOpenAddGoal}
          className="flex items-center gap-1.5 px-4 py-2 text-white text-sm font-semibold rounded-xl shadow-lg transition hover:shadow-xl"
          style={{ background: activeTheme.primary, boxShadow: `0 4px 14px ${activeTheme.ring}` }}
        >
          <Plus className="w-4 h-4" /> Add Goal
        </button>
      </div>

      {groupGoals.length > 0 && (
        <div className="mb-6">
          <div className="h-2 bg-stone-200 dark:bg-stone-800 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${(completedCount / groupGoals.length) * 100}%`,
                background: activeTheme.primary,
              }}
            />
          </div>
        </div>
      )}

      {groupGoals.length === 0 ? (
        <div className="text-center py-16">
          <Target className="w-12 h-12 mx-auto mb-3 opacity-20 text-stone-400" />
          <p className="text-stone-500 text-sm">No study goals yet.</p>
          <p className="text-stone-400 text-xs mt-1">Create collaborative tasks for your group.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {groupGoals.map((goal) => {
            const assigneeName = goal.assigned_to_name || goal.assigned_name;
            return (
              <div
                key={goal.id}
                className={`flex items-center gap-3 p-4 rounded-xl border transition group ${
                  goal.is_completed
                    ? "bg-stone-50 dark:bg-stone-900/30 border-stone-200 dark:border-stone-800 opacity-60"
                    : "bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 hover:shadow-sm"
                }`}
              >
                <button onClick={() => onToggleGoal(goal.id, goal.is_completed)} className="shrink-0">
                  {goal.is_completed ? (
                    <CheckCircle2 className="w-6 h-6" style={{ color: activeTheme.primary }} />
                  ) : (
                    <Circle className="w-6 h-6 text-stone-300 dark:text-stone-600 hover:text-stone-500 transition" />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <h4
                    className={`font-semibold text-sm ${
                      goal.is_completed
                        ? "line-through text-stone-400"
                        : "text-stone-900 dark:text-white"
                    }`}
                  >
                    {goal.title}
                  </h4>
                  {goal.description && (
                    <p className="text-xs text-stone-500 mt-0.5 truncate">{goal.description}</p>
                  )}
                  <div className="flex items-center gap-2 mt-1.5">
                    {assigneeName && (
                      <span
                        className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                        style={{ background: activeTheme.light, color: activeTheme.text }}
                      >
                        👤 {assigneeName}
                      </span>
                    )}
                    <span className="text-[10px] text-stone-400">
                      {new Date(goal.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => onDeleteGoal(goal.id)}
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
