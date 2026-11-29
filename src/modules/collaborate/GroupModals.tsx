import React from "react";
import {
  X,
  Search,
  CircleHelp as HelpCircle,
  Settings,
  Target,
  Calendar,
  Palette,
  Lock,
  Unlock,
  Users,
  Crown,
} from "lucide-react/dist/esm/lucide-react";
import {
  THEME_COLORS,
  EMOJI_OPTIONS,
  type StudyGroup,
  type ThemePalette,
} from "./types";

interface GroupModalsProps {
  activeGroup: StudyGroup | undefined;
  activeTheme: ThemePalette;
  userProfile: any;
  isCreator: boolean;
  isSiteAdmin: boolean;
  canManageMembers: boolean;
  canInvite: boolean;
  canDeleteGroup: boolean;

  showCreateGroupModal: boolean;
  newGroupName: string;
  newGroupSubject: string;
  setNewGroupName: (v: string) => void;
  setNewGroupSubject: (v: string) => void;
  onCloseCreateGroup: () => void;
  onCreateGroup: () => void;

  allStudents: any[];
  filteredStudents: any[];
  studentSearch: string;
  setStudentSearch: (v: string) => void;
  onFocusLoadStudents: () => void;
  selectedInvites: number[];
  toggleInviteSelect: (uid: number) => void;
  pendingGroupInvites: any[];
  inviteStatus: string | null;
  onSendInvites: () => void;

  showHelpModal: boolean;
  helpSubject: string;
  helpMessage: string;
  setHelpSubject: (v: string) => void;
  setHelpMessage: (v: string) => void;
  onCloseHelpModal: () => void;
  onSubmitHelp: () => void;

  showGroupAdminModal: boolean;
  groupMembers: any[];
  onlineUsers: any[];
  onCloseGroupAdminModal: () => void;
  onKickMember: (targetUserId: number) => void;
  onLeaveGroup: () => void;
  onDeleteGroup: () => void;

  showAddGoalModal: boolean;
  newGoalTitle: string;
  newGoalDesc: string;
  newGoalAssignee: number | null;
  setNewGoalTitle: (v: string) => void;
  setNewGoalDesc: (v: string) => void;
  setNewGoalAssignee: (v: number | null) => void;
  onCloseAddGoalModal: () => void;
  onAddGoal: () => void;

  showAddMeetModal: boolean;
  newMeetTitle: string;
  newMeetDesc: string;
  newMeetDate: string;
  newMeetDuration: number;
  newMeetType: string;
  setNewMeetTitle: (v: string) => void;
  setNewMeetDesc: (v: string) => void;
  setNewMeetDate: (v: string) => void;
  setNewMeetDuration: (v: number) => void;
  setNewMeetType: (v: string) => void;
  onCloseAddMeetModal: () => void;
  onAddMeet: () => void;

  showSettingsModal: boolean;
  settingsTheme: string;
  settingsEmoji: string;
  settingsPrivate: boolean;
  settingsAllowInvites: boolean;
  setSettingsTheme: (v: string) => void;
  setSettingsEmoji: (v: string) => void;
  setSettingsPrivate: (v: boolean) => void;
  setSettingsAllowInvites: (v: boolean) => void;
  onCloseSettingsModal: () => void;
  onSaveSettings: () => void;
  onPromoteMember: (targetUserId: number, isAdmin: boolean) => void;
}

export function GroupModals(props: GroupModalsProps) {
  const {
    activeGroup,
    activeTheme,
    userProfile,
    isCreator,
    isSiteAdmin,
    canManageMembers,
    canInvite,
    canDeleteGroup,
  } = props;

  return (
    <>
      {props.showCreateGroupModal && (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center z-[150] p-4">
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl w-full max-w-lg shadow-2xl animate-fade-in-up flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center px-6 pt-6 pb-4 shrink-0">
              <div>
                <h3 className="text-xl font-bold font-heading text-stone-900 dark:text-white">
                  Create Study Group
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Set up your group and invite students right away
                </p>
              </div>
              <button
                onClick={props.onCloseCreateGroup}
                className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 pb-2 space-y-3 shrink-0">
              <input
                type="text"
                value={props.newGroupName}
                onChange={(e) => props.setNewGroupName(e.target.value)}
                placeholder="Group Name *"
                className="w-full px-4 py-3 bg-stone-50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition text-stone-900 dark:text-white placeholder-stone-400"
              />
              <input
                type="text"
                value={props.newGroupSubject}
                onChange={(e) => props.setNewGroupSubject(e.target.value)}
                placeholder="Subject (optional, e.g. Data Structures)"
                className="w-full px-4 py-3 bg-stone-50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition text-stone-900 dark:text-white placeholder-stone-400"
              />
            </div>

            <div className="px-6 py-2 shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-stone-200 dark:bg-stone-800"></div>
                <span className="text-xs text-stone-400 font-medium uppercase tracking-wider">
                  Invite Students
                </span>
                {props.selectedInvites.length > 0 && (
                  <span className="bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {props.selectedInvites.length} selected
                  </span>
                )}
                <div className="flex-1 h-px bg-stone-200 dark:bg-stone-800"></div>
              </div>
            </div>

            <div className="px-6 pb-2 shrink-0">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                <input
                  type="text"
                  placeholder="Search by name, email or class..."
                  value={props.studentSearch}
                  onChange={(e) => props.setStudentSearch(e.target.value)}
                  onFocus={props.onFocusLoadStudents}
                  className="w-full pl-9 pr-3 py-2.5 bg-stone-50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-sm text-stone-800 dark:text-stone-200 placeholder-stone-400"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 pb-2 space-y-1.5 min-h-[140px] max-h-[260px]">
              {props.allStudents.length === 0 && !props.studentSearch && (
                <p className="text-center text-stone-400 text-sm py-8">
                  Click the search box to load all registered students.
                </p>
              )}
              {props.allStudents.length > 0 && props.filteredStudents.length === 0 && (
                <p className="text-center text-stone-400 text-sm py-8">
                  No students match your search.
                </p>
              )}
              {props.filteredStudents
                .filter((s) => String(s.id) !== String(userProfile?.id))
                .map((s) => {
                  const selected = props.selectedInvites.includes(s.id);
                  return (
                    <div
                      key={s.id}
                      onClick={() => props.toggleInviteSelect(s.id)}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border cursor-pointer transition select-none ${
                        selected
                          ? "border-indigo-400 dark:border-indigo-600 bg-indigo-50 dark:bg-indigo-900/20"
                          : "border-stone-200 dark:border-stone-800 hover:border-indigo-300 dark:hover:border-indigo-700 bg-white dark:bg-stone-900/50"
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition ${
                          selected
                            ? "bg-indigo-600 text-white"
                            : "bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300"
                        }`}
                      >
                        {selected ? "✓" : s.name[0]?.toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-stone-800 dark:text-stone-200 truncate">
                          {s.name}
                        </p>
                        <p className="text-xs text-stone-400 truncate">
                          {s.department || "General"}
                          {s.email ? ` · ${s.email}` : ""}
                        </p>
                      </div>
                      {s.is_online && (
                        <span className="w-2 h-2 rounded-full bg-green-500 shrink-0" title="Online"></span>
                      )}
                    </div>
                  );
                })}
            </div>

            <div className="px-6 py-4 border-t border-stone-100 dark:border-stone-800 flex gap-3 shrink-0">
              <button
                onClick={props.onCloseCreateGroup}
                className="flex-1 px-4 py-2.5 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 rounded-xl hover:bg-stone-200 dark:hover:bg-stone-700 transition font-medium"
              >
                Cancel
              </button>
              <button
                onClick={props.onCreateGroup}
                disabled={!props.newGroupName.trim()}
                className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-lg shadow-indigo-500/20 transition font-semibold disabled:opacity-50"
              >
                {props.selectedInvites.length > 0
                  ? `Create & Invite ${props.selectedInvites.length}`
                  : "Create Group"}
              </button>
            </div>
          </div>
        </div>
      )}

      {props.showHelpModal && (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center z-[150] p-4">
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-6 w-full max-w-md shadow-2xl animate-fade-in-up">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-xl font-bold font-heading text-stone-900 dark:text-white flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-red-500" /> Get Help
              </h3>
              <button
                onClick={props.onCloseHelpModal}
                className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-stone-500 dark:text-stone-400 text-sm mb-6">
              Submit a help request and other students will be notified immediately.
            </p>
            <div className="space-y-4">
              <input
                type="text"
                value={props.helpSubject}
                onChange={(e) => props.setHelpSubject(e.target.value)}
                placeholder="Subject (e.g., Math)"
                className="w-full px-4 py-3 bg-stone-50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition"
              />
              <textarea
                value={props.helpMessage}
                onChange={(e) => props.setHelpMessage(e.target.value)}
                placeholder="Describe what you need help with..."
                rows={3}
                className="w-full px-4 py-3 bg-stone-50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition resize-none"
              />
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={props.onCloseHelpModal}
                className="flex-1 px-4 py-2.5 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 rounded-xl hover:bg-stone-200 dark:hover:bg-stone-700 transition font-medium"
              >
                Cancel
              </button>
              <button
                onClick={props.onSubmitHelp}
                disabled={!props.helpSubject.trim() || !props.helpMessage.trim()}
                className="flex-1 px-4 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl shadow-lg shadow-red-500/20 transition font-medium disabled:opacity-50"
              >
                Submit SOS
              </button>
            </div>
          </div>
        </div>
      )}

      {props.showGroupAdminModal && activeGroup && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-stone-900 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-fade-in border border-stone-200 dark:border-stone-800">
            <div className="px-6 py-4 flex justify-between items-center border-b border-stone-100 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/50">
              <h2 className="text-xl font-bold font-heading text-stone-900 dark:text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-indigo-500" />
                Group Members: {activeGroup.name}
              </h2>
              <button
                onClick={props.onCloseGroupAdminModal}
                className="p-2 text-stone-400 hover:text-stone-700 dark:hover:text-stone-300 rounded-full hover:bg-stone-200 dark:hover:bg-stone-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {canInvite && (
                <div>
                  <h3 className="text-sm font-semibold text-stone-900 dark:text-white mb-3 uppercase tracking-wide flex items-center gap-2">
                    Invite Students
                    {props.selectedInvites.length > 0 && (
                      <span className="bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {props.selectedInvites.length} selected
                      </span>
                    )}
                  </h3>
                  <input
                    type="text"
                    placeholder="Search by name, email, or class..."
                    value={props.studentSearch}
                    onChange={(e) => props.setStudentSearch(e.target.value)}
                    className="w-full px-4 py-2 mb-3 bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-stone-800 dark:text-stone-200 placeholder-stone-400 text-sm"
                  />
                  <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                    {props.filteredStudents.length === 0 && (
                      <p className="text-center text-stone-400 text-sm py-4">
                        No students found or everyone is already a member.
                      </p>
                    )}
                    {props.filteredStudents.map((s) => {
                      const selected = props.selectedInvites.includes(s.id);
                      const isPending = props.pendingGroupInvites.some((p) => p.invitee_id === s.id);
                      return (
                        <div
                          key={s.id}
                          onClick={() => !isPending && props.toggleInviteSelect(s.id)}
                          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border cursor-pointer transition ${
                            isPending
                              ? "border-amber-200 dark:border-amber-800/50 bg-amber-50 dark:bg-amber-900/10 cursor-not-allowed opacity-70"
                              : selected
                              ? "border-indigo-400 dark:border-indigo-600 bg-indigo-50 dark:bg-indigo-900/20"
                              : "border-stone-200 dark:border-stone-800 hover:border-indigo-300 dark:hover:border-indigo-700 bg-white dark:bg-stone-900"
                          }`}
                        >
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                              selected
                                ? "bg-indigo-600 text-white"
                                : "bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300"
                            }`}
                          >
                            {selected ? "✓" : s.name[0]?.toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-stone-800 dark:text-stone-200 truncate">
                              {s.name}
                            </p>
                            <p className="text-xs text-stone-500 truncate">
                              {s.department || "General"}
                              {s.email ? ` • ${s.email}` : ""}
                            </p>
                          </div>
                          {s.is_online && (
                            <span className="w-2 h-2 rounded-full bg-green-500 shrink-0" title="Online"></span>
                          )}
                          {isPending && (
                            <span className="text-[10px] bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded-full font-medium">
                              Pending
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {props.selectedInvites.length > 0 && (
                    <button
                      onClick={props.onSendInvites}
                      disabled={props.inviteStatus === "sending"}
                      className="mt-3 w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold transition shadow-lg shadow-indigo-500/20 disabled:opacity-60 text-sm"
                    >
                      {props.inviteStatus === "sending"
                        ? "Sending..."
                        : props.inviteStatus === "sent"
                        ? "✓ Invites Sent!"
                        : `Send ${props.selectedInvites.length} Invite${
                            props.selectedInvites.length > 1 ? "s" : ""
                          }`}
                    </button>
                  )}
                </div>
              )}

              <div>
                <h3 className="text-sm font-semibold text-stone-900 dark:text-white mb-3 uppercase tracking-wide flex justify-between">
                  Current Members
                  <span className="bg-stone-100 dark:bg-stone-800 px-2 py-0.5 rounded text-xs">
                    {props.groupMembers.length}
                  </span>
                </h3>
                <div className="max-h-[250px] overflow-y-auto space-y-2 pr-1">
                  {props.groupMembers.map((member) => {
                    const isOnline =
                      member.is_online ||
                      props.onlineUsers.some((ou) => String(ou.id) === String(member.id));
                    const isOwner = Number(member.id) === Number(activeGroup.creator_id);
                    return (
                      <div
                        key={member.id}
                        className="flex items-center justify-between p-3 rounded-xl bg-stone-50 dark:bg-stone-800/50 border border-stone-100 dark:border-stone-800"
                      >
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/40 font-bold flex items-center justify-center text-indigo-700 dark:text-indigo-400 text-xs">
                              {member.name?.[0]}
                            </div>
                            {isOnline && (
                              <span
                                className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-stone-50 dark:border-stone-800 shadow-[0_0_8px_rgba(16,185,129,0.8)] animate-pulse"
                                title="Online"
                              />
                            )}
                          </div>
                          <div>
                            <div className="text-sm font-bold text-stone-900 dark:text-white leading-tight flex items-center gap-1.5">
                              {member.name}
                              {isOwner && (
                                <span className="text-[10px] uppercase font-bold text-amber-600 bg-amber-50 dark:bg-amber-900/20 px-1.5 py-0.5 rounded">
                                  Owner
                                </span>
                              )}
                              {!isOwner && member.is_admin && (
                                <span className="text-[10px] uppercase font-bold text-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 px-1.5 py-0.5 rounded">
                                  Admin
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-stone-500 truncate max-w-[180px]">
                              {member.email || member.department || "Student"}
                            </div>
                          </div>
                        </div>
                        {canManageMembers && !isOwner && String(member.id) !== String(userProfile?.id) && (
                          <button
                            onClick={() => props.onKickMember(member.id)}
                            className="text-xs px-2 py-1 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 rounded font-medium transition"
                          >
                            Kick
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {!isCreator && activeGroup.is_member && (
                <div className="pt-4 border-t border-stone-200 dark:border-stone-800">
                  <button
                    onClick={props.onLeaveGroup}
                    className="w-full py-2.5 bg-stone-100 dark:bg-stone-800 hover:bg-red-50 dark:hover:bg-red-900/20 text-stone-700 hover:text-red-600 dark:text-stone-300 dark:hover:text-red-400 rounded-xl font-bold transition text-sm"
                  >
                    Leave Study Group
                  </button>
                </div>
              )}

              {canDeleteGroup && (
                <div className="pt-4 border-t border-red-200 dark:border-red-900/30">
                  <h3 className="text-sm font-semibold text-red-600 dark:text-red-400 mb-2 uppercase tracking-wide">
                    Danger Zone
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mb-3">
                    Deleting the group will remove all members and delete all chat history immediately. This cannot be undone.
                  </p>
                  <button
                    onClick={props.onDeleteGroup}
                    className="w-full py-2.5 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 text-red-600 dark:text-red-400 rounded-xl font-bold transition"
                  >
                    Delete Study Group
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {props.showAddGoalModal && (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center z-[150] p-4">
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-6 w-full max-w-md shadow-2xl animate-fade-in-up">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-stone-900 dark:text-white flex items-center gap-2">
                <Target className="w-5 h-5" style={{ color: activeTheme.primary }} /> Add Study Goal
              </h3>
              <button onClick={props.onCloseAddGoalModal} className="text-stone-400 hover:text-stone-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <input
                type="text"
                value={props.newGoalTitle}
                onChange={(e) => props.setNewGoalTitle(e.target.value)}
                placeholder="Goal title *"
                className="w-full px-4 py-3 bg-stone-50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 text-sm"
                style={{ "--tw-ring-color": activeTheme.ring } as any}
              />
              <textarea
                value={props.newGoalDesc}
                onChange={(e) => props.setNewGoalDesc(e.target.value)}
                placeholder="Description (optional)"
                rows={2}
                className="w-full px-4 py-3 bg-stone-50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 text-sm resize-none"
                style={{ "--tw-ring-color": activeTheme.ring } as any}
              />
              <select
                value={props.newGoalAssignee || ""}
                onChange={(e) => props.setNewGoalAssignee(e.target.value ? Number(e.target.value) : null)}
                className="w-full px-4 py-3 bg-stone-50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none text-sm text-stone-700 dark:text-stone-300"
              >
                <option value="">Assign to... (optional)</option>
                {props.groupMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={props.onCloseAddGoalModal}
                className="flex-1 px-4 py-2.5 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 rounded-xl hover:bg-stone-200 dark:hover:bg-stone-700 transition font-medium"
              >
                Cancel
              </button>
              <button
                onClick={props.onAddGoal}
                disabled={!props.newGoalTitle.trim()}
                className="flex-1 px-4 py-2.5 text-white rounded-xl shadow-lg transition font-semibold disabled:opacity-50"
                style={{ background: activeTheme.primary }}
              >
                Add Goal
              </button>
            </div>
          </div>
        </div>
      )}

      {props.showAddMeetModal && (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center z-[150] p-4">
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-6 w-full max-w-md shadow-2xl animate-fade-in-up">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-stone-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-5 h-5" style={{ color: activeTheme.primary }} /> Schedule Study Meet
              </h3>
              <button onClick={props.onCloseAddMeetModal} className="text-stone-400 hover:text-stone-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <input
                type="text"
                value={props.newMeetTitle}
                onChange={(e) => props.setNewMeetTitle(e.target.value)}
                placeholder="Meet title *"
                className="w-full px-4 py-3 bg-stone-50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 text-sm"
              />
              <textarea
                value={props.newMeetDesc}
                onChange={(e) => props.setNewMeetDesc(e.target.value)}
                placeholder="Description (optional)"
                rows={2}
                className="w-full px-4 py-3 bg-stone-50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 text-sm resize-none"
              />
              <input
                type="datetime-local"
                value={props.newMeetDate}
                onChange={(e) => props.setNewMeetDate(e.target.value)}
                className="w-full px-4 py-3 bg-stone-50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none text-sm text-stone-700 dark:text-stone-300"
              />
              <div className="flex gap-3">
                <select
                  value={props.newMeetDuration}
                  onChange={(e) => props.setNewMeetDuration(Number(e.target.value))}
                  className="flex-1 px-4 py-3 bg-stone-50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none text-sm text-stone-700 dark:text-stone-300"
                >
                  <option value={30}>30 min</option>
                  <option value={60}>1 hour</option>
                  <option value={90}>1.5 hours</option>
                  <option value={120}>2 hours</option>
                </select>
                <select
                  value={props.newMeetType}
                  onChange={(e) => props.setNewMeetType(e.target.value)}
                  className="flex-1 px-4 py-3 bg-stone-50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none text-sm text-stone-700 dark:text-stone-300"
                >
                  <option value="voice">🔊 Voice</option>
                  <option value="video">📹 Video</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={props.onCloseAddMeetModal}
                className="flex-1 px-4 py-2.5 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 rounded-xl hover:bg-stone-200 dark:hover:bg-stone-700 transition font-medium"
              >
                Cancel
              </button>
              <button
                onClick={props.onAddMeet}
                disabled={!props.newMeetTitle.trim() || !props.newMeetDate}
                className="flex-1 px-4 py-2.5 text-white rounded-xl shadow-lg transition font-semibold disabled:opacity-50"
                style={{ background: activeTheme.primary }}
              >
                Schedule
              </button>
            </div>
          </div>
        </div>
      )}

      {props.showSettingsModal && activeGroup && (isCreator || isSiteAdmin || canManageMembers) && (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center z-[150] p-4">
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl w-full max-w-lg shadow-2xl animate-fade-in-up overflow-hidden">
            <div
              className="px-6 py-4 flex justify-between items-center border-b border-stone-100 dark:border-stone-800"
              style={{ background: activeTheme.dark }}
            >
              <h2 className="text-xl font-bold text-stone-900 dark:text-white flex items-center gap-2">
                <Palette className="w-5 h-5" style={{ color: activeTheme.primary }} /> Group Customization
              </h2>
              <button
                onClick={props.onCloseSettingsModal}
                className="p-2 text-stone-400 hover:text-stone-700 dark:hover:text-stone-300 rounded-full hover:bg-stone-200 dark:hover:bg-stone-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              <div>
                <h3 className="text-sm font-semibold text-stone-900 dark:text-white mb-3 uppercase tracking-wide">
                  Theme Color
                </h3>
                <div className="flex gap-3 flex-wrap">
                  {Object.entries(THEME_COLORS).map(([key, val]) => (
                    <button
                      key={key}
                      onClick={() => props.setSettingsTheme(key)}
                      className={`w-10 h-10 rounded-xl transition-all ${
                        props.settingsTheme === key ? "ring-2 ring-offset-2 scale-110" : "hover:scale-105"
                      }`}
                      style={{ background: val.primary, "--tw-ring-color": val.primary } as any}
                      title={key}
                    />
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-stone-900 dark:text-white mb-3 uppercase tracking-wide">
                  Group Emoji
                </h3>
                <div className="flex gap-2 flex-wrap">
                  {EMOJI_OPTIONS.map((em) => (
                    <button
                      key={em}
                      onClick={() => props.setSettingsEmoji(em)}
                      className={`w-10 h-10 text-xl rounded-xl flex items-center justify-center transition-all ${
                        props.settingsEmoji === em
                          ? "ring-2 ring-offset-2 scale-110 bg-stone-100 dark:bg-stone-800"
                          : "hover:bg-stone-100 dark:hover:bg-stone-800 hover:scale-105"
                      }`}
                      style={
                        props.settingsEmoji === em
                          ? ({ "--tw-ring-color": activeTheme.primary } as any)
                          : {}
                      }
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-stone-900 dark:text-white uppercase tracking-wide">
                  Privacy & Permissions
                </h3>
                <div className="flex items-center justify-between p-3 bg-stone-50 dark:bg-stone-800/50 rounded-xl border border-stone-200 dark:border-stone-800">
                  <div className="flex items-center gap-3">
                    {props.settingsPrivate ? (
                      <Lock className="w-5 h-5 text-amber-500" />
                    ) : (
                      <Unlock className="w-5 h-5 text-green-500" />
                    )}
                    <div>
                      <p className="text-sm font-medium text-stone-900 dark:text-white">
                        {props.settingsPrivate ? "Private Group" : "Public Group"}
                      </p>
                      <p className="text-[10px] text-stone-500">
                        {props.settingsPrivate
                          ? "Only invited members can join"
                          : "Anyone can discover and join"}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => props.setSettingsPrivate(!props.settingsPrivate)}
                    className={`w-11 h-6 rounded-full transition-colors relative ${
                      props.settingsPrivate ? "" : "bg-stone-300 dark:bg-stone-600"
                    }`}
                    style={props.settingsPrivate ? { background: activeTheme.primary } : {}}
                  >
                    <span
                      className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                        props.settingsPrivate ? "translate-x-5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>
                <div className="flex items-center justify-between p-3 bg-stone-50 dark:bg-stone-800/50 rounded-xl border border-stone-200 dark:border-stone-800">
                  <div className="flex items-center gap-3">
                    <Users className="w-5 h-5" style={{ color: activeTheme.primary }} />
                    <div>
                      <p className="text-sm font-medium text-stone-900 dark:text-white">
                        Member Invites
                      </p>
                      <p className="text-[10px] text-stone-500">
                        {props.settingsAllowInvites ? "All members can invite" : "Only admins can invite"}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => props.setSettingsAllowInvites(!props.settingsAllowInvites)}
                    className={`w-11 h-6 rounded-full transition-colors relative ${
                      props.settingsAllowInvites ? "" : "bg-stone-300 dark:bg-stone-600"
                    }`}
                    style={props.settingsAllowInvites ? { background: activeTheme.primary } : {}}
                  >
                    <span
                      className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                        props.settingsAllowInvites ? "translate-x-5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>
              </div>

              {(isCreator || isSiteAdmin) && (
                <div>
                  <h3 className="text-sm font-semibold text-stone-900 dark:text-white mb-3 uppercase tracking-wide flex items-center gap-2">
                    <Crown className="w-4 h-4 text-amber-500" /> Member Roles
                  </h3>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {props.groupMembers.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/50 border border-stone-100 dark:border-stone-800"
                      >
                        <div className="flex items-center gap-2">
                          <div
                            className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                            style={{ background: activeTheme.light, color: activeTheme.text }}
                          >
                            {m.name?.[0]}
                          </div>
                          <div>
                            <span className="text-sm font-medium text-stone-900 dark:text-white">
                              {m.name}
                            </span>
                            {Number(m.id) === Number(activeGroup.creator_id) && (
                              <span className="ml-1.5 text-[10px] font-bold text-amber-600 bg-amber-50 dark:bg-amber-900/20 px-1.5 py-0.5 rounded">
                                Owner
                              </span>
                            )}
                            {m.is_admin && Number(m.id) !== Number(activeGroup.creator_id) && (
                              <span
                                className="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded"
                                style={{ color: activeTheme.text, background: activeTheme.light }}
                              >
                                Admin
                              </span>
                            )}
                          </div>
                        </div>
                        {Number(m.id) !== Number(activeGroup.creator_id) && (
                          <button
                            onClick={() => props.onPromoteMember(m.id, !m.is_admin)}
                            className="text-[10px] font-bold px-2.5 py-1 rounded-lg transition"
                            style={
                              m.is_admin
                                ? { color: "#dc2626", background: "rgba(220,38,38,0.1)" }
                                : { color: activeTheme.text, background: activeTheme.light }
                            }
                          >
                            {m.is_admin ? "Remove Admin" : "+ Make Admin"}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-stone-100 dark:border-stone-800 flex gap-3">
              <button
                onClick={props.onCloseSettingsModal}
                className="flex-1 px-4 py-2.5 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 rounded-xl hover:bg-stone-200 dark:hover:bg-stone-700 transition font-medium"
              >
                Cancel
              </button>
              <button
                onClick={props.onSaveSettings}
                className="flex-1 px-4 py-2.5 text-white rounded-xl shadow-lg transition font-semibold"
                style={{ background: activeTheme.primary, boxShadow: `0 4px 14px ${activeTheme.ring}` }}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
