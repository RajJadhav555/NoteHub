import React, { useState, useEffect } from "react";
import { Phone, Video, PhoneOff, Mic, MicOff, VideoOff, Maximize2, X } from "lucide-react/dist/esm/lucide-react";
import type { StudyGroup } from "./types";

export function StudyTimer({
  isActive,
  isLinked,
  startTime,
}: {
  isActive: boolean;
  isLinked: boolean;
  startTime: number | null;
}) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isActive) {
      interval = setInterval(() => setSeconds((s) => s + 1), 1000);
    } else if (isLinked && startTime) {
      const updateSync = () => {
        const diff = Math.floor((Date.now() - startTime) / 1000);
        setSeconds(diff > 0 ? diff : 0);
      };
      updateSync();
      interval = setInterval(updateSync, 1000);
    } else {
      setSeconds(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, isLinked, startTime]);

  const formatTime = (ts: number) => {
    const h = Math.floor(ts / 3600);
    const m = Math.floor((ts % 3600) / 60);
    const s = ts % 60;
    return `${h > 0 ? h + ":" : ""}${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  if (!isActive && !isLinked) return null;

  return (
    <div
      className={`flex items-center gap-2 px-3 py-1 rounded-full font-mono font-bold text-sm border shadow-inner transition-colors duration-500 ${
        isLinked
          ? "bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800"
          : "bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800"
      }`}
    >
      <span
        className={`animate-pulse w-2 h-2 rounded-full shadow-[0_0_8px_rgba(239,68,68,0.8)] ${
          isLinked ? "bg-rose-500" : "bg-red-500"
        }`}
      />
      {isLinked && (
        <span className="text-[10px] mr-1 uppercase font-sans tracking-tight">Focus Link</span>
      )}
      {formatTime(seconds)}
    </div>
  );
}

interface CallBannerData {
  participants: { userName: string; userId: string }[];
  groupId: number | string;
  groupName: string;
}

interface CallOverlayProps {
  activeGroup: StudyGroup | undefined;
  userProfile: any;
  activeGroupCall: "audio" | "video" | null;
  activeCallBanner: CallBannerData | null;
  activeVideoCallBanner: CallBannerData | null;
  groupVoicePeers: { socketId: string; userName: string; stream: MediaStream }[];
  isFullScreenCall: boolean;
  videoCallData: any;
  callAccepted: boolean;
  isMuted: boolean;
  isVideoOff: boolean;
  userVideoRef: any;
  partnerVideoRef: any;
  incomingCall: boolean;
  callerName: string;
  onToggleVoiceCall: () => void;
  onToggleVideoCall: () => void;
  onSetFullScreenCall: (val: boolean) => void;
  onToggleMute: () => void;
  onToggleVideo: () => void;
  onEndCall: () => void;
  onCancelCall: () => void;
  onAcceptCall: () => void;
  onRejectCall: () => void;
}

export function CallOverlay({
  activeGroup,
  userProfile,
  activeGroupCall,
  activeCallBanner,
  activeVideoCallBanner,
  groupVoicePeers,
  isFullScreenCall,
  videoCallData,
  callAccepted,
  isMuted,
  isVideoOff,
  userVideoRef,
  partnerVideoRef,
  incomingCall,
  callerName,
  onToggleVoiceCall,
  onToggleVideoCall,
  onSetFullScreenCall,
  onToggleMute,
  onToggleVideo,
  onEndCall,
  onCancelCall,
  onAcceptCall,
  onRejectCall,
}: CallOverlayProps) {
  return (
    <>
      {activeCallBanner && activeGroupCall !== "audio" && activeGroup && (
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 border-b border-emerald-700 p-4 shrink-0 shadow-xl z-10 animate-fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <Phone className="w-6 h-6 text-white" />
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-ping" />
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full" />
              </div>
              <div>
                <div className="text-white font-bold text-sm">🔊 Active Voice Call</div>
                <div className="text-emerald-100 text-xs">
                  {activeCallBanner.participants.map((p) => p.userName).join(", ")}{" "}
                  {activeCallBanner.participants.length === 1 ? "is" : "are"} in the call
                </div>
              </div>
            </div>
            <button
              onClick={onToggleVoiceCall}
              className="px-5 py-2.5 bg-white text-emerald-700 font-bold text-sm rounded-xl hover:bg-emerald-50 transition shadow-lg flex items-center gap-2"
            >
              <Phone className="w-4 h-4" /> Join Now
            </button>
          </div>
        </div>
      )}

      {activeVideoCallBanner && activeGroupCall !== "video" && activeGroup && (
        <div className="bg-gradient-to-r from-pink-600 to-rose-600 border-b border-pink-700 p-4 shrink-0 shadow-xl z-10 animate-fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <Video className="w-6 h-6 text-white" />
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-ping" />
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full" />
              </div>
              <div>
                <div className="text-white font-bold text-sm">📹 Active Video Session</div>
                <div className="text-pink-100 text-xs">
                  {activeVideoCallBanner.participants.map((p) => p.userName).join(", ")}{" "}
                  {activeVideoCallBanner.participants.length === 1 ? "is" : "are"} in the call
                </div>
              </div>
            </div>
            <button
              onClick={onToggleVideoCall}
              className="px-5 py-2.5 bg-white text-pink-700 font-bold text-sm rounded-xl hover:bg-pink-50 transition shadow-lg flex items-center gap-2"
            >
              <Video className="w-4 h-4" /> Join Now
            </button>
          </div>
        </div>
      )}

      {activeGroupCall === "audio" && activeGroup && (
        <div className="bg-stone-900 border-b border-stone-800 p-4 shrink-0 shadow-xl overflow-hidden animate-fade-in z-10 transition-all min-h-[120px] relative flex flex-col justify-center">
          <div className="absolute top-2 left-2 px-2 py-1 bg-black/60 text-white text-xs rounded uppercase tracking-wider z-20 font-bold backdrop-blur-sm shadow flex items-center gap-2">
            <span className="animate-pulse w-2 h-2 bg-emerald-500 rounded-full" />
            Live Voice Channel: {activeGroup.name}
          </div>
          <button
            onClick={onToggleVoiceCall}
            className="absolute top-2 right-2 z-20 p-2 bg-black/60 text-white hover:bg-red-500 rounded transition backdrop-blur-sm shadow"
            title="Leave Channel"
          >
            <PhoneOff className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-4 mt-6 overflow-x-auto pb-2">
            <div className="flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-900/40 font-bold flex items-center justify-center text-emerald-700 dark:text-emerald-400 text-lg border-2 border-emerald-500 relative">
                {userProfile?.name?.[0]}
              </div>
              <span className="text-xs mt-1 text-emerald-500 font-bold">You</span>
            </div>
            {groupVoicePeers.map((p) => (
              <div key={p.socketId} className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-indigo-100 dark:bg-indigo-900/40 font-bold flex items-center justify-center text-indigo-700 dark:text-indigo-400 text-lg ring-2 ring-indigo-500/50">
                  {p.userName?.[0] || "?"}
                </div>
                <span className="text-xs mt-1 text-stone-400 font-medium truncate w-16 text-center">
                  {p.userName}
                </span>
                <audio
                  ref={(el) => {
                    if (el && p.stream && el.srcObject !== p.stream) el.srcObject = p.stream;
                  }}
                  autoPlay
                />
              </div>
            ))}
            {groupVoicePeers.length === 0 && (
              <div className="text-stone-500 text-sm italic mt-2 ml-4">Waiting for others to join...</div>
            )}
          </div>
        </div>
      )}

      {activeGroupCall === "video" && activeGroup && (
        <div
          className={`bg-stone-900 border-b border-stone-800 flex gap-0 shrink-0 shadow-xl overflow-hidden animate-fade-in transition-all relative ${
            isFullScreenCall ? "fixed inset-0 z-[100] w-full h-full" : "z-10 h-[400px]"
          }`}
        >
          <div className="absolute top-2 left-2 px-2 py-1 bg-black/60 text-white text-xs rounded uppercase tracking-wider z-20 font-bold backdrop-blur-sm shadow flex items-center gap-2">
            <span className="animate-pulse w-2 h-2 bg-red-500 rounded-full" />
            Live Group Session
          </div>
          <div className="absolute top-2 right-2 z-20 flex items-center gap-2">
            <button
              onClick={() => onSetFullScreenCall(!isFullScreenCall)}
              className="p-2 bg-black/60 text-white hover:bg-stone-700 rounded transition backdrop-blur-sm shadow"
              title={isFullScreenCall ? "Exit Fullscreen" : "Fullscreen"}
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                onToggleVideoCall();
                onSetFullScreenCall(false);
              }}
              className="p-2 bg-black/60 text-white hover:bg-red-500 rounded transition backdrop-blur-sm shadow"
              title="Leave Call"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <iframe
            allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write"
            allowFullScreen
            src={`https://meet.jit.si/NoteHub-Group-${activeGroup.id}#config.prejoinPageEnabled=false&userInfo.displayName="${encodeURIComponent(
              userProfile?.name || "Student"
            )}"`}
            className="w-full h-full border-0"
            title="Group Video Meeting"
          />
        </div>
      )}

      {videoCallData.isActive && (
        <div className="bg-stone-900 border-b border-stone-800 p-4 flex gap-4 shrink-0 shadow-xl overflow-hidden animate-fade-in z-10 transition-all h-[260px] relative">
          <div className="absolute top-2 left-2 px-2 py-1 bg-black/50 text-white text-xs rounded uppercase tracking-wider z-20 font-bold backdrop-blur-sm shadow flex items-center gap-2">
            <span className="animate-pulse w-2 h-2 bg-red-500 rounded-full" />
            Live Study Session
          </div>
          <div className="flex-1 relative bg-stone-800 rounded-xl overflow-hidden border border-stone-700 shadow-md">
            {callAccepted ? (
              <video ref={partnerVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 bg-stone-800/50">
                <div className="w-16 h-16 rounded-full bg-stone-700 animate-pulse mb-3 flex items-center justify-center">
                  <Phone className="w-6 h-6 text-stone-500" />
                </div>
                Calling...
              </div>
            )}
            <div className="absolute bottom-2 left-2 bg-black/60 px-2 py-1 rounded text-white text-xs backdrop-blur-sm">
              Partner
            </div>
          </div>
          <div className="w-[30%] min-w-[200px] relative bg-stone-800 rounded-xl overflow-hidden border border-stone-700 shadow-md">
            <video
              ref={userVideoRef}
              muted
              autoPlay
              playsInline
              className={`w-full h-full object-cover mirror ${isVideoOff ? "hidden" : ""}`}
            />
            {isVideoOff && (
              <div className="w-full h-full flex items-center justify-center bg-stone-800 text-stone-500 flex-col">
                <VideoOff className="w-8 h-8 mb-2 opacity-50" />
                <span className="text-xs">Camera Off</span>
              </div>
            )}
            <div className="absolute bottom-2 left-2 bg-black/60 px-2 py-1 rounded text-white text-xs backdrop-blur-sm">
              You
            </div>
          </div>

          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex items-center gap-3 bg-stone-900/80 backdrop-blur-md px-4 py-2 rounded-full border border-stone-700/50 shadow-2xl z-20">
            {callAccepted ? (
              <>
                <button
                  onClick={onToggleMute}
                  className={`p-3 rounded-full transition ${
                    isMuted
                      ? "bg-red-500/90 text-white"
                      : "bg-stone-700/80 hover:bg-stone-600 text-stone-200"
                  }`}
                >
                  {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
                <button
                  onClick={onToggleVideo}
                  className={`p-3 rounded-full transition ${
                    isVideoOff
                      ? "bg-red-500/90 text-white"
                      : "bg-stone-700/80 hover:bg-stone-600 text-stone-200"
                  }`}
                >
                  {isVideoOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                </button>
                <button
                  onClick={onEndCall}
                  className="p-3 rounded-full bg-red-600 hover:bg-red-700 text-white transition shadow-lg shadow-red-500/20"
                  title="End Call"
                >
                  <PhoneOff className="w-5 h-5" />
                </button>
              </>
            ) : (
              <button
                onClick={onCancelCall}
                className="px-4 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white font-medium transition shadow-lg shadow-red-500/20 flex items-center gap-2"
              >
                <PhoneOff className="w-4 h-4" /> Cancel Call
              </button>
            )}
          </div>
        </div>
      )}

      {incomingCall && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-bounce-in">
          <div className="bg-white dark:bg-stone-900 rounded-3xl p-8 shadow-2xl max-w-sm w-full text-center border border-stone-200 dark:border-stone-800 content-center">
            <div className="w-24 h-24 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex flex-col items-center justify-center mx-auto mb-6 relative">
              <div className="absolute inset-0 bg-indigo-400 rounded-full animate-ping opacity-20"></div>
              <Phone className="w-10 h-10 text-indigo-600 dark:text-indigo-400" />
            </div>
            <h3 className="text-2xl font-bold text-stone-900 dark:text-white mb-2">{callerName}</h3>
            <p className="text-stone-500 dark:text-stone-400 mb-8 font-medium">Incoming study call...</p>

            <div className="flex gap-6 justify-center">
              <button
                onClick={onRejectCall}
                className="w-16 h-16 rounded-full bg-red-50 dark:bg-red-900/20 text-red-600 border border-red-200 dark:border-red-800/50 flex flex-col items-center justify-center hover:bg-red-100 dark:hover:bg-red-900/40 hover:scale-105 transition shadow-lg"
              >
                <PhoneOff className="w-6 h-6" />
              </button>
              <button
                onClick={onAcceptCall}
                className="w-16 h-16 rounded-full bg-emerald-500 text-white border border-emerald-600 flex flex-col items-center justify-center hover:bg-emerald-600 hover:scale-105 transition shadow-xl shadow-emerald-500/30 animate-pulse"
              >
                <Video className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
