export interface StudyGroup {
  id: number;
  name: string;
  description: string;
  subject: string;
  creator_name: string;
  creator_id?: number;
  member_count: number;
  is_member?: boolean;
  theme_color?: string;
  avatar_emoji?: string;
  is_private?: boolean;
  allow_member_invites?: boolean;
}

export interface Partner {
  id: number;
  name: string;
  department: string;
  points: number;
}

export interface Message {
  id?: number;
  user: string;
  message: string;
  time: string;
  avatar: string;
  type?: 'text' | 'file';
  fileName?: string;
  attachmentUrl?: string;
  status?: 'sending' | 'sent' | 'failed';
  replyTo?: {
    id?: number;
    user: string;
    message: string;
  };
  reactions?: Record<string, number>;
}

export interface GroupGoal {
  id: number;
  title: string;
  description?: string;
  assigned_to?: number;
  assigned_name?: string;
  assigned_to_name?: string;
  is_completed: boolean;
  created_by: number;
  creator_name?: string;
  created_at: string;
  completed_at?: string;
}

export interface GroupMeet {
  id: number;
  title: string;
  description?: string;
  scheduled_at: string;
  duration_minutes: number;
  meet_type: string;
  created_by: number;
  creator_name?: string;
}

export interface LibraryNote {
  id: number;
  note_id: number;
  title: string;
  subject?: string;
  pinned_by_name?: string;
  pinned_at: string;
  file_url?: string;
  file_name?: string;
}

export interface PomodoroState {
  isRunning: boolean;
  timeLeft: number;
  duration: number;
  phase: 'study' | 'break';
}

export interface ThemePalette {
  primary: string;
  light: string;
  dark: string;
  ring: string;
  text: string;
  bg: string;
}

export const THEME_COLORS: Record<string, ThemePalette> = {
  indigo:  { primary: '#6366f1', light: '#eef2ff', dark: 'rgba(99,102,241,0.15)', ring: 'rgba(99,102,241,0.3)',  text: '#4f46e5', bg: '#4338ca' },
  emerald: { primary: '#10b981', light: '#ecfdf5', dark: 'rgba(16,185,129,0.15)', ring: 'rgba(16,185,129,0.3)', text: '#059669', bg: '#047857' },
  rose:    { primary: '#f43f5e', light: '#fff1f2', dark: 'rgba(244,63,94,0.15)',  ring: 'rgba(244,63,94,0.3)',  text: '#e11d48', bg: '#be123c' },
  amber:   { primary: '#f59e0b', light: '#fffbeb', dark: 'rgba(245,158,11,0.15)', ring: 'rgba(245,158,11,0.3)', text: '#d97706', bg: '#b45309' },
  violet:  { primary: '#8b5cf6', light: '#f5f3ff', dark: 'rgba(139,92,246,0.15)', ring: 'rgba(139,92,246,0.3)', text: '#7c3aed', bg: '#6d28d9' },
  cyan:    { primary: '#06b6d4', light: '#ecfeff', dark: 'rgba(6,182,212,0.15)',  ring: 'rgba(6,182,212,0.3)',  text: '#0891b2', bg: '#0e7490' },
};

export const EMOJI_OPTIONS = ['📚', '🎯', '🧪', '💡', '🔬', '📐', '🎨', '🖥️', '🧠', '⚡', '🌟', '🏆'];

export type SocketConnectionStatus = 'connecting' | 'connected' | 'disconnected';
