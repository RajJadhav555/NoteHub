import React from "react";
// @ts-ignore
const { useEffect, useMemo, useRef, useState } = React;
import { Command } from "cmdk";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  Home,
  BookOpen,
  Users,
  Award,
  Briefcase,
  Brain,
  ClipboardCheck,
  ShieldAlert,
  User,
  Upload,
  Sun,
  Moon,
  LogOut,
  LogIn,
  Link as LinkIcon,
  FileText,
  Hash,
  Sparkles,
  CornerDownLeft,
  Activity,
} from "lucide-react/dist/esm/lucide-react";
import { API_BASE_URL, getAuthHeaders } from "../config/env";
import { useToast } from "./ToastProvider";

export interface CommandPaletteProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  isLoggedIn: boolean;
  userProfile: any;
  notes: any[];
  theme: string;
  onToggleTheme: () => void;
  onNavigate: (item: { id: string; public?: boolean; prompt?: string }) => void;
  onNoteClick: (note: any) => void;
  onUploadNote: () => void;
  onLogout: () => void;
}

export function CommandPalette({
  isOpen,
  onOpenChange,
  isLoggedIn,
  userProfile,
  notes,
  theme,
  onToggleTheme,
  onNavigate,
  onNoteClick,
  onUploadNote,
  onLogout,
}: CommandPaletteProps) {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [selectedValue, setSelectedValue] = useState("");
  const [groups, setGroups] = useState<any[]>([]);
  const groupsFetchedRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Global keyboard shortcut: Cmd+K / Ctrl+K (and `/` when not typing in an input)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!isOpen);
        return;
      }

      if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        onOpenChange(false);
        return;
      }

      if (e.key === "/" && !isOpen && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        const isEditable =
          tag === "input" ||
          tag === "textarea" ||
          tag === "select" ||
          Boolean(target?.isContentEditable);
        if (!isEditable) {
          e.preventDefault();
          onOpenChange(true);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onOpenChange]);

  // Reset search & focus input when opened; lazily fetch study groups when logged in
  useEffect(() => {
    if (!isOpen) {
      setSearch("");
      setSelectedValue("");
      return;
    }
    setSelectedValue("");

    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 30);

    if (isLoggedIn && userProfile?.id && !groupsFetchedRef.current) {
      groupsFetchedRef.current = true;
      fetch(`${API_BASE_URL}/collaboration/groups`, {
        headers: getAuthHeaders(false),
      })
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => {
          if (Array.isArray(data)) {
            setGroups(data);
          }
        })
        .catch(() => {
          groupsFetchedRef.current = false;
        });
    } else if (!isLoggedIn) {
      groupsFetchedRef.current = false;
      setGroups([]);
    }

    return () => clearTimeout(timer);
  }, [isOpen, isLoggedIn, userProfile?.id]);

  const closeAndRun = (fn: () => void) => {
    onOpenChange(false);
    fn();
  };

  const navItems = useMemo(() => {
    const items = [
      { id: "landing", label: "Home Dashboard", keywords: "home dashboard landing", icon: Home, public: true },
      { id: "notes", label: "Notes Explorer", keywords: "notes pdf materials verified", icon: BookOpen, public: true },
      { id: "status", label: "System Status & Telemetry", keywords: "status health uptime latency database", icon: Activity, public: true },
      {
        id: "collab",
        label: "Collaborate Hub",
        keywords: "chat groups study rooms pomodoro",
        icon: Users,
        public: false,
        prompt: "Collaborate with peers in real-time! Please login to join study rooms.",
      },
      {
        id: "gamify",
        label: "Leaderboard & War",
        keywords: "gamify points rank badges department flare",
        icon: Award,
        public: false,
        prompt: "Compete with top students! Login to see your rank and earn badges.",
      },
      {
        id: "career",
        label: "Career AI",
        keywords: "ai roadmap guidance interview resume",
        icon: Briefcase,
        public: false,
        prompt: "Get personalized career guidance! Login to unlock AI-powered insights.",
      },
      {
        id: "pyq",
        label: "PYQ AI Analyzer",
        keywords: "ai past year question exam papers",
        icon: Brain,
        public: false,
        prompt: "Analyze Previous Year Questions with AI! Login to access smart insights.",
      },
      {
        id: "assessments",
        label: "Quiz AI & Flashcards",
        keywords: "ai quiz test exam flashcards",
        icon: ClipboardCheck,
        public: false,
        prompt: "Generate practice quizzes and flashcards! Login to access Assessment AI.",
      },
    ];

    if (isLoggedIn) {
      items.push({
        id: "profile",
        label: "Your Profile",
        keywords: "profile settings verify id",
        icon: User,
        public: false,
      });
    }

    if (isLoggedIn && userProfile?.role === "admin") {
      items.push({
        id: "admin",
        label: "Admin Moderation",
        keywords: "admin approve reject notes moderation",
        icon: ShieldAlert,
        public: false,
      });
    }

    return items;
  }, [isLoggedIn, userProfile?.role]);

  const indexedNotes = useMemo(() => {
    if (!Array.isArray(notes)) return [];
    const q = search.trim().toLowerCase();
    const list = q
      ? notes.filter(
          (n) =>
            (n.title || "").toLowerCase().includes(q) ||
            (n.subject || "").toLowerCase().includes(q) ||
            (n.uploader_name || "").toLowerCase().includes(q)
        )
      : notes;
    return list.slice(0, 8);
  }, [notes, search]);

  const handleCopyProfileLink = () => {
    const url = `${window.location.origin}${isLoggedIn ? "/profile" : "/"}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(() => toast.success("Profile link copied to clipboard!"))
        .catch(() => toast.info(`Link: ${url}`));
    } else {
      toast.info(`Link: ${url}`);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="cmdk-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          className="fixed inset-0 z-[120] flex items-start justify-center pt-[12vh] px-4 bg-stone-950/50 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onOpenChange(false);
          }}
        >
          <motion.div
            key="cmdk-dialog"
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -6 }}
            transition={{ type: "spring", stiffness: 420, damping: 32, mass: 0.8 }}
            className="w-full max-w-xl overflow-hidden rounded-2xl bg-white/95 dark:bg-stone-900/95 backdrop-blur-xl saturate-150 border border-stone-200/80 dark:border-stone-800 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.35)]"
          >
            <Command
              className="flex flex-col w-full"
              shouldFilter={true}
              value={selectedValue}
              onValueChange={setSelectedValue}
            >
              <div className="flex items-center gap-3 px-4 py-3.5 border-b border-stone-200/70 dark:border-stone-800/80">
                <Search className="w-4 h-4 text-indigo-500 shrink-0" />
                <Command.Input
                  ref={inputRef}
                  value={search}
                  onValueChange={(v) => {
                    setSearch(v);
                    setSelectedValue("");
                  }}
                  placeholder="Search notes, AI tools, study groups, or actions..."
                  className="w-full bg-transparent text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none"
                />
                <kbd className="kbd-badge shrink-0">ESC</kbd>
              </div>

              <Command.List className="max-h-[380px] overflow-y-auto p-2 space-y-1 scroll-py-2">
                <Command.Empty className="py-10 text-center text-sm text-stone-500 dark:text-stone-400">
                  No matching notes, pages, or commands found.
                </Command.Empty>

                <Command.Group
                  heading="Navigate & AI Suite"
                  className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-stone-400"
                >
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Command.Item
                        key={item.id}
                        value={`${item.label} ${item.keywords}`}
                        onSelect={() => closeAndRun(() => onNavigate(item))}
                        className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm text-stone-700 dark:text-stone-200 cursor-pointer transition-colors data-[selected=true]:bg-indigo-50 data-[selected=true]:text-indigo-700 dark:data-[selected=true]:bg-indigo-500/15 dark:data-[selected=true]:text-indigo-300"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-7 h-7 rounded-lg bg-stone-100 dark:bg-stone-800 flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4 text-indigo-500" />
                          </div>
                          <span className="font-medium truncate">{item.label}</span>
                        </div>
                        {!item.public && !isLoggedIn ? (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-stone-100 dark:bg-stone-800 text-stone-400">
                            Login req
                          </span>
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 opacity-0 group-data-[selected=true]:opacity-100 text-indigo-400" />
                        )}
                      </Command.Item>
                    );
                  })}
                </Command.Group>

                {indexedNotes.length > 0 && (
                  <>
                    <Command.Separator className="h-px my-1 bg-stone-200/70 dark:bg-stone-800/80" />
                    <Command.Group
                      heading="Notes"
                      className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-stone-400"
                    >
                      {indexedNotes.map((note) => (
                        <Command.Item
                          key={`note-${note.id}`}
                          value={`note ${note.title || ""} ${note.subject || ""} ${note.uploader_name || ""}`}
                          onSelect={() => closeAndRun(() => onNoteClick(note))}
                          className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-sm text-stone-700 dark:text-stone-200 cursor-pointer transition-colors data-[selected=true]:bg-indigo-50 data-[selected=true]:text-indigo-700 dark:data-[selected=true]:bg-indigo-500/15 dark:data-[selected=true]:text-indigo-300"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4 text-indigo-500" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-medium truncate">{note.title}</div>
                              <div className="text-xs text-stone-400 truncate">
                                {note.subject || "General"}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`font-mono text-[10px] px-2 py-0.5 rounded-full shrink-0 ${
                              note.verified
                                ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400"
                                : "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400"
                            }`}
                          >
                            {note.verified ? "Verified" : "Pending"}
                          </span>
                        </Command.Item>
                      ))}
                    </Command.Group>
                  </>
                )}

                {isLoggedIn && groups.length > 0 && (
                  <>
                    <Command.Separator className="h-px my-1 bg-stone-200/70 dark:bg-stone-800/80" />
                    <Command.Group
                      heading="Study Groups"
                      className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-stone-400"
                    >
                      {groups.slice(0, 6).map((group) => (
                        <Command.Item
                          key={`group-${group.id}`}
                          value={`group ${group.name || ""} ${group.subject || ""}`}
                          onSelect={() =>
                            closeAndRun(() =>
                              onNavigate({ id: "collab", public: false })
                            )
                          }
                          className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-sm text-stone-700 dark:text-stone-200 cursor-pointer transition-colors data-[selected=true]:bg-indigo-50 data-[selected=true]:text-indigo-700 dark:data-[selected=true]:bg-indigo-500/15 dark:data-[selected=true]:text-indigo-300"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-stone-100 dark:bg-stone-800 flex items-center justify-center shrink-0">
                              <Hash className="w-4 h-4 text-emerald-500" />
                            </div>
                            <span className="font-medium truncate">{group.name}</span>
                          </div>
                          <span className="font-mono text-[10px] text-stone-400 shrink-0">
                            {group.subject || "Room"}
                          </span>
                        </Command.Item>
                      ))}
                    </Command.Group>
                  </>
                )}

                <Command.Separator className="h-px my-1 bg-stone-200/70 dark:bg-stone-800/80" />
                <Command.Group
                  heading="Quick Actions"
                  className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-stone-400"
                >
                  {isLoggedIn && (
                    <Command.Item
                      value="upload note pdf create"
                      onSelect={() => closeAndRun(onUploadNote)}
                      className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-sm text-stone-700 dark:text-stone-200 cursor-pointer transition-colors data-[selected=true]:bg-indigo-50 data-[selected=true]:text-indigo-700 dark:data-[selected=true]:bg-indigo-500/15 dark:data-[selected=true]:text-indigo-300"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center">
                          <Upload className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <span className="font-medium">Upload Note</span>
                      </div>
                      <span className="kbd-badge">Action</span>
                    </Command.Item>
                  )}

                  <Command.Item
                    value={`switch to ${theme === "light" ? "dark" : "light"} theme toggle dark light mode ${theme}`}
                    onSelect={() => closeAndRun(onToggleTheme)}
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-sm text-stone-700 dark:text-stone-200 cursor-pointer transition-colors data-[selected=true]:bg-indigo-50 data-[selected=true]:text-indigo-700 dark:data-[selected=true]:bg-indigo-500/15 dark:data-[selected=true]:text-indigo-300"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-lg bg-stone-100 dark:bg-stone-800 flex items-center justify-center">
                        {theme === "light" ? (
                          <Moon className="w-4 h-4 text-indigo-500" />
                        ) : (
                          <Sun className="w-4 h-4 text-amber-500" />
                        )}
                      </div>
                      <span className="font-medium">
                        Switch to {theme === "light" ? "Dark" : "Light"} Theme
                      </span>
                    </div>
                    <span className="kbd-badge font-mono">{theme}</span>
                  </Command.Item>

                  <Command.Item
                    value="copy profile link share url"
                    onSelect={() => closeAndRun(handleCopyProfileLink)}
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-sm text-stone-700 dark:text-stone-200 cursor-pointer transition-colors data-[selected=true]:bg-indigo-50 data-[selected=true]:text-indigo-700 dark:data-[selected=true]:bg-indigo-500/15 dark:data-[selected=true]:text-indigo-300"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-lg bg-stone-100 dark:bg-stone-800 flex items-center justify-center">
                        <LinkIcon className="w-4 h-4 text-stone-500" />
                      </div>
                      <span className="font-medium">Copy Profile Link</span>
                    </div>
                  </Command.Item>

                  {isLoggedIn ? (
                    <Command.Item
                      value="sign out logout"
                      onSelect={() => closeAndRun(onLogout)}
                      className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-sm text-red-600 dark:text-red-400 cursor-pointer transition-colors data-[selected=true]:bg-red-50 dark:data-[selected=true]:bg-red-950/40"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-red-50 dark:bg-red-950/60 flex items-center justify-center">
                          <LogOut className="w-4 h-4 text-red-500" />
                        </div>
                        <span className="font-medium">Sign Out</span>
                      </div>
                    </Command.Item>
                  ) : (
                    <Command.Item
                      value="login sign in sign up account"
                      onSelect={() =>
                        closeAndRun(() => onNavigate({ id: "login", public: true }))
                      }
                      className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-sm text-indigo-600 dark:text-indigo-400 cursor-pointer transition-colors data-[selected=true]:bg-indigo-50 dark:data-[selected=true]:bg-indigo-500/15"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center">
                          <LogIn className="w-4 h-4 text-indigo-500" />
                        </div>
                        <span className="font-medium">Login / Sign Up</span>
                      </div>
                    </Command.Item>
                  )}
                </Command.Group>
              </Command.List>

              <div className="flex items-center justify-between px-4 py-2.5 border-t border-stone-200/70 dark:border-stone-800/80 bg-stone-50/70 dark:bg-stone-950/50 text-[11px] text-stone-400">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <kbd className="kbd-badge">↑↓</kbd> Navigate
                  </span>
                  <span className="flex items-center gap-1">
                    <kbd className="kbd-badge">
                      <CornerDownLeft className="w-2.5 h-2.5" />
                    </kbd>{" "}
                    Select
                  </span>
                </div>
                <span className="font-mono text-[10px]">NoteHub Command</span>
              </div>
            </Command>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
