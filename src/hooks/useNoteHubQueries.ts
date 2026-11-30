import { useQuery } from "@tanstack/react-query";
import { notesAPI, leaderboardAPI } from "../services/api";
import { API_BASE_URL, getAuthHeaders } from "../config/env";
import { queryClient, queryKeys } from "../lib/queryClient";

export function useNotesQuery() {
  return useQuery({
    queryKey: queryKeys.notes.all,
    queryFn: () => notesAPI.getAllNotes(),
    staleTime: 30_000,
  });
}

export function useLeaderboardQuery() {
  return useQuery({
    queryKey: queryKeys.leaderboard.all,
    queryFn: () => leaderboardAPI.getLeaderboard(),
    staleTime: 15_000,
    refetchInterval: 15_000,
  });
}

export function useGroupsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.groups.all,
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/collaboration/groups`, {
        headers: getAuthHeaders(false),
      });
      if (!res.ok) throw new Error("Failed to fetch study groups");
      return res.json();
    },
    enabled,
    staleTime: 30_000,
  });
}

export function prefetchNoteDetail(note: any) {
  if (!note?.id) return;
  queryClient.prefetchQuery({
    queryKey: queryKeys.notes.detail(note.id),
    staleTime: 60_000,
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/notes/${note.id}`, {
        headers: getAuthHeaders(false),
      });
      if (!res.ok) return note;
      return res.json();
    },
  });
}
