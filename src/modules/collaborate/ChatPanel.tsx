import React from "react";
import { File, Paperclip, Send, Download, LoaderCircle as Loader2 } from "lucide-react/dist/esm/lucide-react";
import type { Message, ThemePalette } from "./types";

interface ChatPanelProps {
  activeChannel: string;
  messages: Message[];
  userProfile: any;
  activeTheme: ThemePalette;
  newMessage: string;
  isUploadingAttachment: boolean;
  messagesEndRef: any;
  onChangeMessage: (val: string) => void;
  onSendMessage: () => void;
  onAttachFile: () => void;
  onDownloadAttachment: (msg: Message) => void;
}

export function ChatPanel({
  activeChannel,
  messages,
  userProfile,
  activeTheme,
  newMessage,
  isUploadingAttachment,
  messagesEndRef,
  onChangeMessage,
  onSendMessage,
  onAttachFile,
  onDownloadAttachment,
}: ChatPanelProps) {
  return (
    <>
      <div className="flex-1 overflow-y-auto p-6 space-y-6 z-10 scrollbar-hide">
        <div className="text-center py-4">
          <span className="bg-stone-200 dark:bg-stone-800/80 text-stone-500 dark:text-stone-400 text-xs px-3 py-1 rounded-full border border-stone-300 dark:border-stone-700 backdrop-blur-sm shadow-sm">
            This is the start of the #{activeChannel} chat.
          </span>
        </div>

        {messages.map((msg, idx) => {
          const isMine = msg.user === userProfile?.name;
          return (
            <div key={msg.id || idx} className={`flex ${isMine ? "justify-end" : "justify-start"} animate-fade-in-up`}>
              <div className={`flex items-end max-w-[75%] gap-2 ${isMine ? "flex-row-reverse" : ""}`}>
                {!isMine && (
                  <div className="w-7 h-7 bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900/50 dark:to-indigo-900/50 border border-purple-200 dark:border-purple-800 rounded-full flex items-center justify-center text-xs font-bold text-purple-700 dark:text-purple-300 shadow-sm shrink-0">
                    {msg.avatar}
                  </div>
                )}
                <div className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}>
                  {!isMine && (
                    <span className="text-xs text-stone-500 dark:text-stone-400 mb-1 ml-1 font-medium">
                      {msg.user}
                    </span>
                  )}
                  <div
                    className={`p-3 rounded-2xl shadow-sm text-sm ${
                      isMine
                        ? "text-white rounded-br-sm"
                        : "bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-200 border border-stone-200 dark:border-stone-700 rounded-bl-sm"
                    }`}
                    style={
                      isMine
                        ? { background: activeTheme.primary, boxShadow: `0 2px 8px ${activeTheme.ring}` }
                        : {}
                    }
                  >
                    {msg.type === "file" ? (
                      <button
                        type="button"
                        onClick={() => onDownloadAttachment(msg)}
                        disabled={!msg.attachmentUrl}
                        className="flex items-center gap-2 font-medium hover:underline opacity-95 disabled:opacity-60 text-left"
                        title={msg.attachmentUrl ? "Download attachment" : "Attachment unavailable"}
                      >
                        <File className="w-4 h-4 shrink-0" />
                        <span className="truncate max-w-[220px]">{msg.fileName || msg.message}</span>
                        {msg.attachmentUrl && <Download className="w-3.5 h-3.5 shrink-0 opacity-80" />}
                      </button>
                    ) : (
                      msg.message
                    )}
                  </div>
                  <span className="text-[10px] text-stone-400 mt-1 mx-1 flex items-center gap-1.5">
                    {msg.time}
                    {msg.status === "sending" && (
                      <span className="font-mono text-[9px] text-indigo-400 animate-pulse">Sending…</span>
                    )}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} className="h-4"></div>
      </div>

      <div className="p-4 bg-white/80 dark:bg-stone-900/80 backdrop-blur-md border-t border-stone-200 dark:border-stone-800 z-20 shrink-0">
        <div
          className="flex items-center gap-2 bg-stone-100 dark:bg-stone-950/50 rounded-full border border-stone-200 dark:border-stone-800 px-2 py-1 shadow-inner"
          style={{ borderColor: activeTheme.ring }}
        >
          <button
            type="button"
            onClick={onAttachFile}
            disabled={isUploadingAttachment}
            className="p-2 text-stone-400 hover:text-indigo-600 hover:bg-stone-200 dark:hover:bg-stone-800 rounded-full transition shrink-0 disabled:opacity-50"
            title="Attach & share file"
          >
            {isUploadingAttachment ? (
              <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
            ) : (
              <Paperclip className="w-5 h-5" />
            )}
          </button>
          <input
            type="text"
            value={newMessage}
            onChange={(e) => onChangeMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onSendMessage()}
            placeholder={`Message #${activeChannel}...`}
            className="flex-1 bg-transparent border-none focus:outline-none focus:ring-0 text-sm py-3 px-2 text-stone-800 dark:text-stone-200 placeholder-stone-400"
          />
          <button
            type="button"
            onClick={onSendMessage}
            disabled={!newMessage.trim()}
            className="p-2.5 text-white rounded-full transition disabled:opacity-50 shrink-0 shadow-md flex items-center justify-center h-10 w-10"
            style={{ background: activeTheme.primary, boxShadow: `0 4px 14px ${activeTheme.ring}` }}
          >
            <Send className="w-4 h-4 ml-0.5" />
          </button>
        </div>
      </div>
    </>
  );
}
