import { useEffect, useState } from 'react';
import { api } from './api';
import type { ActivityCategory } from './types';

/** A plan item the AI suggests. Nothing is saved until the person adds it. */
export type AiSuggestion = {
  category: ActivityCategory;
  title: string;
  description: string | null;
  activity_date: string;
  start_time: string | null;
  cost: number | null;
};
export type ChatMessage = { role: 'user' | 'assistant'; content: string };

// The server gives the AI up to 80 seconds (40 s and one retry).
const AI_WAIT_MS = 90_000;

async function aiRequest<T>(path: string, body: unknown) {
  try {
    return await api<T>(path, { method: 'POST', body, signal: AbortSignal.timeout(AI_WAIT_MS) });
  } catch (cause) {
    if (cause instanceof DOMException && (cause.name === 'TimeoutError' || cause.name === 'AbortError')) {
      throw new Error('The AI took too long to answer. Please try again.', { cause });
    }
    throw cause;
  }
}

/** Suggested plan items for the trip (owner and editors). */
export function suggestPlan(tripId: string, wishes?: string) {
  return aiRequest<{ summary: string; items: AiSuggestion[] }>(`/trips/${tripId}/ai/plan`, wishes ? { wishes } : {});
}

/** Asks the trip assistant with the conversation so far (the last 20 messages). */
export function askAssistant(tripId: string, messages: ChatMessage[]) {
  return aiRequest<{ reply: string; proposals: AiSuggestion[] }>(`/trips/${tripId}/ai/chat`, { messages: messages.slice(-20) });
}

/** Seconds since `running` became true (0 while not running), for "Thinking… 12 s". */
export function useElapsed(running: boolean) {
  const [state, setState] = useState({ start: 0, now: 0 });
  useEffect(() => {
    if (!running) return;
    const start = Date.now();
    const tick = () => setState({ start, now: Date.now() });
    const timer = window.setInterval(tick, 1000);
    const first = window.setTimeout(tick, 0);
    return () => { window.clearInterval(timer); window.clearTimeout(first); };
  }, [running]);
  return running && state.start ? Math.floor((state.now - state.start) / 1000) : 0;
}
