import React, { useState, useRef, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { MarkdownRenderer } from "../components/MarkdownRenderer";
import { streamSSE } from "../lib/sseClient";

import {
  Shield,
  ShieldAlert,
  ShieldOff,
  Download,
  Star,
  Search,
  Sparkles,
  X,
  Upload,
  Filter,
  BookOpen,
  FileText,
  Trash2,
  Pin,
  Square,
} from "lucide-react/dist/esm/lucide-react";
import { UploadModal } from "../components/UploadModal";
import { NotePreviewModal } from "../components/NotePreviewModal";
import { API_BASE_URL, notesAPI } from "../services/api";
import { getAuthHeaders, getAuthToken } from "../config/env";
import { useToast } from "../components/ToastProvider";
import { prefetchNoteDetail } from "../hooks/useNoteHubQueries";

export function NotesAIChatModal({ onClose }) {
    const { confirm } = useToast();
    const [messages, setMessages] = useState<Array<{ text: string; isUser: boolean; isStreaming?: boolean }>>([
    {
      text: "Hello! I've read all the verified notes. Ask me anything about them!",
      isUser: false,
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [messages]);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const token = getAuthToken();
        if (!token) return;
        
        const response = await fetch(`${API_BASE_URL}/chat-history/notes`, {
          headers: getAuthHeaders(false)
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data.history && data.history.length > 0) {
            const historyMessages = data.history.map(msg => ({
              text: msg.content,
              isUser: msg.role !== 'ai'
            }));
            
            setMessages(prev => {
              const defaultGreeting = {
                text: "Hello! I've read all the verified notes. Ask me anything about them!",
                isUser: false,
              };
              return [defaultGreeting, ...historyMessages];
            });
          }
        }
      } catch (err) {
        console.error("Failed to load chat history:", err);
      }
    };
    
    fetchHistory();
  }, []);

  const clearChat = async () => {
    const ok = await confirm({
      title: "Clear Chat History",
      message: "Are you sure you want to clear your Notes AI chat history?",
      confirmText: "Clear",
      danger: true,
    });
    if (ok) {
      try {
        const token = getAuthToken();
        if (token) {
          await fetch(`${API_BASE_URL}/chat-history/notes`, {
            method: 'DELETE',
            headers: getAuthHeaders(false)
          });
        }
        setMessages([
          {
            text: "Hello! I've read all the verified notes. Ask me anything about them!",
            isUser: false,
          }
        ]);
      } catch (err) {
        console.error("Failed to clear chat history:", err);
      }
    }
  };

  const stopGenerating = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsLoading(false);
    setMessages((prev) =>
      prev.map((m, i) => (i === prev.length - 1 ? { ...m, isStreaming: false } : m))
    );
  };

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setMessages((prev) => [
      ...prev,
      { text: userMsg, isUser: true },
      { text: "", isUser: false, isStreaming: true },
    ]);
    setInput("");
    setIsLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await streamSSE({
        url: `${API_BASE_URL}/notes-ai/chat/stream`,
        body: { message: userMsg },
        signal: controller.signal,
        onChunk: (chunk) => {
          setMessages((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            if (last && !last.isUser) {
              next[next.length - 1] = { ...last, text: last.text + chunk };
            }
            return next;
          });
        },
        onDone: (payload) => {
          setMessages((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            if (last && !last.isUser) {
              next[next.length - 1] = {
                ...last,
                text: payload?.reply || last.text || "Sorry, I couldn't process that.",
                isStreaming: false,
              };
            }
            return next;
          });
        },
      });
    } catch (error: any) {
      if (error?.name === "AbortError") return;
      console.error("AI Error:", error);
      setMessages((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        if (last && !last.isUser && !last.text) {
          next[next.length - 1] = {
            text: error.message || "Connection error. Please try again.",
            isUser: false,
            isStreaming: false,
          };
        } else if (last && !last.isUser) {
          next[next.length - 1] = { ...last, isStreaming: false };
        }
        return next;
      });
    } finally {
      abortControllerRef.current = null;
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-stone-900 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col h-[600px] border border-stone-200 dark:border-stone-800 animate-fade-in-up">
        {/* Header */}
        <div className="p-4 border-b border-stone-200 dark:border-stone-800 flex justify-between items-center bg-white/80 dark:bg-stone-900/80 backdrop-blur-md sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl flex items-center justify-center">
              <span className="text-xl">🤖</span>
            </div>
            <div>
              <h3 className="font-bold text-lg font-heading text-stone-900 dark:text-white">Notes AI Assistant</h3>
              <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">
                AI Academic Study Partner
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={clearChat}
              className="text-xs text-stone-500 hover:text-red-500 transition-colors mr-2"
            >
              Clear Chat
            </button>
            <button
              onClick={onClose}
              className="p-2 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-stone-50 dark:bg-stone-950/50">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.isUser ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl p-4 shadow-sm ${
                  msg.isUser
                    ? "bg-indigo-600 text-white rounded-tr-none"
                    : "bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-200 border border-stone-200 dark:border-stone-700 rounded-tl-none"
                }`}
              >
                <div className="text-sm leading-relaxed max-w-none">
                  {msg.isUser ? (
                    <p>{msg.text}</p>
                  ) : (
                    <MarkdownRenderer
                      content={msg.text || (msg.isStreaming ? "Thinking..." : "")}
                      isStreaming={Boolean(msg.isStreaming)}
                    />
                  )}
                </div>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-white dark:bg-stone-900 border-t border-stone-200 dark:border-stone-800 shrink-0 flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your notes..."
            className="flex-1 px-4 py-3 bg-stone-50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition text-stone-900 dark:text-white"
            onKeyPress={(e) => e.key === "Enter" && sendMessage()}
          />
          {isLoading ? (
            <button
              type="button"
              onClick={stopGenerating}
              className="px-3.5 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition shadow-lg shadow-rose-500/20 flex items-center gap-1.5 text-xs font-semibold"
              title="Stop Generating"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop
            </button>
          ) : (
            <button
              onClick={sendMessage}
              disabled={!input.trim()}
              className="p-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-500/20 active:scale-95 transform"
            >
              <Upload className="w-5 h-5 rotate-90" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function VerifiedNotesPage({ notes, onVerify, onDownload, userProfile, onAddNote, onDeleteNote, onRateUpdate, initialNote, onClearInitialNote, refreshUserProfile }) {
  const { toast, confirm } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterVerified, setFilterVerified] = useState("all");
  const [showAIModal, setShowAIModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [previewNote, setPreviewNote] = useState(null);

  // Open Upload Modal if navigated with ?upload=1 (e.g. from Cmd+K Command Palette)
  useEffect(() => {
    if (searchParams.get("upload") === "1" && userProfile?.email) {
      setShowUploadModal(true);
      const next = new URLSearchParams(searchParams);
      next.delete("upload");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, userProfile?.email]);

  // Handle auto-open of note from Dashboard redirect
  useEffect(() => {
    if (initialNote) {
        setPreviewNote(initialNote);
        if (onClearInitialNote) onClearInitialNote();
    }
  }, [initialNote, onClearInitialNote]);
  
  // Category Filters
  const [selectedCourse, setSelectedCourse] = useState("All");
  const [selectedYear, setSelectedYear] = useState("All");
  const [selectedSemester, setSelectedSemester] = useState("All");

  const [pinningNote, setPinningNote] = useState<any>(null);
  const [studyGroups, setStudyGroups] = useState<any[]>([]);
  const [isPinning, setIsPinning] = useState(false);

  useEffect(() => {
    if (userProfile?.id) {
        fetch(`${API_BASE_URL}/collaboration/groups`, {
            headers: getAuthHeaders(false)
        })
            .then(async res => {
                if (!res.ok) throw new Error('Failed to load study groups');
                return res.json();
            })
            .then(data => {
                const groups = Array.isArray(data) ? data : [];
                setStudyGroups(groups.filter((g: any) => g.is_member));
            })
            .catch(e => console.error("Failed to load study groups for pinning", e));
    } else {
        setStudyGroups([]);
    }
  }, [userProfile?.id]);

  const handlePinNote = async (groupId: number, groupName: string) => {
    if (!pinningNote || isPinning) return;
    setIsPinning(true);
    try {
        const res = await fetch(`${API_BASE_URL}/collaboration/groups/${groupId}/library`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ noteId: pinningNote.id })
        });
        if (res.ok) {
            toast.success(`Note successfully pinned to ${groupName}!`);
            setPinningNote(null);
        } else {
            const err = await res.json().catch(() => ({}));
            toast.error(err.error || 'Failed to pin note. Please try again.');
        }
    } catch (e) {
        toast.error('Failed to pin note. Please try again.');
    } finally {
        setIsPinning(false);
    }
  };

  const handleUploadClick = () => {
    setShowUploadModal(true);
  };

  const handleUploadComplete = (newNoteOrNotes) => {
    onAddNote(newNoteOrNotes);
    if (refreshUserProfile) refreshUserProfile();
  };

  
  const handleDelete = async (note) => {
      const ok = await confirm({
        title: "Delete Note",
        message: "Are you sure you want to delete this note?",
        confirmText: "Delete",
        danger: true,
      });
      if (!ok) return;
      
      try {
          await notesAPI.deleteNote(note.id);
          onDeleteNote(note.id);
          toast.success("Note deleted");
      } catch (e: any) {
          console.error(e);
          toast.error(e?.message || "Error deleting note");
      }
  };

  const handleDownloadClick = async (note) => {
      try {
          if (note?.id) {
              await notesAPI.downloadNote(note.id).catch(() => {});
          }
          if (onDownload) onDownload(note);

          if (note.file_name) {
              const fileRes = await fetch(
                  `${API_BASE_URL}/notes/file/${encodeURIComponent(note.file_name)}?download=true`,
                  { headers: getAuthHeaders(false) }
              );
              if (!fileRes.ok) {
                  throw new Error("Download failed");
              }
              const blob = await fileRes.blob();
              const objectUrl = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = objectUrl;
              link.setAttribute('download', note.file_name || note.title || 'Notehub_Document');
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              URL.revokeObjectURL(objectUrl);
          } else if (note.file_url) {
              const downloadUrl = `${note.file_url}${note.file_url.includes('?') ? '&' : '?'}download=true`;
              const link = document.createElement('a');
              link.href = downloadUrl;
              link.setAttribute('download', note.title || 'Notehub_Document');
              link.target = "_blank";
              link.rel = "noopener noreferrer";
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
          }
      } catch (e: any) {
          console.error("Download error:", e);
          toast.error(e?.message || "Failed to download note");
      }
  };
  
  const isVisitor = !userProfile || !userProfile.email;

  // Enforce visitor restrictions: Default to all for everyone to ensure universal visibility
  const currentVerificationFilter = filterVerified;

  const filteredNotes = notes.filter((note) => {
    const titleMatch = (note.title || "").toLowerCase().includes(searchTerm.toLowerCase());
    const subjectMatch = (note.subject || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSearch = titleMatch || subjectMatch;
    
    // Allow all users to see all notes (verified, pending, and rejected)
    const matchesVerification =
      currentVerificationFilter === "all" ||
      (currentVerificationFilter === "verified" && note.verified) ||
      (currentVerificationFilter === "unverified" && !note.verified && note.verification_status !== 'rejected') ||
      (currentVerificationFilter === "rejected" && note.verification_status === 'rejected');

    // Sidebar Filters (simplified matching)
    const matchesCourse = selectedCourse === "All" || note.course === selectedCourse; 
    const matchesYear = selectedYear === "All" || note.year === selectedYear;
    const matchesSemester = selectedSemester === "All" || note.semester === selectedSemester;


    return matchesSearch && matchesVerification && matchesCourse && matchesYear && matchesSemester;
  });

  // Helper to get color for subject (Fallback if no thumbnail)
  const getSubjectColor = (subject) => {
      const colors = [
          "from-indigo-500 to-purple-600",
          "from-emerald-500 to-teal-600",
          "from-rose-500 to-pink-600",
          "from-amber-500 to-orange-600",
          "from-blue-500 to-cyan-600"
      ];
      let hash = 0;
      for (let i = 0; i < (subject || "").length; i++) hash = subject.charCodeAt(i) + ((hash << 5) - hash);
      return colors[Math.abs(hash) % colors.length];
  };

  const courses = ["Computer Engineering", "AIML Engineering", "AIDS", "E&TC Engineering", "Civil Engineering"];
  const years = ["First Year", "Second Year", "Third Year", "Final Year"];

  return (
    <div className="pt-20 min-h-screen bg-stone-50 dark:bg-stone-950">
      <div className="bg-white/80 dark:bg-stone-900/80 backdrop-blur-md border-b border-stone-200 dark:border-stone-800 sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div>
                <h1 className="text-xl font-bold font-heading text-stone-900 dark:text-white">Verified Content</h1>
                <p className="text-sm text-stone-500 dark:text-stone-400">
                  Access premium academic resources
                </p>
              </div>
            </div>
            <div className="flex gap-4 items-center">
              {!isVisitor && (
                <>
                  <button
                    onClick={handleUploadClick}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition font-medium flex items-center space-x-2 shadow-sm"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Upload Note</span>
                  </button>

                </>
              )}
              
              <button
                onClick={() => isVisitor ? toast.info("Please log in to use the Notes AI Assistant.") : setShowAIModal(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition font-medium flex items-center space-x-2 shadow-sm"
              >
                <Sparkles className="w-4 h-4" />
                <span>Ask AI</span>
              </button>
              

            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col lg:flex-row gap-8">
        
        {/* Sidebar Filters */}
        <div className="lg:w-64 space-y-6">
          <div className="bg-white dark:bg-stone-900 p-4 rounded-xl shadow-sm border border-stone-200 dark:border-stone-800">
            <div className="flex items-center space-x-2 mb-4 text-stone-900 dark:text-white font-bold">
              <Filter className="w-4 h-4 text-indigo-600" />
              <span>Filters</span>
            </div>
             <div className="space-y-4">
               <div>
                  <label className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-2 block">Course</label>
                  <select 
                    value={selectedCourse} 
                    onChange={(e) => setSelectedCourse(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option>All</option>
                    {courses.map(c => <option key={c}>{c}</option>)}
                  </select>
               </div>
               
               <div>
                  <label className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-2 block">Year</label>
                  <select 
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option>All</option>
                    {years.map(y => <option key={y}>{y}</option>)}
                  </select>
               </div>

                <div>
                  <label className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-2 block">Semester</label>
                   <select 
                    value={selectedSemester}
                    onChange={(e) => setSelectedSemester(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option>All</option>
                    {[1,2,3,4,5,6,7,8].map(s => <option key={s}>Semester {s}</option>)}
                  </select>
               </div>
             </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          <div className="bg-white dark:bg-stone-900 p-4 rounded-xl shadow-sm border border-stone-200 dark:border-stone-800 mb-6 flex flex-col sm:flex-row gap-4 justify-between items-center">
             <div className="relative w-full sm:w-96">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                <input
                  type="text"
                  placeholder="Search notes..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition"
                />
             </div>
             
             {!isVisitor && (
               <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-stone-100/90 dark:bg-stone-950 border border-stone-200/70 dark:border-stone-800/80">
                 {[
                   { id: "all", label: "All Notes" },
                   { id: "verified", label: "Verified" },
                   { id: "unverified", label: "Pending" },
                   { id: "rejected", label: "Rejected" },
                 ].map((tab) => {
                   const active = filterVerified === tab.id;
                   return (
                     <button
                       key={tab.id}
                       type="button"
                       onClick={() => setFilterVerified(tab.id)}
                       className={`relative px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors z-10 ${
                         active
                           ? "text-indigo-700 dark:text-indigo-300"
                           : "text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200"
                       }`}
                     >
                       {active && (
                         <motion.span
                           layoutId="notes-filter-pill"
                           transition={{ type: "spring", stiffness: 450, damping: 32 }}
                           className="absolute inset-0 rounded-lg bg-white dark:bg-stone-800 shadow-sm border border-stone-200/70 dark:border-stone-700/80 -z-10"
                         />
                       )}
                       {tab.label}
                     </button>
                   );
                 })}
               </div>
             )}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${filterVerified}-${selectedCourse}-${selectedYear}-${selectedSemester}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {filteredNotes.map((note, idx) => (
                <motion.div
                  key={note.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 360, damping: 28, delay: Math.min(idx * 0.025, 0.2) }}
                  whileHover={{ y: -4 }}
                  onMouseEnter={() => prefetchNoteDetail(note)}
                  className="bg-white dark:bg-stone-900 rounded-xl shadow-sm hairline-border hover:shadow-xl transition-shadow duration-300 group flex flex-col overflow-hidden h-full"
                >
                
                {/* Visual Thumbnail Header - Click to View */}
                <div 
                   onClick={() => setPreviewNote(note)}
                   className={`h-40 relative flex flex-col justify-between cursor-pointer overflow-hidden group-hover:opacity-95 transition-opacity bg-stone-100 dark:bg-stone-800`}
                >
                   {note.thumbnail_url ? (
                       <img 
                           src={`${note.thumbnail_url}${note.thumbnail_url?.includes('?') ? '&' : '?'}inline=true`} 
                           alt={note.title} 
                           className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                           onError={(e) => {
                               // Fallback to gradient if image fails
                               e.currentTarget.style.display = 'none';
                               e.currentTarget.parentElement.classList.add(`bg-gradient-to-br`, getSubjectColor(note.subject));
                           }}
                       />
                   ) : (
                       <div className={`w-full h-full bg-gradient-to-br ${getSubjectColor(note.subject)}`} />
                   )}
                   
                   <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
                   
                   <div className="absolute top-2 left-2 z-10 flex gap-2">
                      <div className="p-1.5 bg-white/20 backdrop-blur-md rounded-lg text-white">
                         <FileText className="w-5 h-5" />
                      </div>
                   </div>
                   
                   <div className="absolute top-2 right-2 z-10">
                      {note.verification_status === 'rejected' ? (
                         <div className="bg-red-500/90 text-white text-[10px] px-2 py-1 rounded-full font-bold shadow-sm backdrop-blur-sm">Rejected</div>
                      ) : note.verified ? (
                         <div className="bg-emerald-500/90 text-white text-[10px] px-2 py-1 rounded-full font-bold shadow-sm backdrop-blur-sm">Verified</div>
                      ) : (
                         <div className="bg-amber-500/90 text-white text-[10px] px-2 py-1 rounded-full font-bold shadow-sm backdrop-blur-sm">Pending</div>
                      )}
                   </div>
                   
                   <div className="absolute bottom-0 p-4 w-full z-10">
                      <h3 className="font-bold text-white text-lg leading-tight line-clamp-2 drop-shadow-md">{note.title}</h3>
                      <p className="text-xs text-white/80 mt-1 font-medium truncate">{note.subject}</p>
                      {note.verification_status === 'rejected' && (
                         <div className="mt-2 text-xs text-red-200 bg-red-900/50 p-2 rounded backdrop-blur-sm border border-red-500/30 line-clamp-2">
                             Reason: {(() => {
                                 try {
                                     const details = typeof note.verification_details === 'string' 
                                         ? JSON.parse(note.verification_details) 
                                         : note.verification_details;
                                     if (details?.error) return details.error;
                                     if (details?.redundancy_score === 0) return `Duplicate Content`;
                                     if (details?.quality_score < 40) return `Low Quality`;
                                     if (details?.appropriateness_score < 80) return "Inappropriate Content";
                                     return "Verification failed";
                                 } catch(e) { return "Verification failed"; }
                             })()}
                         </div>
                      )}
                   </div>
                </div>

                {/* Content */}
                <div className="p-4 flex-1 flex flex-col">
                    {/* Originality Badge */}
                    {(() => {
                      let score = null;
                      if (note.plagiarism_score != null) score = note.plagiarism_score;
                      else if (note.plagiarism_details) {
                        try {
                          const pd = typeof note.plagiarism_details === 'string' ? JSON.parse(note.plagiarism_details) : note.plagiarism_details;
                          if (pd && pd.score != null) score = pd.score;
                        } catch(e) {}
                      }
                      if (score === null) return null;
                      const plagScore = Number((100 - score).toFixed(1));
                      const isGood = plagScore <= 30, isMid = plagScore <= 60;
                      return (
                        <div className={`mb-2 flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full w-fit border ${isGood ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/30' : isMid ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-900/30' : 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border-red-200 dark:border-red-900/30'}`}>
                          {isGood ? <Shield className="w-3 h-3" /> : isMid ? <ShieldAlert className="w-3 h-3" /> : <ShieldOff className="w-3 h-3" />}
                          {plagScore}% copied
                        </div>
                      );
                    })()}
                   <div className="flex items-center gap-2 mb-4 text-xs text-stone-500 dark:text-stone-400">
                      <img 
                         src={`https://ui-avatars.com/api/?name=${note.uploader_name || "User"}&background=random`} 
                         className="w-6 h-6 rounded-full" 
                         alt="avatar" 
                      />
                      <span className="font-medium truncate max-w-[100px]">{note.uploader_name || "Anonymous"}</span>
                      <span>•</span>
                      <span>{new Date(note.upload_date || Date.now()).toLocaleDateString()}</span>
                   </div>
                   
                   <div className="mt-auto pt-4 border-t border-stone-100 dark:border-stone-800 flex justify-between items-center">
                      <div className="flex items-center gap-4 text-sm text-stone-500">
                         <span className="flex items-center gap-1 hover:text-indigo-600 transition" title="Downloads">
                            <Download className="w-4 h-4" /> {note.downloads || 0}
                         </span>
                         <span className="flex items-center gap-0.5 transition">
                            {[1, 2, 3, 4, 5].map(star => (
                                <Star 
                                    key={star} 
                className={`w-3.5 h-3.5 ${star <= Math.round(note.rating || 0) ? 'fill-amber-400 text-amber-400' : 'text-stone-300 dark:text-stone-600'}`} 
                                />
                            ))}
                         </span>
                      </div>
                      
                      <div className="flex gap-2">
                        <button 
                            onClick={(e) => { e.stopPropagation(); setPinningNote(note); }}
                            className="p-1.5 text-stone-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-lg transition"
                            title="Pin to Study Group"
                        >
                            <Pin className="w-4 h-4" />
                        </button>
                          {/* Delete Button (Owner Only) */}
                          {userProfile?.id && (String(userProfile.id) === String(note.uploader_id) || userProfile.role === 'admin') && (
                             <button 
                                onClick={(e) => { e.stopPropagation(); handleDelete(note); }}
                                className="p-1.5 text-stone-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                                title="Delete Note"
                             >
                                <Trash2 className="w-4 h-4" />
                             </button>
                          )}
                          
                          <button
                            onClick={() => handleDownloadClick(note)}
                            className="p-1.5 text-stone-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                            title="Download"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                      </div>
                   </div>
                </div>
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>
          
          {filteredNotes.length === 0 && (
              <div className="text-center py-20 text-stone-500">
                  <p className="text-lg">No notes found matching your filters.</p>
              </div>
          )}
        </div>
      </div>
      
      {showAIModal && (
        <NotesAIChatModal onClose={() => setShowAIModal(false)} />
      )}
      {showUploadModal && (
        <UploadModal 
          isOpen={showUploadModal} 
          onClose={() => setShowUploadModal(false)}
          onUploadComplete={handleUploadComplete}
          userProfile={userProfile}
        />
      )}
        
        {/* NOTE PREVIEW MODAL */}
        <NotePreviewModal 
            note={previewNote}
            isOpen={!!previewNote}
            onClose={() => setPreviewNote(null)}
            onDownload={(note) => {
                 handleDownloadClick(note);
                 setPreviewNote(null);
            }}
            userProfile={userProfile}
            onRateUpdate={(noteId, newRating) => {
                 if (onRateUpdate) onRateUpdate(noteId, newRating);
                 setPreviewNote(prev => prev ? {...prev, rating: newRating} : prev);
             }}
        />

        {/* PIN TO GROUP MODAL */}
        {pinningNote && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm animate-fade-in">
                <div className="bg-white dark:bg-stone-900 rounded-2xl w-full max-w-sm shadow-2xl border border-stone-200 dark:border-stone-800 p-6 relative">
                    <button 
                        onClick={() => setPinningNote(null)}
                        className="absolute top-4 right-4 text-stone-400 hover:text-stone-600 dark:hover:text-stone-300 transition"
                    >
                        <X className="w-5 h-5" />
                    </button>
                    
                    <div className="mb-4">
                        <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl flex items-center justify-center mb-3">
                            <Pin className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                        </div>
                        <h3 className="text-xl font-bold text-stone-900 dark:text-white mb-1 font-heading">Pin Note</h3>
                        <p className="text-sm text-stone-500 dark:text-stone-400">
                            Share <strong>{pinningNote.title}</strong> with your study groups.
                        </p>
                    </div>

                    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                        {studyGroups.length === 0 ? (
                            <p className="text-sm text-stone-500 py-4 text-center">You haven't joined any study groups yet.</p>
                        ) : (
                            studyGroups.map(group => (
                                <button
                                    key={group.id}
                                    onClick={() => handlePinNote(group.id, group.name)}
                                    disabled={isPinning}
                                    className="w-full flex items-center justify-between p-3 rounded-xl border border-stone-100 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800 transition disabled:opacity-50"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-lg" style={{ background: group.theme_color ? `${group.theme_color}20` : '#f3f4f6' }}>
                                            {group.avatar_emoji || '📚'}
                                        </div>
                                        <span className="font-bold text-sm text-stone-900 dark:text-white">{group.name}</span>
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                </div>
            </div>
        )}
    </div>
  );
}
