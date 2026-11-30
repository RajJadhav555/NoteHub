import React from "react";
// @ts-ignore
const { useEffect, useState } = React;
import { motion } from "framer-motion";
import {
  Activity,
  Database,
  HardDrive,
  Radio,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react/dist/esm/lucide-react";
import { API_BASE_URL } from "../config/env";
import { SkeletonBlock } from "../components/Skeleton";

export function StatusPage() {
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roundTripMs, setRoundTripMs] = useState<number | null>(null);

  const fetchHealth = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    const start = performance.now();
    try {
      const res = await fetch(`${API_BASE_URL}/health`, { cache: "no-store" });
      const data = await res.json();
      setRoundTripMs(Math.round(performance.now() - start));
      setHealth(data);
      setError(null);
    } catch (err: any) {
      setError(err?.message || "Unable to reach backend telemetry endpoint.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchHealth(false);
    const timer = setInterval(() => fetchHealth(false), 15000);
    return () => clearInterval(timer);
  }, []);

  const isHealthy = health?.status === "ok";
  const services = [
    {
      name: "PostgreSQL Database",
      icon: Database,
      status: health?.services?.database?.status || "unknown",
      metric:
        health?.services?.database?.latencyMs != null
          ? `${health.services.database.latencyMs} ms query`
          : "—",
      detail: health?.database || "Checking connection",
    },
    {
      name: "Object Storage",
      icon: HardDrive,
      status: health?.services?.storage?.status || "unknown",
      metric: health?.services?.storage?.provider === "supabase" ? "Supabase Bucket" : "Local FS",
      detail: health?.services?.storage?.configured ? "Cloud configured" : "Local fallback active",
    },
    {
      name: "Socket.IO Realtime",
      icon: Radio,
      status: health?.services?.realtime?.status || "unknown",
      metric: `${health?.services?.realtime?.connectedClients ?? 0} sockets`,
      detail: `${health?.services?.realtime?.activeUsersCount ?? 0} active users • ${health?.services?.realtime?.activePomodoros ?? 0} timers`,
    },
    {
      name: "AI Stream Router",
      icon: Sparkles,
      status: health?.services?.ai?.status || "unknown",
      metric:
        [
          health?.services?.ai?.providers?.mistral && "Mistral",
          health?.services?.ai?.providers?.google && "Gemini",
          health?.services?.ai?.providers?.openai && "OpenAI",
        ]
          .filter(Boolean)
          .join(" / ") || "No keys",
      detail: "SSE streaming & multi-provider fallback",
    },
  ];

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950 pt-24 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-white dark:bg-stone-900 rounded-2xl p-6 sm:p-8 hairline-border shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                loading
                  ? "bg-stone-100 dark:bg-stone-800 text-stone-400"
                  : isHealthy
                  ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400"
                  : "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400"
              }`}
            >
              {loading ? (
                <Activity className="w-6 h-6 animate-pulse" />
              ) : isHealthy ? (
                <CheckCircle2 className="w-6 h-6" />
              ) : (
                <AlertTriangle className="w-6 h-6" />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold font-heading text-stone-900 dark:text-white">
                {loading
                  ? "Checking System Telemetry…"
                  : isHealthy
                  ? "All Systems Operational"
                  : "System Degraded"}
              </h1>
              <p className="text-xs text-stone-500 dark:text-stone-400 font-mono mt-1">
                {roundTripMs != null ? `API RTT ${roundTripMs}ms` : "Measuring RTT"} •{" "}
                {health?.uptimeSeconds != null ? `Uptime ${health.uptimeSeconds}s` : "—"} •{" "}
                {health?.memoryMb != null ? `RSS ${health.memoryMb} MB` : "—"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fetchHealth(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-200 transition self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {loading
            ? [1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-white dark:bg-stone-900 rounded-2xl p-5 hairline-border space-y-3">
                  <SkeletonBlock className="h-5 w-40" />
                  <SkeletonBlock className="h-4 w-28" />
                  <SkeletonBlock className="h-3 w-48" />
                </div>
              ))
            : services.map((svc, idx) => {
                const Icon = svc.icon;
                const up = svc.status === "up";
                return (
                  <motion.div
                    key={svc.name}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 360, damping: 28, delay: idx * 0.04 }}
                    className="bg-white dark:bg-stone-900 rounded-2xl p-5 hairline-border shadow-sm flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-sm text-stone-900 dark:text-white">{svc.name}</h3>
                          <p className="text-xs text-stone-500 dark:text-stone-400">{svc.detail}</p>
                        </div>
                      </div>
                      <span
                        className={`font-mono text-[10px] uppercase px-2 py-0.5 rounded-full font-semibold ${
                          up
                            ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400"
                            : "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400"
                        }`}
                      >
                        {svc.status}
                      </span>
                    </div>
                    <div className="pt-3 border-t border-stone-100 dark:border-stone-800/80 flex items-center justify-between text-xs font-mono text-stone-500 dark:text-stone-400">
                      <span>{svc.metric}</span>
                      <span>99.9% target</span>
                    </div>
                  </motion.div>
                );
              })}
        </div>

        {health?.requestId && (
          <div className="text-center text-[11px] font-mono text-stone-400">
            Trace ID: <span className="text-stone-600 dark:text-stone-300">{health.requestId}</span> • Updated{" "}
            {new Date(health.timestamp).toLocaleTimeString()}
          </div>
        )}
      </div>
    </div>
  );
}
