import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export const queryKeys = {
  notes: {
    all: ["notes", "all"] as const,
    verified: ["notes", "verified"] as const,
    detail: (id: string | number) => ["notes", "detail", String(id)] as const,
  },
  leaderboard: {
    all: ["leaderboard"] as const,
    departmentWar: ["leaderboard", "department-war"] as const,
  },
  groups: {
    all: ["collaboration", "groups"] as const,
  },
};
