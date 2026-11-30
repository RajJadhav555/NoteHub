import React from "react";
import { Users, Plus, Search, Phone, Video } from "lucide-react/dist/esm/lucide-react";
import type { StudyGroup } from "./types";

interface CollaborateSidebarProps {
  studyGroups: StudyGroup[];
  activeChannel: string;
  activeGroup: StudyGroup | undefined;
  groupMembers: any[];
  onlineUsers: any[];
  onlineCount: number;
  searchTerm: string;
  userProfile: any;
  onSearchChange: (val: string) => void;
  onSelectChannel: (channelName: string) => void;
  onJoinGroup: (groupId: number, groupName: string) => void;
  onFindPartners: () => void;
  onOpenCreateGroup: () => void;
  onInitiateCall: (targetUserId: number, isAudioOnly: boolean) => void;
}

export function CollaborateSidebar({
  studyGroups,
  activeChannel,
  activeGroup,
  groupMembers,
  onlineUsers,
  onlineCount,
  searchTerm,
  userProfile,
  onSearchChange,
  onSelectChannel,
  onJoinGroup,
  onFindPartners,
  onOpenCreateGroup,
  onInitiateCall,
}: CollaborateSidebarProps) {
  return (
    <div className="w-80 flex-shrink-0 bg-white dark:bg-stone-900 border-r border-stone-200 dark:border-stone-800 flex flex-col z-10 transition-all duration-300">
      <div className="p-4 border-b border-stone-100 dark:border-stone-800">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-stone-800 dark:text-stone-200">Chats & Groups</h2>
          <div className="flex gap-1">
            <button
              onClick={onFindPartners}
              className="p-2 text-stone-500 hover:text-purple-600 bg-stone-50 dark:bg-stone-800 hover:bg-purple-50 dark:hover:bg-purple-900/30 rounded-lg transition"
              title="Find Online Partners"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              onClick={onOpenCreateGroup}
              className="p-2 text-stone-500 hover:text-indigo-600 bg-stone-50 dark:bg-stone-800 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition"
              title="Create Group"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-stone-400" />
          <input
            type="text"
            placeholder="Search chats..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-stone-100 dark:bg-stone-950/50 border-none rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        <div className="text-xs font-bold text-stone-400 dark:text-stone-500 uppercase tracking-wider mb-2 px-2 flex justify-between">
          <span>Study Groups</span>
          <span className="bg-stone-200 dark:bg-stone-700 text-stone-600 dark:text-stone-400 px-1.5 py-0.5 rounded text-[10px]">
            {studyGroups.length}
          </span>
        </div>

        {studyGroups
          .filter((g) => g.name.toLowerCase().includes(searchTerm.toLowerCase()))
          .map((group) => (
            <div
              key={group.id}
              onClick={() =>
                group.is_member
                  ? onSelectChannel(group.name)
                  : onJoinGroup(group.id, group.name)
              }
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition mb-1 ${
                activeChannel === group.name
                  ? "bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 border border-purple-100 dark:border-purple-800/50"
                  : "hover:bg-stone-50 dark:hover:bg-stone-800/50 text-stone-700 dark:text-stone-300 border border-transparent"
              }`}
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${
                  activeChannel === group.name
                    ? "bg-purple-200 dark:bg-purple-800 text-purple-800 dark:text-purple-200"
                    : "bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400"
                }`}
              >
                {group.avatar_emoji || group.name.substring(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm truncate flex justify-between">
                  <span className="truncate">{group.name}</span>
                  {!group.is_member && <span className="text-xs text-indigo-500 shrink-0 ml-1">Join</span>}
                </div>
                <div className="text-xs text-stone-500 truncate flex items-center gap-1">
                  <Users className="w-3 h-3" /> {group.member_count} members
                </div>
              </div>
            </div>
          ))}

        {activeGroup ? (
          <>
            <div className="text-xs font-bold text-stone-400 dark:text-stone-500 uppercase tracking-wider mt-6 mb-2 px-2 flex justify-between items-center">
              <span>Group Members</span>
              <span className="bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 px-1.5 py-0.5 rounded text-[10px]">
                {groupMembers.length}
              </span>
            </div>
            {(() => {
              const onlineInGroup = groupMembers.filter(
                (m) => m.is_online || onlineUsers.some((o) => String(o.id) === String(m.id))
              );
              if (onlineInGroup.length === 0) return null;
              return (
                <div className="px-2 pb-2 mb-1 flex items-center justify-between">
                  <div className="flex items-center -space-x-2">
                    {onlineInGroup.slice(0, 5).map((m) => (
                      <div
                        key={`stack-${m.id}`}
                        title={`${m.name} (Online)`}
                        className="relative w-7 h-7 rounded-full bg-indigo-100 dark:bg-indigo-900/60 border-2 border-white dark:border-stone-900 flex items-center justify-center text-[10px] font-bold text-indigo-700 dark:text-indigo-200 shadow-sm"
                      >
                        {m.name?.[0] || "?"}
                        <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 border border-white dark:border-stone-900" />
                      </div>
                    ))}
                    {onlineInGroup.length > 5 && (
                      <div className="w-7 h-7 rounded-full bg-stone-200 dark:bg-stone-800 border-2 border-white dark:border-stone-900 flex items-center justify-center text-[10px] font-mono font-bold text-stone-600 dark:text-stone-300">
                        +{onlineInGroup.length - 5}
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                    {onlineInGroup.length} online
                  </span>
                </div>
              );
            })()}
            {[...groupMembers]
              .filter(
                (m) =>
                  m.name?.toLowerCase().includes(searchTerm.toLowerCase()) &&
                  String(m.id) !== String(userProfile?.id)
              )
              .sort((a, b) => {
                const aOnline = onlineUsers.some((o) => String(o.id) === String(a.id));
                const bOnline = onlineUsers.some((o) => String(o.id) === String(b.id));
                if (aOnline && !bOnline) return -1;
                if (!aOnline && bOnline) return 1;
                return 0;
              })
              .map((m) => {
                const isOnline = m.is_online || onlineUsers.some((o) => String(o.id) === String(m.id));
                return (
                  <div
                    key={m.id}
                    className="flex justify-between items-center px-3 py-2 hover:bg-stone-50 dark:hover:bg-stone-800/50 rounded-xl transition"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="relative shrink-0">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                            isOnline
                              ? "bg-stone-200 dark:bg-stone-700 text-stone-600 dark:text-stone-300"
                              : "bg-stone-100 dark:bg-stone-800 text-stone-400 dark:text-stone-500"
                          }`}
                        >
                          {m.name?.[0]}
                        </div>
                        <span
                          className={`absolute bottom-0 right-0 w-2.5 h-2.5 border border-white dark:border-stone-900 rounded-full ${
                            isOnline ? "bg-green-500" : "bg-stone-300 dark:bg-stone-600"
                          }`}
                        ></span>
                      </div>
                      <div
                        className={`text-sm font-medium truncate max-w-[90px] ${
                          isOnline
                            ? "text-stone-700 dark:text-stone-300"
                            : "text-stone-400 dark:text-stone-500"
                        }`}
                      >
                        {m.name}
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button
                        onClick={() => onInitiateCall(m.id, true)}
                        disabled={!isOnline}
                        title={isOnline ? "1-on-1 Audio Call" : "Offline"}
                        className={`p-1.5 rounded-lg transition ${
                          isOnline
                            ? "text-emerald-500 hover:text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 hover:bg-emerald-100 dark:hover:bg-emerald-900/40"
                            : "text-stone-400 dark:text-stone-600 bg-stone-50 dark:bg-stone-900/10 cursor-not-allowed opacity-50"
                        }`}
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onInitiateCall(m.id, false)}
                        disabled={!isOnline}
                        title={isOnline ? "1-on-1 Video Call" : "Offline"}
                        className={`p-1.5 rounded-lg transition ${
                          isOnline
                            ? "text-pink-500 hover:text-pink-600 bg-pink-50 dark:bg-pink-900/20 hover:bg-pink-100 dark:hover:bg-pink-900/40"
                            : "text-stone-400 dark:text-stone-600 bg-stone-50 dark:bg-stone-900/10 cursor-not-allowed opacity-50"
                        }`}
                      >
                        <Video className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
          </>
        ) : (
          <>
            <div className="text-xs font-bold text-stone-400 dark:text-stone-500 uppercase tracking-wider mt-6 mb-2 px-2 flex justify-between">
              <span>Online Students</span>
              <span className="bg-green-100 dark:bg-green-900/30 text-green-700 px-1.5 py-0.5 rounded text-[10px]">
                {onlineCount}
              </span>
            </div>
            {onlineUsers
              .filter(
                (u) =>
                  u.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
                  u.id !== userProfile?.id
              )
              .map((u) => (
                <div
                  key={u.id}
                  className="flex justify-between items-center px-3 py-2 hover:bg-stone-50 dark:hover:bg-stone-800/50 rounded-xl transition"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="relative shrink-0">
                      <div className="w-8 h-8 rounded-full bg-stone-200 dark:bg-stone-700 flex items-center justify-center text-xs font-bold text-stone-600 dark:text-stone-300">
                        {u.name[0]}
                      </div>
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border border-white dark:border-stone-900 rounded-full"></span>
                    </div>
                    <div className="text-sm font-medium text-stone-700 dark:text-stone-300 truncate max-w-[90px]">
                      {u.name}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => onInitiateCall(u.id, true)}
                      title="Audio Call"
                      className="p-1.5 text-emerald-500 hover:text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 rounded-lg transition"
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onInitiateCall(u.id, false)}
                      title="Video Call"
                      className="p-1.5 text-pink-500 hover:text-pink-600 bg-pink-50 dark:bg-pink-900/20 hover:bg-pink-100 dark:hover:bg-pink-900/40 rounded-lg transition"
                    >
                      <Video className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
          </>
        )}
      </div>
    </div>
  );
}
