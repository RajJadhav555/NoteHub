// @ts-ignore
import React, { useState, useEffect, useRef } from "react";
import {
  Video,
  Users,
  MessageSquare,
  CircleHelp as HelpCircle,
  Phone,
  Settings,
  BookOpen,
  Target,
  Calendar,
  Timer,
  Square,
  Lock,
} from "lucide-react/dist/esm/lucide-react";
import { Buffer } from "buffer";

import { NotePreviewModal } from "../components/NotePreviewModal";
import ErrorBoundary from "../components/ErrorBoundary";
import { useToast } from "../components/ToastProvider";
import { API_BASE_URL, SOCKET_URL, getAuthHeaders, getAuthToken } from "../config/env";
import { CollaborateSidebar } from "./collaborate/CollaborateSidebar";
import { ChatPanel } from "./collaborate/ChatPanel";
import { CallOverlay, StudyTimer } from "./collaborate/CallOverlay";
import { LibraryTab } from "./collaborate/LibraryTab";
import { GoalsTab } from "./collaborate/GoalsTab";
import { MeetsTab } from "./collaborate/MeetsTab";
import { GroupModals } from "./collaborate/GroupModals";
import {
  THEME_COLORS,
  type StudyGroup,
  type Partner,
  type Message,
  type GroupGoal,
  type GroupMeet,
  type LibraryNote,
  type PomodoroState,
  type SocketConnectionStatus,
} from "./collaborate/types";

// @ts-ignore
import { io } from "socket.io-client";
// @ts-ignore
import SimplePeer from "simple-peer";

if (typeof window !== "undefined") {
  (window as any).global = window;
  (window as any).process = (window as any).process || {
    env: { DEBUG: undefined },
    nextTick: (cb: any) => setTimeout(cb, 0),
  };
  (window as any).Buffer = Buffer;
}

const ICE_CONFIG = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
  ],
};

function resolveAttachmentApiUrl(attachmentUrl: string): string {
  if (!attachmentUrl) return "";
  if (attachmentUrl.startsWith("http://") || attachmentUrl.startsWith("https://")) {
    return attachmentUrl;
  }
  if (attachmentUrl.startsWith("/api/")) {
    return `${API_BASE_URL}${attachmentUrl.slice(4)}`;
  }
  return `${API_BASE_URL}${attachmentUrl.startsWith("/") ? "" : "/"}${attachmentUrl}`;
}

export function CollaborationPage({ userProfile }) {
  const { toast, confirm } = useToast();
  const [socketStatus, setSocketStatus] = useState<SocketConnectionStatus>("connecting");
  const [newMessage, setNewMessage] = useState("");
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [activeChannel, setActiveChannel] = useState("");
  const [activeGroupCall, setActiveGroupCall] = useState<"audio" | "video" | null>(null);
  const [groupVoicePeers, setGroupVoicePeers] = useState<
    { socketId: string; userName: string; stream: MediaStream }[]
  >([]);
  const groupPeersRef = useRef<Map<string, SimplePeer.Instance>>(new Map());
  const localStreamRef = useRef<MediaStream | null>(null);
  const activeCallGroupRef = useRef<{
    id: number;
    name: string;
    mode: "audio" | "video";
  } | null>(null);
  const [isFullScreenCall, setIsFullScreenCall] = useState<boolean>(false);

  const [studyGroups, setStudyGroups] = useState<StudyGroup[]>(() => {
    try {
      const item = localStorage.getItem(`notehub_study_groups_${userProfile?.id}`);
      return item ? JSON.parse(item) : [];
    } catch {
      return [];
    }
  });

  const [chatCache, setChatCache] = useState<Record<string, Message[]>>(() => {
    try {
      const item = localStorage.getItem(`notehub_chat_cache_${userProfile?.id}`);
      return item ? JSON.parse(item) : {};
    } catch {
      return {};
    }
  });

  const persistChatCache = (cache: Record<string, Message[]>) => {
    if (!userProfile?.id) return;
    try {
      localStorage.setItem(`notehub_chat_cache_${userProfile.id}`, JSON.stringify(cache));
    } catch (_) {}
  };

  useEffect(() => {
    if (userProfile?.id) {
      try {
        const cachedChats = localStorage.getItem(`notehub_chat_cache_${userProfile.id}`);
        if (cachedChats) setChatCache(JSON.parse(cachedChats));

        const cachedGroups = localStorage.getItem(`notehub_study_groups_${userProfile.id}`);
        if (cachedGroups) setStudyGroups(JSON.parse(cachedGroups));
      } catch (_) {}
    } else {
      setChatCache({});
      setStudyGroups([]);
      setActiveChannel("");
    }
  }, [userProfile?.id]);

  const channelMessages = chatCache[activeChannel] || [];
  const setChannelMessages = (updater: any) => {
    setChatCache((prev) => {
      const currentMessages = prev[activeChannel] || [];
      const newMessages = typeof updater === "function" ? updater(currentMessages) : updater;
      const newCache = { ...prev, [activeChannel]: newMessages };
      persistChatCache(newCache);
      return newCache;
    });
  };

  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showGroupAdminModal, setShowGroupAdminModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupSubject, setNewGroupSubject] = useState("");
  const [helpSubject, setHelpSubject] = useState("");
  const [helpMessage, setHelpMessage] = useState("");
  const [groupMembers, setGroupMembers] = useState<any[]>([]);

  const [allStudents, setAllStudents] = useState<any[]>([]);
  const [studentSearch, setStudentSearch] = useState("");
  const [selectedInvites, setSelectedInvites] = useState<number[]>([]);
  const [pendingGroupInvites, setPendingGroupInvites] = useState<any[]>([]);
  const [myPendingInvites, setMyPendingInvites] = useState<any[]>([]);
  const [inviteStatus, setInviteStatus] = useState<string | null>(null);
  const [showInvitePanel, setShowInvitePanel] = useState(false);

  const [activeTab, setActiveTab] = useState<"chat" | "library" | "goals" | "meets">("chat");
  const [typingByRoom, setTypingByRoom] = useState<Record<string, Record<string, string>>>({});
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const lastTypingEmitRef = useRef<number>(0);
  const typingStopTimerRef = useRef<any>(null);
  const [pomodoro, setPomodoro] = useState<PomodoroState | null>(null);
  const [libraryNotes, setLibraryNotes] = useState<LibraryNote[]>([]);
  const [groupGoals, setGroupGoals] = useState<GroupGoal[]>([]);
  const [groupMeets, setGroupMeets] = useState<GroupMeet[]>([]);
  const [previewNote, setPreviewNote] = useState<any>(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showAddGoalModal, setShowAddGoalModal] = useState(false);
  const [showAddMeetModal, setShowAddMeetModal] = useState(false);
  const [newGoalTitle, setNewGoalTitle] = useState("");
  const [newGoalDesc, setNewGoalDesc] = useState("");
  const [newGoalAssignee, setNewGoalAssignee] = useState<number | null>(null);
  const [newMeetTitle, setNewMeetTitle] = useState("");
  const [newMeetDesc, setNewMeetDesc] = useState("");
  const [newMeetDate, setNewMeetDate] = useState("");
  const [newMeetDuration, setNewMeetDuration] = useState(60);
  const [newMeetType, setNewMeetType] = useState("voice");
  const [settingsTheme, setSettingsTheme] = useState("indigo");
  const [settingsEmoji, setSettingsEmoji] = useState("📚");
  const [settingsPrivate, setSettingsPrivate] = useState(false);
  const [settingsAllowInvites, setSettingsAllowInvites] = useState(true);

  const [onlineCount, setOnlineCount] = useState(0);
  const [onlineUsers, setOnlineUsers] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  const [activeCallBanner, setActiveCallBanner] = useState<{
    participants: { userName: string; userId: string }[];
    groupId: number | string;
    groupName: string;
  } | null>(null);
  const [activeVideoCallBanner, setActiveVideoCallBanner] = useState<{
    participants: { userName: string; userId: string }[];
    groupId: number | string;
    groupName: string;
  } | null>(null);

  const [incomingCall, setIncomingCall] = useState(false);
  const [callerName, setCallerName] = useState("");
  const [callerSignal, setCallerSignal] = useState<any>(null);
  const [callerId, setCallerId] = useState("");

  const [videoCallData, setVideoCallData] = useState<any>({
    isActive: false,
    initiator: false,
    userToCall: null,
    signal: null,
    isAudioOnly: false,
  });

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [callAccepted, setCallAccepted] = useState(false);

  const userVideo = useRef<HTMLVideoElement>(null);
  const partnerVideo = useRef<HTMLVideoElement>(null);
  const connectionRef = useRef<any>(null);
  const socketRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const activeChannelRef = useRef("");
  const activeGroupIdRef = useRef<number | string | null>(null);
  const incomingCallRef = useRef(false);
  const callerIdRef = useRef("");
  const videoCallDataRef = useRef(videoCallData);
  const callAcceptedRef = useRef(callAccepted);
  const focusBlurTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    incomingCallRef.current = incomingCall;
    callerIdRef.current = callerId;
  }, [incomingCall, callerId]);

  useEffect(() => {
    videoCallDataRef.current = videoCallData;
    callAcceptedRef.current = callAccepted;
  }, [videoCallData, callAccepted]);

  // Keep <video> elements attached to active MediaStreams even if they mount asynchronously
  useEffect(() => {
    if (userVideo.current && userVideo.current.srcObject !== stream) {
      userVideo.current.srcObject = stream;
    }
  }, [stream, videoCallData.isActive, callAccepted]);

  useEffect(() => {
    if (partnerVideo.current && partnerVideo.current.srcObject !== remoteStream) {
      partnerVideo.current.srcObject = remoteStream;
    }
  }, [remoteStream, videoCallData.isActive, callAccepted]);

  useEffect(() => {
    activeChannelRef.current = activeChannel;
    const activeGroup = studyGroups.find((g) => g.name === activeChannel);
    activeGroupIdRef.current = activeGroup?.id || null;
  }, [activeChannel, studyGroups]);

  const [isFocusLinked, setIsFocusLinked] = useState(false);
  const [focusStartTime, setFocusStartTime] = useState<number | null>(null);
  const [activeFocusUsers, setActiveFocusUsers] = useState<string[]>([]);
  const isFocusLinkedRef = useRef(false);

  useEffect(() => {
    isFocusLinkedRef.current = isFocusLinked;
  }, [isFocusLinked]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const leaveActiveGroupCall = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => {
        t.stop();
        t.enabled = false;
      });
      localStreamRef.current = null;
    }
    groupPeersRef.current.forEach((peer) => {
      try {
        peer.destroy();
      } catch (_) {}
    });
    groupPeersRef.current.clear();
    setGroupVoicePeers([]);

    const prevCall = activeCallGroupRef.current;
    if (prevCall && socketRef.current) {
      if (prevCall.mode === "audio") {
        socketRef.current.emit("leave_group_voice", {
          groupId: prevCall.id,
          groupName: prevCall.name,
        });
      } else {
        socketRef.current.emit("leave_group_video", {
          groupId: prevCall.id,
          groupName: prevCall.name,
        });
      }
    }
    activeCallGroupRef.current = null;
    setActiveGroupCall(null);
    setIsFullScreenCall(false);
  };

  const cleanupOneToOneCall = (notifyPeer = false) => {
    const currentCall = videoCallDataRef.current;
    if (notifyPeer && socketRef.current) {
      if (currentCall?.userToCall && callAcceptedRef.current) {
        socketRef.current.emit("end_1on1_call", { to: currentCall.userToCall });
      } else if (callerIdRef.current && callAcceptedRef.current) {
        socketRef.current.emit("end_1on1_call", { to: callerIdRef.current });
      }
    }

    setCallAccepted(false);
    setVideoCallData({
      isActive: false,
      initiator: false,
      userToCall: null,
      signal: null,
      isAudioOnly: false,
    });
    setStream((prevStream) => {
      if (prevStream) {
        prevStream.getTracks().forEach((track) => {
          track.stop();
          track.enabled = false;
        });
      }
      return null;
    });
    setRemoteStream((prevRemote) => {
      if (prevRemote) {
        prevRemote.getTracks().forEach((track) => track.stop());
      }
      return null;
    });
    setIsMuted(false);
    setIsVideoOff(false);

    if (connectionRef.current) {
      try {
        connectionRef.current.destroy();
      } catch (_) {}
      connectionRef.current = null;
    }
  };

  useEffect(() => {
    loadStudyGroups();
    loadOnlineCount();
    if (userProfile?.id) loadMyPendingInvites();

    const onlinePoll = setInterval(loadOnlineCount, 30000);
    return () => {
      clearInterval(onlinePoll);
      leaveActiveGroupCall();
      cleanupOneToOneCall(true);
    };
  }, [userProfile?.id]);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setSocketStatus("disconnected");
      return;
    }

    setSocketStatus("connecting");
    const socket = io(SOCKET_URL, {
      auth: { token },
      query: { userId: userProfile?.id, userName: userProfile?.name },
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    const createGroupVoicePeer = (targetSocketId: string, targetName: string, initiator: boolean) => {
      if (!localStreamRef.current) return null;
      const peer = new SimplePeer({
        initiator,
        trickle: false,
        stream: localStreamRef.current,
        config: ICE_CONFIG,
      });

      peer.on("signal", (signal) => {
        socket.emit("group_voice_signal", {
          targetSocketId,
          callerSocketId: socket.id,
          signal,
          callerName: userProfile?.name,
          userId: userProfile?.id,
        });
      });

      peer.on("stream", (incomingStream) => {
        setGroupVoicePeers((prev) => {
          if (prev.find((p) => p.socketId === targetSocketId)) return prev;
          return [...prev, { socketId: targetSocketId, userName: targetName, stream: incomingStream }];
        });
      });

      const dropPeer = () => {
        if (groupPeersRef.current.get(targetSocketId) === peer) {
          groupPeersRef.current.delete(targetSocketId);
        }
        setGroupVoicePeers((prev) => prev.filter((p) => p.socketId !== targetSocketId));
      };

      peer.on("close", dropPeer);
      peer.on("error", dropPeer);
      return peer;
    };

    socket.on("connect", () => {
      setSocketStatus("connected");
      loadOnlineCount();
      socket.emit("join_room", "global_notifications");

      if (activeChannelRef.current) {
        socket.emit("join_room", activeChannelRef.current);
      }
      if (userProfile?.id) {
        socket.emit("join_room", String(userProfile.id));
      }
      studyGroups.forEach((g: any) => {
        if (g.is_member) socket.emit("join_room", g.name);
      });
    });

    socket.on("disconnect", () => {
      setSocketStatus("disconnected");
    });

    socket.on("connect_error", () => {
      setSocketStatus("disconnected");
    });

    socket.on("refresh_groups", () => {
      loadStudyGroups();
    });

    socket.on("refresh_group_members", (data: any) => {
      if (data?.groupId) loadGroupMembers(data.groupId);
    });

    socket.on("receive_message", (data: any) => {
      setChatCache((prev) => {
        const roomMsgs = prev[data.room] || [];
        if (data.id && roomMsgs.some((m) => m.id === data.id)) {
          return prev;
        }
        const newCache = {
          ...prev,
          [data.room]: [
            ...roomMsgs,
            {
              id: data.id || Date.now(),
              user: data.user,
              message: data.message,
              time:
                data.time ||
                new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              avatar: data.avatar || data.user?.[0] || "?",
              type: data.type || "text",
              fileName: data.fileName,
              attachmentUrl: data.attachmentUrl,
              replyTo: data.replyTo,
              reactions: data.reactions,
            },
          ],
        };
        persistChatCache(newCache);
        return newCache;
      });

      if (data.room === activeChannelRef.current) {
        scrollToBottom();
      }
    });

    socket.on("user_typing", (data: any) => {
      if (!data?.room || !data?.userId) return;
      if (String(data.userId) === String(userProfile?.id)) return;
      setTypingByRoom((prev) => ({
        ...prev,
        [data.room]: {
          ...(prev[data.room] || {}),
          [String(data.userId)]: data.userName || "Someone",
        },
      }));
    });

    socket.on("user_stopped_typing", (data: any) => {
      if (!data?.room || !data?.userId) return;
      setTypingByRoom((prev) => {
        const roomMap = { ...(prev[data.room] || {}) };
        delete roomMap[String(data.userId)];
        return { ...prev, [data.room]: roomMap };
      });
    });

    socket.on("message_reaction_updated", (data: any) => {
      if (!data?.room || !data?.messageId) return;
      setChatCache((prev) => ({
        ...prev,
        [data.room]: (prev[data.room] || []).map((m) =>
          m.id === data.messageId ? { ...m, reactions: data.reactions } : m
        ),
      }));
    });

    socket.on("call_user", (data) => {
      setIncomingCall(true);
      setCallerName(data.name || "Unknown");
      setCallerSignal(data.signal);
      setCallerId(data.from);
    });

    socket.on("call_accepted", (signal) => {
      setCallAccepted(true);
      if (connectionRef.current) {
        connectionRef.current.signal(signal);
      }
    });

    socket.on("focus_link_started", (data) => {
      if (data.room === activeChannelRef.current) {
        setIsFocusLinked(true);
        setFocusStartTime(data.startTime);
        setActiveFocusUsers((prev) => [...new Set([...prev, data.user])]);

        setChannelMessages((prev) => [
          ...prev,
          {
            id: Date.now(),
            user: "System",
            message: `🎯 ${data.user} started a Focused Study Link! All members are encouraged to join and stay on this tab.`,
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            avatar: "🤖",
            type: "text",
          },
        ]);
      }
    });

    socket.on("online_status_changed", () => {
      loadOnlineCount();
    });

    socket.on("focus_link_broken", (data) => {
      if (data.room === activeChannelRef.current) {
        setActiveFocusUsers((prev) => prev.filter((u) => u !== data.user));
      }
    });

    socket.on("call_rejected", () => {
      cleanupOneToOneCall(false);
      toast.info("The user declined your call.");
    });

    socket.on("call_cancelled", (data) => {
      if (incomingCallRef.current && callerIdRef.current === data.from) {
        setIncomingCall(false);
        setCallerName("");
        setCallerSignal(null);
        setCallerId("");
      }
    });

    socket.on("call_ended", () => {
      cleanupOneToOneCall(false);
    });

    socket.on("group_call_active", (data) => {
      if (activeGroupIdRef.current && String(data.groupId) === String(activeGroupIdRef.current)) {
        setActiveCallBanner(data);
      }
    });

    socket.on("group_call_ended", (data) => {
      if (activeGroupIdRef.current && String(data.groupId) === String(activeGroupIdRef.current)) {
        setActiveCallBanner(null);
      }
    });

    socket.on("group_video_active", (data) => {
      if (activeGroupIdRef.current && String(data.groupId) === String(activeGroupIdRef.current)) {
        setActiveVideoCallBanner(data);
      }
    });

    socket.on("group_video_ended", (data) => {
      if (activeGroupIdRef.current && String(data.groupId) === String(activeGroupIdRef.current)) {
        setActiveVideoCallBanner(null);
      }
    });

    socket.on("group_voice_user_joined", (data) => {
      if (localStreamRef.current) {
        const peer = createGroupVoicePeer(data.socketId, data.userName, true);
        if (peer) groupPeersRef.current.set(data.socketId, peer);
      }
    });

    socket.on("group_voice_signal_receive", (data) => {
      if (localStreamRef.current) {
        let peer = groupPeersRef.current.get(data.callerSocketId);
        if (!peer) {
          peer = createGroupVoicePeer(data.callerSocketId, data.callerName, false);
          if (peer) groupPeersRef.current.set(data.callerSocketId, peer);
        }
        peer?.signal(data.signal);
      }
    });

    socket.on("group_voice_user_left", (data) => {
      const peer = groupPeersRef.current.get(data.socketId);
      if (peer) {
        try {
          peer.destroy();
        } catch (_) {}
        groupPeersRef.current.delete(data.socketId);
      }
      setGroupVoicePeers((prev) => prev.filter((p) => p.socketId !== data.socketId));
    });

    socket.on("group_pomodoro_started", (data) => {
      if (activeGroupIdRef.current && String(data.groupId) === String(activeGroupIdRef.current)) {
        setPomodoro({
          isRunning: true,
          timeLeft: data.timeLeft,
          duration: data.duration,
          phase: "study",
        });
        setIsFocusLinked(true);
        setFocusStartTime(Date.now());

        if (data.startedBy === userProfile?.name) {
          const sysMsg = {
            id: Date.now(),
            user: "System",
            message: `🎯 ${data.startedBy || "Someone"} started a ${data.duration / 60}m Focused Study Session! Stay on this tab to maintain your Focus Link.`,
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            avatar: "🤖",
            room: activeChannelRef.current,
          };
          socket.emit("send_message", sysMsg);
          fetch(`${API_BASE_URL}/messages/send`, {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify({
              message: sysMsg.message,
              groupName: activeChannelRef.current,
            }),
          }).catch((err) => console.error("Failed to save system message", err));
        }
      }
    });

    socket.on("group_pomodoro_tick", (data) => {
      if (activeGroupIdRef.current && String(data.groupId) === String(activeGroupIdRef.current)) {
        setPomodoro({
          isRunning: data.isRunning,
          timeLeft: data.timeLeft,
          duration: data.duration,
          phase: data.phase,
        });
        if (data.phase === "break" && isFocusLinkedRef.current) {
          setIsFocusLinked(false);
          setChannelMessages((prev) => [
            ...prev,
            {
              id: Date.now(),
              user: "System",
              message: "☕ Break time! Focus Link paused. Feel free to switch tabs.",
              time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              avatar: "🤖",
              type: "text",
            },
          ]);
        }
      }
    });

    socket.on("group_pomodoro_ended", (data) => {
      if (activeGroupIdRef.current && String(data.groupId) === String(activeGroupIdRef.current)) {
        setPomodoro(null);
        setIsFocusLinked(false);
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [userProfile?.id]);

  // Cleanly tear down previous group calls & reset channel state on channel change
  useEffect(() => {
    if (activeCallGroupRef.current && activeCallGroupRef.current.name !== activeChannel) {
      leaveActiveGroupCall();
    }

    setIsFocusLinked(false);
    setFocusStartTime(null);
    setActiveFocusUsers([]);
    setActiveTab("chat");
    setPomodoro(null);
    setLibraryNotes([]);
    setGroupGoals([]);
    setGroupMeets([]);

    if (!activeChannel) return;

    if (socketRef.current) {
      if (userProfile?.id) socketRef.current.emit("join_room", String(userProfile.id));
      socketRef.current.emit("join_room", activeChannel);
    }
    loadChannelMessages(activeChannel);

    const ag = studyGroups.find((g) => g.name === activeChannel);
    if (ag && socketRef.current) {
      socketRef.current.emit("check_group_pomodoro", { groupId: ag.id, groupName: ag.name });
    }
  }, [activeChannel]);

  const breakFocusLink = (reason: string) => {
    if (!activeChannelRef.current || !isFocusLinkedRef.current) return;

    setIsFocusLinked(false);
    isFocusLinkedRef.current = false;
    setFocusStartTime(null);

    socketRef.current?.emit("break_focus_link", {
      room: activeChannelRef.current,
      user: userProfile?.name || "Anonymous",
      reason,
    });

    const sysMsg = {
      id: Date.now(),
      user: "System",
      message: `⚠️ ${userProfile?.name || "Anonymous"}'s focus link was broken (${reason}).`,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      avatar: "🤖",
      room: activeChannelRef.current,
    };
    socketRef.current?.emit("send_message", sysMsg);

    fetch(`${API_BASE_URL}/messages/send`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({
        message: sysMsg.message,
        groupName: activeChannelRef.current,
      }),
    }).catch((err) => console.error("Failed to save system message", err));
  };

  useEffect(() => {
    if (!isFocusLinked) return;

    const handleVisibilityChange = () => {
      if (document.hidden && isFocusLinkedRef.current) {
        breakFocusLink("Tab switched / Window minimized");
      }
    };

    const handleBlur = () => {
      if (isFocusLinkedRef.current) {
        if (focusBlurTimeoutRef.current) clearTimeout(focusBlurTimeoutRef.current);
        focusBlurTimeoutRef.current = setTimeout(() => {
          if (!document.hasFocus() && isFocusLinkedRef.current) {
            breakFocusLink("Window focus lost");
          }
        }, 1000);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
      if (focusBlurTimeoutRef.current) {
        clearTimeout(focusBlurTimeoutRef.current);
        focusBlurTimeoutRef.current = null;
      }
    };
  }, [isFocusLinked, activeChannel]);

  const loadStudyGroups = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/groups`, {
        headers: getAuthHeaders(false),
      });
      if (res.ok) {
        const data = await res.json();
        const groups = Array.isArray(data) ? data : [];
        setStudyGroups(groups);
        if (userProfile?.id) {
          try {
            localStorage.setItem(`notehub_study_groups_${userProfile.id}`, JSON.stringify(groups));
          } catch (_) {}
        }
        groups.forEach((g: any) => {
          if (g.is_member && socketRef.current) socketRef.current.emit("join_room", g.name);
        });
      }
    } catch (e) {
      console.error("Failed to load study groups", e);
    }
  };

  const loadOnlineCount = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/users/collaborators`, {
        headers: getAuthHeaders(false),
      });
      if (res.ok) {
        const data = await res.json();
        const online = (Array.isArray(data) ? data : []).filter(
          (u: any) => u.is_online && u.id !== userProfile?.id
        );
        setOnlineUsers(online);
        setOnlineCount(online.length);
      }
    } catch (e) {
      console.error("Failed to load online count", e);
    }
  };

  const loadChannelMessages = async (channel: string) => {
    if (!channel) return;
    try {
      const res = await fetch(`${API_BASE_URL}/messages/group/${encodeURIComponent(channel)}`, {
        headers: getAuthHeaders(false),
      });
      if (res.ok) {
        const data = await res.json();
        setChatCache((prev) => {
          const existingMsgs = prev[channel] || [];
          const fetchedMsgs: Message[] = (Array.isArray(data) ? data : []).map((m: any) => ({
            id: m.id,
            user: m.user_name,
            message: m.message,
            time: new Date(m.created_at).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
            avatar: m.user_name?.[0] || "?",
            type: m.message_type === "file" ? "file" : "text",
            fileName: m.attachment_name || undefined,
            attachmentUrl: m.attachment_url || undefined,
          }));

          const merged = [...fetchedMsgs];
          existingMsgs.forEach((em) => {
            if (
              em.user === "System" ||
              !merged.find((fm) => fm.id === em.id || (fm.message === em.message && fm.user === em.user))
            ) {
              merged.push(em);
            }
          });

          const newCache = { ...prev, [channel]: merged };
          persistChatCache(newCache);
          return newCache;
        });
        if (channel === activeChannelRef.current) scrollToBottom();
      }
    } catch (e) {
      console.error("Failed to load messages", e);
    }
  };

  const loadLibrary = async (groupId: number) => {
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/groups/${groupId}/library`, {
        headers: getAuthHeaders(false),
      });
      if (res.ok) setLibraryNotes(await res.json());
    } catch (e) {
      console.error("Failed to load library", e);
    }
  };

  const loadGoals = async (groupId: number) => {
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/groups/${groupId}/goals`, {
        headers: getAuthHeaders(false),
      });
      if (res.ok) setGroupGoals(await res.json());
    } catch (e) {
      console.error("Failed to load goals", e);
    }
  };

  const loadMeets = async (groupId: number) => {
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/groups/${groupId}/meets`, {
        headers: getAuthHeaders(false),
      });
      if (res.ok) setGroupMeets(await res.json());
    } catch (e) {
      console.error("Failed to load meets", e);
    }
  };

  useEffect(() => {
    const ag = studyGroups.find((g) => g.name === activeChannel);
    if (!ag) return;
    if (activeTab === "library") loadLibrary(ag.id);
    else if (activeTab === "goals") loadGoals(ag.id);
    else if (activeTab === "meets") loadMeets(ag.id);
  }, [activeTab, activeChannel]);

  const startPomodoro = (duration: number) => {
    const ag = studyGroups.find((g) => g.name === activeChannel);
    if (!ag || !socketRef.current) return;
    const bounded = Math.min(180, Math.max(1, Number(duration) || 25));
    socketRef.current.emit("start_group_pomodoro", {
      groupId: ag.id,
      groupName: ag.name,
      duration: bounded,
      userName: userProfile?.name || "Someone",
    });
  };

  const stopPomodoro = () => {
    const ag = studyGroups.find((g) => g.name === activeChannel);
    if (!ag || !socketRef.current) return;
    socketRef.current.emit("stop_group_pomodoro", { groupId: ag.id, groupName: ag.name });
  };

  const handleUnpinNote = async (noteId: number) => {
    const ag = studyGroups.find((g) => g.name === activeChannel);
    if (!ag) return;
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/groups/${ag.id}/library/${noteId}`, {
        method: "DELETE",
        headers: getAuthHeaders(false),
      });
      if (res.ok) loadLibrary(ag.id);
    } catch (err) {
      console.error(err);
    }
  };

  const handleLibraryCardClick = async (noteId: number) => {
    try {
      const res = await fetch(`${API_BASE_URL}/notes/${noteId}`, {
        headers: getAuthHeaders(false),
      });
      if (res.ok) {
        setPreviewNote(await res.json());
      } else {
        toast.error("Failed to load note details.");
      }
    } catch (e) {
      console.error(e);
      toast.error("Error loading note preview");
    }
  };

  const triggerAuthenticatedDownload = async (apiUrl: string, filename: string) => {
    const fileRes = await fetch(apiUrl, { headers: getAuthHeaders(false) });
    if (!fileRes.ok) throw new Error("Failed to download file");
    const blob = await fileRes.blob();
    const objUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objUrl;
    link.setAttribute("download", filename || "Notehub_Document");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objUrl);
  };

  const handleDownloadLibraryNote = async (note: any) => {
    try {
      const id = note.id || note.note_id;
      fetch(`${API_BASE_URL}/notes/${id}/download`, {
        method: "PUT",
        headers: getAuthHeaders(),
      }).catch(() => {});

      if (note.file_name) {
        await triggerAuthenticatedDownload(
          `${API_BASE_URL}/notes/file/${encodeURIComponent(note.file_name)}?download=true`,
          note.file_name || note.title
        );
      } else if (note.file_url) {
        const downloadUrl = `${note.file_url}${note.file_url.includes("?") ? "&" : "?"}download=true`;
        const link = document.createElement("a");
        link.href = downloadUrl;
        link.setAttribute("download", note.title || "Notehub_Document");
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (e) {
      console.error("Download error:", e);
      toast.error("Failed to download note");
    }
  };

  const handleDownloadAttachment = async (msg: Message) => {
    if (!msg.attachmentUrl) return;
    try {
      const resolvedUrl = resolveAttachmentApiUrl(msg.attachmentUrl);
      await triggerAuthenticatedDownload(resolvedUrl, msg.fileName || "attachment");
    } catch (err) {
      console.error("Attachment download error:", err);
      toast.error("Failed to download attachment.");
    }
  };

  const handleAddGoal = async () => {
    const ag = studyGroups.find((g) => g.name === activeChannel);
    if (!ag || !newGoalTitle.trim()) return;
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/groups/${ag.id}/goals`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          title: newGoalTitle,
          description: newGoalDesc,
          assignedTo: newGoalAssignee,
        }),
      });
      if (!res.ok) throw new Error();
      setNewGoalTitle("");
      setNewGoalDesc("");
      setNewGoalAssignee(null);
      setShowAddGoalModal(false);
      loadGoals(ag.id);
    } catch (e) {
      toast.error("Failed to add goal.");
    }
  };

  const handleToggleGoal = async (goalId: number, completed: boolean) => {
    const ag = studyGroups.find((g) => g.name === activeChannel);
    if (!ag) return;
    const prevGoals = groupGoals;
    setGroupGoals((prev) =>
      prev.map((g) => (g.id === goalId ? { ...g, is_completed: !completed } : g))
    );
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/groups/${ag.id}/goals/${goalId}`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: JSON.stringify({ is_completed: !completed }),
      });
      if (!res.ok) throw new Error("Failed to update goal");
    } catch (e) {
      setGroupGoals(prevGoals);
      toast.error("Failed to update goal.");
      console.error("Failed to toggle goal", e);
    }
  };

  const handleDeleteGoal = async (goalId: number) => {
    const ag = studyGroups.find((g) => g.name === activeChannel);
    if (!ag) return;
    const prevGoals = groupGoals;
    setGroupGoals((prev) => prev.filter((g) => g.id !== goalId));
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/groups/${ag.id}/goals/${goalId}`, {
        method: "DELETE",
        headers: getAuthHeaders(false),
      });
      if (!res.ok) throw new Error("Failed to delete goal");
    } catch (e) {
      setGroupGoals(prevGoals);
      toast.error("Failed to delete goal.");
      console.error("Failed to delete goal", e);
    }
  };

  const handleAddMeet = async () => {
    const ag = studyGroups.find((g) => g.name === activeChannel);
    if (!ag || !newMeetTitle.trim() || !newMeetDate) return;
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/groups/${ag.id}/meets`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          title: newMeetTitle,
          description: newMeetDesc,
          scheduledAt: newMeetDate,
          durationMinutes: newMeetDuration,
          meetType: newMeetType,
        }),
      });
      if (!res.ok) throw new Error();
      setNewMeetTitle("");
      setNewMeetDesc("");
      setNewMeetDate("");
      setShowAddMeetModal(false);
      loadMeets(ag.id);
    } catch (e) {
      toast.error("Failed to schedule meet.");
    }
  };

  const handleDeleteMeet = async (meetId: number) => {
    const ag = studyGroups.find((g) => g.name === activeChannel);
    if (!ag) return;
    try {
      await fetch(`${API_BASE_URL}/collaboration/groups/${ag.id}/meets/${meetId}`, {
        method: "DELETE",
        headers: getAuthHeaders(false),
      });
      loadMeets(ag.id);
    } catch (e) {
      console.error("Failed to delete meet", e);
    }
  };

  const handleSaveSettings = async () => {
    const ag = studyGroups.find((g) => g.name === activeChannel);
    if (!ag) return;
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/groups/${ag.id}/settings`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          theme_color: settingsTheme,
          avatar_emoji: settingsEmoji,
          is_private: settingsPrivate,
          allow_member_invites: settingsAllowInvites,
        }),
      });
      if (res.ok) {
        loadStudyGroups();
        setShowSettingsModal(false);
        toast.success("Group settings updated");
      } else {
        const d = await res.json();
        toast.error(d.error || "Failed to save settings");
      }
    } catch (e) {
      toast.error("Failed to save settings.");
    }
  };

  const handlePromoteMember = async (targetUserId: number, isAdmin: boolean) => {
    const ag = studyGroups.find((g) => g.name === activeChannel);
    if (!ag) return;
    try {
      const res = await fetch(
        `${API_BASE_URL}/collaboration/groups/${ag.id}/members/${targetUserId}/role`,
        {
          method: "PATCH",
          headers: getAuthHeaders(),
          body: JSON.stringify({ is_admin: isAdmin }),
        }
      );
      if (res.ok) {
        loadGroupMembers(ag.id);
      } else {
        const d = await res.json().catch(() => ({}));
        toast.error(d.error || "Failed to update member role.");
      }
    } catch (e) {
      toast.error("Failed to update member role.");
    }
  };

  const activeGroup = studyGroups.find((g) => g.name === activeChannel);
  const activeTheme = THEME_COLORS[activeGroup?.theme_color || "indigo"] || THEME_COLORS.indigo;
  const isCreator = Boolean(
    activeGroup && userProfile?.id && Number(activeGroup.creator_id) === Number(userProfile.id)
  );
  const isSiteAdmin = userProfile?.role === "admin";
  const isGroupAdmin = Boolean(
    userProfile?.id &&
      groupMembers.some((m) => Number(m.id) === Number(userProfile.id) && Boolean(m.is_admin))
  );
  const canManageMembers = isCreator || isGroupAdmin || isSiteAdmin;
  const canInvite = canManageMembers || activeGroup?.allow_member_invites !== false;
  const canDeleteGroup = isCreator || isSiteAdmin;

  const toggleVoiceCall = async () => {
    if (activeGroupCall === "audio") {
      leaveActiveGroupCall();
      return;
    }

    if (activeGroupCall === "video") {
      leaveActiveGroupCall();
    }

    if (!activeGroup) return;
    try {
      const micStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = micStream;
      activeCallGroupRef.current = { id: activeGroup.id, name: activeGroup.name, mode: "audio" };
      setActiveGroupCall("audio");

      socketRef.current?.emit("join_group_voice", {
        groupId: activeGroup.id,
        userId: userProfile?.id,
        userName: userProfile?.name,
        groupName: activeGroup.name,
      });

      const msgText = `🔊 ${userProfile?.name} has started a Voice Channel! Click the phone icon at the top to join.`;
      const msgData = {
        room: activeGroup.name,
        user: "System",
        message: msgText,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        avatar: "🤖",
        type: "text",
      };
      socketRef.current?.emit("send_message", msgData);
      fetch(`${API_BASE_URL}/messages/send`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ message: msgText, groupName: activeGroup.name }),
      }).catch(() => {});
    } catch (err) {
      console.error("Failed to get microphone", err);
      toast.error("Microphone access denied.");
    }
  };

  const toggleVideoCall = () => {
    if (activeGroupCall === "video") {
      leaveActiveGroupCall();
      return;
    }

    if (activeGroupCall === "audio") {
      leaveActiveGroupCall();
    }

    if (!activeGroup || !socketRef.current) return;
    activeCallGroupRef.current = { id: activeGroup.id, name: activeGroup.name, mode: "video" };
    setActiveGroupCall("video");
    socketRef.current.emit("join_group_video", {
      groupId: activeGroup.id,
      userId: userProfile?.id,
      userName: userProfile?.name,
      groupName: activeGroup.name,
    });

    const msgText = `📹 ${userProfile?.name} has started a Video Session! Click the video icon at the top to join.`;
    const msgData = {
      room: activeGroup.name,
      user: "System",
      message: msgText,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      avatar: "🤖",
      type: "text",
    };
    socketRef.current.emit("send_message", msgData);
    fetch(`${API_BASE_URL}/messages/send`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ message: msgText, groupName: activeGroup.name }),
    }).catch(() => {});
  };

  const handleChangeMessage = (val: string) => {
    setNewMessage(val);
    if (!activeChannel || !socketRef.current) return;

    const now = Date.now();
    if (val.trim() && now - lastTypingEmitRef.current > 1500) {
      lastTypingEmitRef.current = now;
      socketRef.current.emit("typing_start", { room: activeChannel });
    }

    if (typingStopTimerRef.current) clearTimeout(typingStopTimerRef.current);
    typingStopTimerRef.current = setTimeout(() => {
      socketRef.current?.emit("typing_stop", { room: activeChannel });
    }, 2500);
  };

  const handleReactMessage = (messageId: number, emoji: string) => {
    if (!activeChannel || !socketRef.current) return;
    socketRef.current.emit("message_reaction", {
      room: activeChannel,
      messageId,
      emoji,
    });
  };

  const handleSend = async () => {
    if (!newMessage.trim() || !activeChannel) return;
    const textToSend = newMessage.trim();
    const channel = activeChannel;
    const replySnapshot = replyingTo
      ? { id: replyingTo.id, user: replyingTo.user, message: replyingTo.message }
      : undefined;
    const tempId = -Date.now();
    const optimisticMsg = {
      id: tempId,
      user: userProfile?.name || "Anonymous",
      message: textToSend,
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      avatar: userProfile?.name?.[0] || "?",
      type: "text" as const,
      status: "sending" as const,
      replyTo: replySnapshot,
    };

    setNewMessage("");
    setReplyingTo(null);
    if (typingStopTimerRef.current) clearTimeout(typingStopTimerRef.current);
    socketRef.current?.emit("typing_stop", { room: channel });
    setChatCache((prev) => ({
      ...prev,
      [channel]: [...(prev[channel] || []), optimisticMsg],
    }));

    try {
      const res = await fetch(`${API_BASE_URL}/messages/send`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          message: textToSend,
          groupName: channel,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to send message");
      }
      const saved = await res.json();
      setChatCache((prev) => ({
        ...prev,
        [channel]: (prev[channel] || []).map((m) =>
          m.id === tempId
            ? {
                ...m,
                id: saved.id,
                message: saved.message || m.message,
                status: "sent" as const,
              }
            : m
        ),
      }));
      socketRef.current?.emit("send_message", {
        room: channel,
        id: saved.id,
        user: userProfile?.name || "Anonymous",
        message: saved.message,
        time: new Date(saved.created_at || Date.now()).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        avatar: userProfile?.name?.[0] || "?",
        type: "text",
        replyTo: replySnapshot,
      });
    } catch (e: any) {
      setChatCache((prev) => ({
        ...prev,
        [channel]: (prev[channel] || []).filter((m) => m.id !== tempId),
      }));
      setNewMessage(textToSend);
      toast.error(e?.message || "Failed to send message");
    }
  };

  const handleFileUpload = () => {
    if (!activeChannel) return;
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".pdf,.doc,.docx,.pptx,.ppt,.txt,.csv,.xml,.png,.jpg,.jpeg,.webp";
    input.onchange = async (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 10 * 1024 * 1024) {
        toast.warning("Attachments must be 10MB or smaller.");
        return;
      }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("groupName", activeChannel);

      setIsUploadingAttachment(true);
      try {
        const res = await fetch(`${API_BASE_URL}/messages/upload`, {
          method: "POST",
          headers: getAuthHeaders(false),
          body: formData,
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Failed to upload attachment");
        }
        const saved = await res.json();
        socketRef.current?.emit("send_message", {
          room: activeChannel,
          id: saved.id,
          user: saved.user_name || userProfile?.name || "Anonymous",
          message: saved.message,
          time: new Date(saved.created_at || Date.now()).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          avatar: (saved.user_name || userProfile?.name || "?")[0],
          type: "file",
          fileName: saved.attachment_name || file.name,
          attachmentUrl: saved.attachment_url,
        });
        scrollToBottom();
      } catch (err: any) {
        toast.error(err?.message || "Failed to attach file.");
      } finally {
        setIsUploadingAttachment(false);
      }
    };
    input.click();
  };

  const findPartners = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/partners`, {
        headers: getAuthHeaders(false),
      });
      if (res.ok) {
        const partners: Partner[] = await res.json();
        const otherPartners = partners.filter(
          (p) => !userProfile || String(p.id) !== String(userProfile.id)
        );
        const partnerList =
          otherPartners.length > 0
            ? otherPartners.map((p) => `• ${p.name} (${p.points} pts)`).join("\n")
            : "No online study partners at the moment.";
        toast.info(`Online Study Partners:\n${partnerList}`);
      }
    } catch (e) {
      toast.error("Failed to find partners. Please try again.");
    }
  };

  const startCallMedia = async (isAudioOnly: boolean) => {
    try {
      const currentStream = await navigator.mediaDevices.getUserMedia({
        video: !isAudioOnly,
        audio: true,
      });
      setStream(currentStream);
      setIsVideoOff(isAudioOnly);
      return currentStream;
    } catch (err: any) {
      console.error("Media error", err);
      if (err.name === "NotReadableError" || err.name === "TrackStartError") {
        toast.warning("Camera/microphone is in use by another tab. Continuing without local media.");
        const canvas = document.createElement("canvas");
        canvas.width = 640;
        canvas.height = 480;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#27272a";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = "#a1a1aa";
          ctx.font = "30px Arial";
          ctx.textAlign = "center";
          ctx.fillText("Camera in use", canvas.width / 2, canvas.height / 2);
        }
        const canvasStream = canvas.captureStream(15);
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const dst = oscillator.connect(audioCtx.createMediaStreamDestination());
        oscillator.start();
        const audioTrack = (dst as any).stream.getAudioTracks()[0];
        audioTrack.enabled = false;
        canvasStream.addTrack(audioTrack);
        setStream(canvasStream);
        setIsVideoOff(true);
        return canvasStream;
      }

      toast.error("Could not access microphone/camera. Please check your permissions.");
      return null;
    }
  };

  const initiateCall = async (targetUserId: number, isAudioOnly = false) => {
    cleanupOneToOneCall(false);
    const currentStream = await startCallMedia(isAudioOnly);
    if (!currentStream) return;

    setVideoCallData({
      isActive: true,
      initiator: true,
      userToCall: targetUserId,
      signal: null,
      isAudioOnly,
    });

    const peer = new SimplePeer({
      initiator: true,
      trickle: false,
      stream: currentStream,
      config: ICE_CONFIG,
    });

    peer.on("signal", (data) => {
      socketRef.current?.emit("call_user", {
        userToCall: targetUserId,
        signalData: data,
        from: socketRef.current.id,
        name: userProfile?.name || "Anonymous",
      });
    });

    peer.on("stream", (incomingRemote) => {
      setRemoteStream(incomingRemote);
    });

    peer.on("error", () => cleanupOneToOneCall(false));
    peer.on("close", () => cleanupOneToOneCall(false));

    connectionRef.current = peer;
  };

  const acceptCall = async () => {
    setIncomingCall(false);
    const currentStream = await startCallMedia(false);
    if (!currentStream) return;

    setCallAccepted(true);
    setVideoCallData({
      isActive: true,
      initiator: false,
      userToCall: callerId,
      signal: callerSignal,
      isAudioOnly: false,
    });

    const peer = new SimplePeer({
      initiator: false,
      trickle: false,
      stream: currentStream,
      config: ICE_CONFIG,
    });

    peer.on("signal", (data) => {
      socketRef.current?.emit("answer_call", { signal: data, to: callerId });
    });

    peer.on("stream", (incomingRemote) => {
      setRemoteStream(incomingRemote);
    });

    peer.on("error", () => cleanupOneToOneCall(false));
    peer.on("close", () => cleanupOneToOneCall(false));

    peer.signal(callerSignal);
    connectionRef.current = peer;
  };

  const rejectCall = () => {
    socketRef.current?.emit("reject_1on1_call", { to: callerId });
    setIncomingCall(false);
    setCallerName("");
    setCallerSignal(null);
    setCallerId("");
  };

  const cancelCall = () => {
    socketRef.current?.emit("cancel_1on1_call", { to: videoCallData.userToCall });
    cleanupOneToOneCall(false);
  };

  const handleEndCall = () => {
    cleanupOneToOneCall(true);
  };

  const toggleMute = () => {
    if (stream) {
      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = isMuted;
        setIsMuted(!isMuted);
      }
    }
  };

  const toggleVideo = () => {
    if (stream) {
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = isVideoOff;
        setIsVideoOff(!isVideoOff);
      }
    }
  };

  const handleCreateGroup = async () => {
    if (!newGroupName.trim()) return;
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/groups`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          name: newGroupName,
          description: `Study group for ${newGroupSubject || "general topics"}`,
          subject: newGroupSubject || "General",
        }),
      });

      if (!res.ok) {
        let errData: any = {};
        try {
          errData = await res.json();
        } catch (_) {}
        throw new Error(errData.error || "Failed to create group");
      }

      const created = await res.json();
      if (selectedInvites.length > 0 && created.id) {
        await fetch(`${API_BASE_URL}/collaboration/groups/${created.id}/invite`, {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify({ userIds: selectedInvites }),
        });
      }
      setShowCreateGroupModal(false);
      setNewGroupName("");
      setNewGroupSubject("");
      setSelectedInvites([]);
      setStudentSearch("");
      socketRef.current?.emit("group_update");
      await loadStudyGroups();
      if (created.name) setActiveChannel(created.name);
    } catch (e: any) {
      toast.error(e.message || "Failed to create group. Please try again.");
    }
  };

  const handleJoinGroup = async (groupId: number, groupName: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/groups/${groupId}/join`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({}),
      });
      if (res.ok) {
        socketRef.current?.emit("group_member_update", { groupId });
        await loadStudyGroups();
        setActiveChannel(groupName);
      } else {
        const d = await res.json().catch(() => ({}));
        toast.error(d.error || "Unable to join group.");
      }
    } catch (e) {
      toast.error("Failed to join group. Please try again.");
    }
  };

  const handleLeaveGroup = async () => {
    if (!activeGroup) return;
    const ok = await confirm({
      title: "Leave Study Group",
      message: `Leave "${activeGroup.name}"? You can rejoin later if it's public.`,
      confirmText: "Leave Group",
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/groups/${activeGroup.id}/leave`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({}),
      });
      if (res.ok) {
        leaveActiveGroupCall();
        setShowGroupAdminModal(false);
        setActiveChannel("");
        socketRef.current?.emit("group_member_update", { groupId: activeGroup.id });
        loadStudyGroups();
        toast.success(`Left ${activeGroup.name}`);
      } else {
        const d = await res.json().catch(() => ({}));
        toast.error(d.error || "Failed to leave group.");
      }
    } catch (e) {
      toast.error("Failed to leave group.");
    }
  };

  const handleSubmitHelp = async () => {
    if (!helpSubject.trim() || !helpMessage.trim()) {
      toast.warning("Please fill in both subject and message.");
      return;
    }
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/help`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          subject: helpSubject,
          message: helpMessage,
        }),
      });
      if (res.ok) {
        setShowHelpModal(false);
        setHelpSubject("");
        setHelpMessage("");
        toast.success("Help request submitted! Other students will be notified.");
      }
    } catch (e) {
      toast.error("Failed to submit help request. Please try again.");
    }
  };

  const loadGroupMembers = async (groupId: number) => {
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/groups/${groupId}/members`, {
        headers: getAuthHeaders(false),
      });
      if (res.ok) setGroupMembers(await res.json());
    } catch (e) {
      console.error("Failed to load group members", e);
    }
  };

  const loadAllStudents = async (groupId: number) => {
    try {
      const res = await fetch(
        `${API_BASE_URL}/collaboration/students?excludeGroupId=${groupId}`,
        { headers: getAuthHeaders(false) }
      );
      if (res.ok) setAllStudents(await res.json());
    } catch (e) {
      console.error("Failed to load students", e);
    }
  };

  const loadPendingGroupInvites = async (groupId: number) => {
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/groups/${groupId}/invites`, {
        headers: getAuthHeaders(false),
      });
      if (res.ok) setPendingGroupInvites(await res.json());
    } catch (e) {
      console.error("Failed to load group invites", e);
    }
  };

  const loadMyPendingInvites = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/invites/pending`, {
        headers: getAuthHeaders(false),
      });
      if (res.ok) setMyPendingInvites(await res.json());
    } catch (e) {
      console.error("Failed to load my invites", e);
    }
  };

  useEffect(() => {
    if (showGroupAdminModal && activeGroup?.id) {
      loadGroupMembers(activeGroup.id);
      if (canInvite) {
        loadAllStudents(activeGroup.id);
        loadPendingGroupInvites(activeGroup.id);
      }
      setSelectedInvites([]);
      setStudentSearch("");
      setInviteStatus(null);
    }
  }, [showGroupAdminModal, activeGroup?.id]);

  useEffect(() => {
    if (activeGroup) {
      loadGroupMembers(activeGroup.id);
      socketRef.current?.emit("check_active_call", {
        groupId: activeGroup.id,
        groupName: activeGroup.name,
      });
      socketRef.current?.emit("check_active_video_call", {
        groupId: activeGroup.id,
        groupName: activeGroup.name,
      });
    } else {
      setGroupMembers([]);
      setActiveCallBanner(null);
      setActiveVideoCallBanner(null);
    }
  }, [activeChannel]);

  const toggleInviteSelect = (uid: number) => {
    setSelectedInvites((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleSendInvites = async () => {
    if (!selectedInvites.length || !activeGroup) return;
    setInviteStatus("sending");
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/groups/${activeGroup.id}/invite`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ userIds: selectedInvites }),
      });
      if (res.ok) {
        setSelectedInvites([]);
        setInviteStatus("sent");
        loadPendingGroupInvites(activeGroup.id);
        loadAllStudents(activeGroup.id);
        setTimeout(() => setInviteStatus(null), 3000);
      } else {
        const d = await res.json();
        setInviteStatus("error");
        toast.error(d.error || "Failed to send invites.");
      }
    } catch (e) {
      setInviteStatus("error");
      toast.error("Failed to send invites.");
    }
  };

  const handleAcceptInvite = async (inviteId: number) => {
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/invites/${inviteId}/accept`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({}),
      });
      if (res.ok) {
        socketRef.current?.emit("group_update");
        loadMyPendingInvites();
        loadStudyGroups();
      }
    } catch (e) {
      toast.error("Failed to accept invite.");
    }
  };

  const handleRejectInvite = async (inviteId: number) => {
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/invites/${inviteId}/reject`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({}),
      });
      if (res.ok) loadMyPendingInvites();
    } catch (e) {
      toast.error("Failed to reject invite.");
    }
  };

  const handleKickMember = async (targetUserId: number) => {
    if (!activeGroup) return;
    const ok = await confirm({
      title: "Remove Member",
      message: "Are you sure you want to kick this member from the study group?",
      confirmText: "Remove",
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/groups/${activeGroup.id}/kick`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ targetUserId }),
      });
      if (res.ok) {
        socketRef.current?.emit("group_member_update", { groupId: activeGroup.id });
        loadGroupMembers(activeGroup.id);
        loadStudyGroups();
        toast.success("Member removed.");
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to kick member.");
      }
    } catch (e) {
      toast.error("Failed to kick member.");
    }
  };

  const handleDeleteGroup = async () => {
    if (!activeGroup) return;
    const ok = await confirm({
      title: "Delete Study Group",
      message:
        "Are you sure you want to completely delete this group? This action cannot be undone.",
      confirmText: "Delete Group",
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await fetch(`${API_BASE_URL}/collaboration/groups/${activeGroup.id}`, {
        method: "DELETE",
        headers: getAuthHeaders(false),
      });
      if (res.ok) {
        leaveActiveGroupCall();
        setShowGroupAdminModal(false);
        setActiveChannel("");
        socketRef.current?.emit("group_update");
        loadStudyGroups();
        toast.success("Study group deleted.");
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to delete group.");
      }
    } catch (e) {
      toast.error("Failed to delete group.");
    }
  };

  const filteredStudents = allStudents.filter(
    (s) =>
      (s.name || "").toLowerCase().includes(studentSearch.toLowerCase()) ||
      (s.email || "").toLowerCase().includes(studentSearch.toLowerCase()) ||
      (s.department || "").toLowerCase().includes(studentSearch.toLowerCase())
  );

  const socketBadge =
    socketStatus === "connected"
      ? { dot: "bg-emerald-500", ping: "bg-emerald-400", label: "Live Sync" }
      : socketStatus === "connecting"
      ? { dot: "bg-amber-500", ping: "bg-amber-400", label: "Connecting..." }
      : { dot: "bg-red-500", ping: "", label: "Disconnected" };

  return (
    <div className="w-full h-screen overflow-hidden bg-stone-100 dark:bg-stone-950 pt-16 flex flex-col">
      {myPendingInvites.length > 0 && (
        <div className="bg-indigo-600 text-white px-4 py-2 flex items-center justify-between shrink-0 z-20">
          <div className="flex items-center gap-2 text-sm font-medium">
            <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
            You have {myPendingInvites.length} pending group invite
            {myPendingInvites.length > 1 ? "s" : ""}
          </div>
          <button
            onClick={() => setShowInvitePanel(!showInvitePanel)}
            className="text-xs bg-white/20 hover:bg-white/30 px-3 py-1 rounded-full transition font-semibold"
          >
            {showInvitePanel ? "Hide" : "View Invites"}
          </button>
        </div>
      )}

      {showInvitePanel && myPendingInvites.length > 0 && (
        <div className="bg-indigo-50 dark:bg-indigo-900/20 border-b border-indigo-200 dark:border-indigo-800 px-4 py-3 space-y-2 shrink-0 z-20">
          {myPendingInvites.map((inv) => (
            <div
              key={inv.id}
              className="flex items-center justify-between bg-white dark:bg-stone-900 rounded-xl px-4 py-2.5 border border-indigo-100 dark:border-indigo-800 shadow-sm"
            >
              <div>
                <p className="text-sm font-bold text-stone-900 dark:text-white">
                  {inv.group_name}{" "}
                  <span className="text-indigo-500 font-normal text-xs">• {inv.subject}</span>
                </p>
                <p className="text-xs text-stone-500">
                  Invited by <span className="font-semibold">{inv.inviter_name}</span>
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleRejectInvite(inv.id)}
                  className="px-3 py-1.5 text-xs text-stone-500 hover:text-red-500 border border-stone-200 dark:border-stone-700 rounded-lg hover:border-red-300 transition"
                >
                  Decline
                </button>
                <button
                  onClick={() => handleAcceptInvite(inv.id)}
                  className="px-3 py-1.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold transition shadow-sm"
                >
                  Accept & Join
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Title Bar */}
      <div className="px-6 py-3 bg-white dark:bg-stone-900 border-b border-stone-200 dark:border-stone-800 shadow-sm z-10 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold font-heading text-stone-900 dark:text-white flex items-center gap-2">
            <span className="flex h-3 w-3 relative">
              {socketBadge.ping && (
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full ${socketBadge.ping} opacity-75`}
                ></span>
              )}
              <span className={`relative inline-flex rounded-full h-3 w-3 ${socketBadge.dot}`}></span>
            </span>
            Real-Time Collaboration
          </h1>
          <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
            ({socketBadge.label})
          </span>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowHelpModal(true)}
            className="flex items-center gap-1 px-3 py-1.5 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-sm font-semibold hover:bg-red-100 dark:hover:bg-red-900/40 transition"
          >
            <HelpCircle className="w-4 h-4" /> SOS
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden max-w-[1600px] w-full mx-auto">
        <CollaborateSidebar
          studyGroups={studyGroups}
          activeChannel={activeChannel}
          activeGroup={activeGroup}
          groupMembers={groupMembers}
          onlineUsers={onlineUsers}
          onlineCount={onlineCount}
          searchTerm={searchTerm}
          userProfile={userProfile}
          onSearchChange={setSearchTerm}
          onSelectChannel={setActiveChannel}
          onJoinGroup={handleJoinGroup}
          onFindPartners={findPartners}
          onOpenCreateGroup={() => setShowCreateGroupModal(true)}
          onInitiateCall={initiateCall}
        />

        {/* Right Main Area */}
        <div className="flex-1 flex flex-col bg-stone-50 dark:bg-[#0a0a0a] relative before:absolute before:inset-0 before:bg-[radial-gradient(circle_at_1px_1px,rgba(99,102,241,0.12)_1px,transparent_0)] before:bg-[length:24px_24px] before:opacity-40 dark:before:opacity-20 before:pointer-events-none z-0">
          {activeChannel ? (
            <div className="flex-1 flex flex-col h-full relative">
              <div
                className="h-16 px-6 bg-white/80 dark:bg-stone-900/80 backdrop-blur-md border-b border-stone-200 dark:border-stone-800 flex justify-between items-center z-20 shrink-0"
                style={{ borderBottomColor: activeTheme.primary + "30" }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-full font-bold flex items-center justify-center text-lg"
                    style={{ background: activeTheme.light, color: activeTheme.text }}
                  >
                    {activeGroup?.avatar_emoji || activeChannel.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-bold text-stone-900 dark:text-white capitalize flex items-center gap-2">
                      {activeChannel}
                      {activeGroup?.is_private && <Lock className="w-3.5 h-3.5 text-stone-400" />}
                    </h3>
                    <p className="text-xs text-stone-500 dark:text-stone-400 flex items-center gap-1">
                      <span className={`w-1.5 h-1.5 rounded-full ${socketBadge.dot}`}></span>
                      {socketStatus === "connected" ? "Active Session" : socketBadge.label}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {pomodoro ? (
                    <div
                      className="flex items-center gap-2 px-3 py-1.5 rounded-full border shadow-sm"
                      style={{
                        borderColor:
                          pomodoro.phase === "study" ? activeTheme.primary + "40" : "#f43f5e40",
                        background:
                          pomodoro.phase === "study" ? activeTheme.dark : "rgba(244,63,94,0.1)",
                      }}
                    >
                      <div className="relative w-6 h-6">
                        <svg className="w-6 h-6 transform -rotate-90" viewBox="0 0 24 24">
                          <circle
                            cx="12"
                            cy="12"
                            r="10"
                            fill="none"
                            stroke="currentColor"
                            className="text-stone-200 dark:text-stone-700"
                            strokeWidth="2.5"
                          />
                          <circle
                            cx="12"
                            cy="12"
                            r="10"
                            fill="none"
                            stroke={pomodoro.phase === "study" ? activeTheme.primary : "#f43f5e"}
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeDasharray={62.83}
                            strokeDashoffset={
                              62.83 * (1 - pomodoro.timeLeft / (pomodoro.duration || 1))
                            }
                            style={{ transition: "stroke-dashoffset 1s linear" }}
                          />
                        </svg>
                      </div>
                      <span
                        className="font-mono font-bold text-sm"
                        style={{
                          color: pomodoro.phase === "study" ? activeTheme.text : "#e11d48",
                        }}
                      >
                        {Math.floor(pomodoro.timeLeft / 60).toString().padStart(2, "0")}:
                        {(pomodoro.timeLeft % 60).toString().padStart(2, "0")}
                      </span>
                      <span
                        className="text-[10px] font-bold uppercase tracking-wide flex items-center gap-1"
                        style={{
                          color: pomodoro.phase === "study" ? activeTheme.text : "#e11d48",
                        }}
                      >
                        {pomodoro.phase === "study" ? "📚 Study Focus" : "☕ Break"}
                      </span>
                      <button
                        onClick={stopPomodoro}
                        className="p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-full transition"
                        title="Stop Timer"
                      >
                        <Square className="w-3.5 h-3.5 text-red-500 fill-red-500" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      {[25, 45, 60].map((d) => (
                        <button
                          key={d}
                          onClick={() => startPomodoro(d)}
                          className="px-2 py-1 text-[11px] font-bold rounded-lg transition hover:shadow-sm"
                          style={{ color: activeTheme.text, background: activeTheme.dark }}
                          title={`Start ${d}min Pomodoro`}
                        >
                          <Timer className="w-3 h-3 inline mr-0.5" />
                          {d}m
                        </button>
                      ))}
                    </div>
                  )}

                  <StudyTimer
                    isActive={videoCallData.isActive && callAccepted}
                    isLinked={isFocusLinked}
                    startTime={focusStartTime}
                  />

                  {activeFocusUsers.length > 0 && (
                    <div className="flex -space-x-2 overflow-hidden">
                      {activeFocusUsers.map((u, i) => (
                        <div
                          key={i}
                          title={`${u} is in Focus Mode`}
                          className="inline-block h-6 w-6 rounded-full ring-2 ring-white dark:ring-stone-900 bg-rose-500 flex items-center justify-center text-[10px] font-bold text-white uppercase"
                        >
                          {u[0]}
                        </div>
                      ))}
                    </div>
                  )}

                  {canManageMembers && (
                    <button
                      onClick={() => {
                        setSettingsTheme(activeGroup?.theme_color || "indigo");
                        setSettingsEmoji(activeGroup?.avatar_emoji || "📚");
                        setSettingsPrivate(activeGroup?.is_private || false);
                        setSettingsAllowInvites(activeGroup?.allow_member_invites !== false);
                        setShowSettingsModal(true);
                      }}
                      className="p-2 text-stone-400 hover:text-stone-700 dark:hover:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-full transition"
                      title="Group Settings"
                    >
                      <Settings className="w-5 h-5" />
                    </button>
                  )}

                  <button
                    onClick={() => setShowGroupAdminModal(true)}
                    className="p-2 text-stone-400 hover:text-stone-700 dark:hover:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-full transition"
                    title={canManageMembers ? "Manage Members" : "Group Members & Options"}
                  >
                    <Users className="w-5 h-5" />
                  </button>

                  <button
                    onClick={toggleVoiceCall}
                    className={`p-2 rounded-full transition ${
                      activeGroupCall === "audio"
                        ? "text-emerald-500 bg-emerald-50 dark:bg-emerald-900/30"
                        : "text-stone-400 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
                    }`}
                    title="Toggle Group Audio Call"
                  >
                    <Phone className="w-5 h-5" />
                  </button>
                  <button
                    onClick={toggleVideoCall}
                    className={`p-2 rounded-full transition ${
                      activeGroupCall === "video"
                        ? "text-pink-500 bg-pink-50 dark:bg-pink-900/30"
                        : "text-stone-400 hover:text-pink-500 hover:bg-pink-50 dark:hover:bg-pink-900/20"
                    }`}
                    title="Toggle Group Video Call"
                  >
                    <Video className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Tab Bar */}
              <div className="flex items-center gap-1 px-4 py-2 bg-white/60 dark:bg-stone-900/60 backdrop-blur-sm border-b border-stone-200 dark:border-stone-800 shrink-0 z-15">
                {([
                  { key: "chat", label: "Chat", icon: MessageSquare },
                  { key: "library", label: "Library", icon: BookOpen },
                  { key: "goals", label: "Goals", icon: Target },
                  { key: "meets", label: "Meets", icon: Calendar },
                ] as const).map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                      activeTab === tab.key
                        ? "text-white shadow-lg"
                        : "text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
                    }`}
                    style={
                      activeTab === tab.key
                        ? { background: activeTheme.primary, boxShadow: `0 4px 14px ${activeTheme.ring}` }
                        : {}
                    }
                  >
                    <tab.icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                ))}
              </div>

              <CallOverlay
                activeGroup={activeGroup}
                userProfile={userProfile}
                activeGroupCall={activeGroupCall}
                activeCallBanner={activeCallBanner}
                activeVideoCallBanner={activeVideoCallBanner}
                groupVoicePeers={groupVoicePeers}
                isFullScreenCall={isFullScreenCall}
                videoCallData={videoCallData}
                callAccepted={callAccepted}
                isMuted={isMuted}
                isVideoOff={isVideoOff}
                userVideoRef={userVideo}
                partnerVideoRef={partnerVideo}
                incomingCall={incomingCall}
                callerName={callerName}
                onToggleVoiceCall={toggleVoiceCall}
                onToggleVideoCall={toggleVideoCall}
                onSetFullScreenCall={setIsFullScreenCall}
                onToggleMute={toggleMute}
                onToggleVideo={toggleVideo}
                onEndCall={handleEndCall}
                onCancelCall={cancelCall}
                onAcceptCall={acceptCall}
                onRejectCall={rejectCall}
              />

              {activeTab === "chat" && (
                <ChatPanel
                  activeChannel={activeChannel}
                  messages={channelMessages}
                  userProfile={userProfile}
                  activeTheme={activeTheme}
                  newMessage={newMessage}
                  isUploadingAttachment={isUploadingAttachment}
                  messagesEndRef={messagesEndRef}
                  typingUsers={Object.values(typingByRoom[activeChannel] || {})}
                  replyingTo={replyingTo}
                  onSetReplyingTo={setReplyingTo}
                  onReactMessage={handleReactMessage}
                  onChangeMessage={handleChangeMessage}
                  onSendMessage={handleSend}
                  onAttachFile={handleFileUpload}
                  onDownloadAttachment={handleDownloadAttachment}
                />
              )}

              {activeTab === "library" && (
                <LibraryTab
                  libraryNotes={libraryNotes}
                  activeTheme={activeTheme}
                  onCardClick={handleLibraryCardClick}
                  onDownloadNote={handleDownloadLibraryNote}
                  onUnpinNote={handleUnpinNote}
                />
              )}

              {activeTab === "goals" && (
                <GoalsTab
                  groupGoals={groupGoals}
                  activeTheme={activeTheme}
                  onOpenAddGoal={() => setShowAddGoalModal(true)}
                  onToggleGoal={handleToggleGoal}
                  onDeleteGoal={handleDeleteGoal}
                />
              )}

              {activeTab === "meets" && (
                <MeetsTab
                  groupMeets={groupMeets}
                  activeTheme={activeTheme}
                  onOpenAddMeet={() => setShowAddMeetModal(true)}
                  onDeleteMeet={handleDeleteMeet}
                />
              )}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-stone-400">
              <MessageSquare className="w-16 h-16 mb-4 opacity-20" />
              <p>Select a study group or online partner to start collaborating.</p>
            </div>
          )}
        </div>
      </div>

      {/* Preserve 1-on-1 / incoming call overlays even when no group channel is selected */}
      {!activeChannel && (videoCallData.isActive || incomingCall) && (
        <CallOverlay
          activeGroup={undefined}
          userProfile={userProfile}
          activeGroupCall={null}
          activeCallBanner={null}
          activeVideoCallBanner={null}
          groupVoicePeers={[]}
          isFullScreenCall={false}
          videoCallData={videoCallData}
          callAccepted={callAccepted}
          isMuted={isMuted}
          isVideoOff={isVideoOff}
          userVideoRef={userVideo}
          partnerVideoRef={partnerVideo}
          incomingCall={incomingCall}
          callerName={callerName}
          onToggleVoiceCall={toggleVoiceCall}
          onToggleVideoCall={toggleVideoCall}
          onSetFullScreenCall={setIsFullScreenCall}
          onToggleMute={toggleMute}
          onToggleVideo={toggleVideo}
          onEndCall={handleEndCall}
          onCancelCall={cancelCall}
          onAcceptCall={acceptCall}
          onRejectCall={rejectCall}
        />
      )}

      <GroupModals
        activeGroup={activeGroup}
        activeTheme={activeTheme}
        userProfile={userProfile}
        isCreator={isCreator}
        isSiteAdmin={isSiteAdmin}
        canManageMembers={canManageMembers}
        canInvite={canInvite}
        canDeleteGroup={canDeleteGroup}
        showCreateGroupModal={showCreateGroupModal}
        newGroupName={newGroupName}
        newGroupSubject={newGroupSubject}
        setNewGroupName={setNewGroupName}
        setNewGroupSubject={setNewGroupSubject}
        onCloseCreateGroup={() => {
          setShowCreateGroupModal(false);
          setSelectedInvites([]);
          setStudentSearch("");
        }}
        onCreateGroup={handleCreateGroup}
        allStudents={allStudents}
        filteredStudents={filteredStudents}
        studentSearch={studentSearch}
        setStudentSearch={setStudentSearch}
        onFocusLoadStudents={() => {
          if (allStudents.length === 0) loadAllStudents(-1);
        }}
        selectedInvites={selectedInvites}
        toggleInviteSelect={toggleInviteSelect}
        pendingGroupInvites={pendingGroupInvites}
        inviteStatus={inviteStatus}
        onSendInvites={handleSendInvites}
        showHelpModal={showHelpModal}
        helpSubject={helpSubject}
        helpMessage={helpMessage}
        setHelpSubject={setHelpSubject}
        setHelpMessage={setHelpMessage}
        onCloseHelpModal={() => setShowHelpModal(false)}
        onSubmitHelp={handleSubmitHelp}
        showGroupAdminModal={showGroupAdminModal}
        groupMembers={groupMembers}
        onlineUsers={onlineUsers}
        onCloseGroupAdminModal={() => setShowGroupAdminModal(false)}
        onKickMember={handleKickMember}
        onLeaveGroup={handleLeaveGroup}
        onDeleteGroup={handleDeleteGroup}
        showAddGoalModal={showAddGoalModal}
        newGoalTitle={newGoalTitle}
        newGoalDesc={newGoalDesc}
        newGoalAssignee={newGoalAssignee}
        setNewGoalTitle={setNewGoalTitle}
        setNewGoalDesc={setNewGoalDesc}
        setNewGoalAssignee={setNewGoalAssignee}
        onCloseAddGoalModal={() => setShowAddGoalModal(false)}
        onAddGoal={handleAddGoal}
        showAddMeetModal={showAddMeetModal}
        newMeetTitle={newMeetTitle}
        newMeetDesc={newMeetDesc}
        newMeetDate={newMeetDate}
        newMeetDuration={newMeetDuration}
        newMeetType={newMeetType}
        setNewMeetTitle={setNewMeetTitle}
        setNewMeetDesc={setNewMeetDesc}
        setNewMeetDate={setNewMeetDate}
        setNewMeetDuration={setNewMeetDuration}
        setNewMeetType={setNewMeetType}
        onCloseAddMeetModal={() => setShowAddMeetModal(false)}
        onAddMeet={handleAddMeet}
        showSettingsModal={showSettingsModal}
        settingsTheme={settingsTheme}
        settingsEmoji={settingsEmoji}
        settingsPrivate={settingsPrivate}
        settingsAllowInvites={settingsAllowInvites}
        setSettingsTheme={setSettingsTheme}
        setSettingsEmoji={setSettingsEmoji}
        setSettingsPrivate={setSettingsPrivate}
        setSettingsAllowInvites={setSettingsAllowInvites}
        onCloseSettingsModal={() => setShowSettingsModal(false)}
        onSaveSettings={handleSaveSettings}
        onPromoteMember={handlePromoteMember}
      />

      <NotePreviewModal
        isOpen={!!previewNote}
        onClose={() => setPreviewNote(null)}
        note={previewNote}
        onDownload={handleDownloadLibraryNote}
        userProfile={userProfile}
        onRateUpdate={() => {}}
      />
    </div>
  );
}

const CollaborationPageWithBoundary = (props) => {
  return (
    // @ts-ignore
    <ErrorBoundary>
      <CollaborationPage {...props} />
    </ErrorBoundary>
  );
};

export default CollaborationPageWithBoundary;
