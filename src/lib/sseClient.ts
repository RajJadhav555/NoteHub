import { getAuthHeaders } from "../config/env";

export interface StreamSSEOptions {
  url: string;
  body: Record<string, any>;
  signal?: AbortSignal;
  onChunk: (chunk: string) => void;
  onDone?: (payload: any) => void;
}

export async function streamSSE({
  url,
  body,
  signal,
  onChunk,
  onDone,
}: StreamSSEOptions): Promise<string> {
  const res = await fetch(url, {
    method: "POST",
    headers: getAuthHeaders(),
    signal,
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || err.message || `Stream request failed (${res.status})`);
  }

  if (!res.body) {
    throw new Error("Streaming response body is unavailable");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let accumulated = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payloadStr = trimmed.slice(5).trim();
      if (!payloadStr) continue;

      let parsed: any;
      try {
        parsed = JSON.parse(payloadStr);
      } catch {
        continue;
      }

      if (parsed.error) {
        throw new Error(parsed.error);
      }
      if (parsed.chunk) {
        accumulated += parsed.chunk;
        onChunk(parsed.chunk);
      }
      if (parsed.done) {
        if (onDone) onDone(parsed);
      }
    }
  }

  return accumulated;
}
