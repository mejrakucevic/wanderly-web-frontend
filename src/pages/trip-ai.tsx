import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Alert, Button, DataStatus, EmptyState, Icon, Screen, Segmented, Spinner, TextArea } from '../components/ui';
import { api, errorMessage } from '../lib/api';
import { askAssistant, suggestPlan, useElapsed, type AiSuggestion, type ChatMessage } from '../lib/ai';
import { formatDate, formatMoney } from '../lib/format';
import { useApi } from '../lib/hooks';
import { planCategory } from '../lib/plan';
import type { Trip } from '../lib/types';

type Mode = 'plan' | 'ask';
const MODES = [{ value: 'plan', label: 'Plan my trip' }, { value: 'ask', label: 'Ask' }] as const;

// The browser keeps each trip's conversation for this tab (it survives a reload); the server stores nothing.
const chatKey = (tripId: string) => `wanderly.ai-chat.${tripId}`;
const conversations = {
  get(tripId: string): ChatMessage[] | undefined {
    try { return JSON.parse(sessionStorage.getItem(chatKey(tripId)) ?? 'null') ?? undefined; } catch { return undefined; }
  },
  set(tripId: string, messages: ChatMessage[]) {
    try { sessionStorage.setItem(chatKey(tripId), JSON.stringify(messages.slice(-20))); } catch { /* private mode: keep it in this page only */ }
  },
};

/** The AI assistant for a trip: "Plan my trip" (owner and editors) and "Ask" (everyone in the trip). */
export function TripAiPage() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const trip = useApi<Trip>(`/trips/${id}`);
  const back = `/trips/${id}`;
  if (!trip.data) {
    const missing = trip.error && 'status' in trip.error && trip.error.status === 404;
    return (
      <Screen back={back} title="AI assistant">
        {missing ? <EmptyState icon="auto_awesome" title="Trip not found" description="Go back and open the trip again." /> : <DataStatus loading={trip.loading} error={trip.error} onRetry={trip.reload} />}
      </Screen>
    );
  }
  const t = trip.data;
  const canEdit = t.role !== 'viewer';
  const mode: Mode = canEdit ? (params.get('mode') === 'ask' ? 'ask' : 'plan') : 'ask';
  return (
    <Screen back={back} eyebrow={t.title} title="AI assistant">
      {canEdit ? <Segmented segments={MODES} value={mode} onChange={(next) => setParams(next === 'plan' ? {} : { mode: next }, { replace: true })} /> : null}
      {mode === 'plan' && canEdit ? <PlanPanel trip={t} /> : <ChatPanel trip={t} canEdit={canEdit} />}
      <p className="small muted">
        Uses Google Gemini. Your trip details (destination, dates, budget, plan) are sent to Google, never your email or friends’ names. AI can be wrong: check prices and opening hours.
      </p>
    </Screen>
  );
}

/** "Thinking… 12 s" while the AI answers (it can take up to a minute and a half). */
function Thinking({ seconds, what }: { seconds: number; what: string }) {
  return (
    <div className="ai-thinking" role="status" aria-live="polite">
      <Spinner />
      <span className="small">{what} {seconds > 0 ? `${seconds} s` : ''}</span>
      {seconds >= 15 ? <span className="small muted">This can take up to a minute.</span> : null}
    </div>
  );
}

async function addToPlan(trip: Trip, item: AiSuggestion) {
  await api('/activities', { method: 'POST', body: { trip_id: trip.id, ...item } });
}

function PlanPanel({ trip }: { trip: Trip }) {
  const [wishes, setWishes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ summary: string; items: AiSuggestion[] } | null>(null);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(0);
  const seconds = useElapsed(loading);

  async function generate() {
    setLoading(true);
    setError(null);
    setAdded(0);
    try {
      const plan = await suggestPlan(trip.id, wishes.trim() || undefined);
      setResult(plan);
      setPicked(new Set(plan.items.map((_, index) => index)));
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }

  async function addPicked() {
    if (!result) return;
    setAdding(true);
    setError(null);
    const chosen = result.items.filter((_, index) => picked.has(index));
    let count = 0;
    try {
      for (const item of chosen) {
        await addToPlan(trip, item);
        count += 1;
      }
      setResult({ ...result, items: result.items.filter((_, index) => !picked.has(index)) });
      setPicked(new Set());
    } catch (cause) {
      setError(`Added ${count} of ${chosen.length}. ${errorMessage(cause)}`);
    } finally {
      setAdded((n) => n + count);
      setAdding(false);
    }
  }

  const toggle = (index: number) => setPicked((current) => {
    const next = new Set(current);
    if (next.has(index)) next.delete(index); else next.add(index);
    return next;
  });

  return (
    <div className="stack">
      <TextArea label="What would you like?" hint="Optional. The AI also sees your dates, budget and current plan." placeholder="Museums, cheap food, a day trip to the coast…"
        value={wishes} onChange={(e) => setWishes(e.target.value)} maxLength={1000} rows={3} />
      <Button icon="auto_awesome" loading={loading} disabled={adding} onClick={() => void generate()}>{result ? 'Suggest again' : 'Suggest a plan'}</Button>
      {loading ? <Thinking seconds={seconds} what="Planning your trip…" /> : null}
      <Alert error>{error}</Alert>
      {added > 0 ? <p className="primary-text small-bold" role="status">Added {added} {added === 1 ? 'item' : 'items'} to your plan.</p> : null}
      {result && !loading ? (
        <>
          {result.summary ? <p className="muted">{result.summary}</p> : null}
          {result.items.length ? (
            <>
              <div className="stack-sm" role="group" aria-label="Suggestions">
                {result.items.map((item, index) => (
                  <SuggestionRow key={`${item.activity_date}-${item.title}-${index}`} item={item} currency={trip.currency} selected={picked.has(index)} onClick={() => toggle(index)} />
                ))}
              </div>
              <Button loading={adding} disabled={!picked.size || loading} onClick={() => void addPicked()}>{picked.size ? `Add ${picked.size} to plan` : 'Pick items to add'}</Button>
            </>
          ) : added === 0 ? <p className="muted">No suggestions this time. Try different wishes.</p> : null}
        </>
      ) : null}
    </div>
  );
}

function ChatPanel({ trip, canEdit }: { trip: Trip; canEdit: boolean }) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => conversations.get(trip.id) ?? []);
  const [proposals, setProposals] = useState<AiSuggestion[]>([]);
  const [addedTitles, setAddedTitles] = useState<Set<string>>(new Set());
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seconds = useElapsed(sending);

  function remember(next: ChatMessage[]) {
    conversations.set(trip.id, next);
    setMessages(next);
  }

  async function send(text = draft) {
    const content = text.trim();
    if (!content || sending) return;
    const next = [...messages, { role: 'user' as const, content: content.slice(0, 2000) }];
    remember(next);
    setDraft('');
    setSending(true);
    setError(null);
    try {
      const answer = await askAssistant(trip.id, next);
      remember([...next, { role: 'assistant', content: answer.reply.slice(0, 2000) }]);
      setProposals(answer.proposals);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setSending(false);
    }
  }

  async function addProposal(item: AiSuggestion) {
    try {
      await addToPlan(trip, item);
      setAddedTitles((current) => new Set(current).add(item.title));
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  const ideas = canEdit
    ? ['What should we do on a rainy day?', 'Where can we eat cheaply?', 'Plan our first day']
    : ['What is the plan for tomorrow?', 'What should I pack?', 'Any local tips?'];

  return (
    <div className="stack">
      {messages.length === 0 ? (
        <div className="stack-sm">
          <p className="muted">Ask anything about {trip.destination || 'this trip'}: what to see, how to get around, what is in your plan.</p>
          <div className="row-sm wrap">
            {ideas.map((idea) => <button key={idea} type="button" className="idea-chip" onClick={() => void send(idea)}>{idea}</button>)}
          </div>
        </div>
      ) : null}
      <div className="chat" aria-live="polite">
        {messages.map((message, index) => (
          <div key={index} className={`bubble ${message.role === 'user' ? 'mine' : 'theirs'} pre-wrap`}>
            <span className="visually-hidden">{message.role === 'user' ? 'You: ' : 'Assistant: '}</span>{message.content}
          </div>
        ))}
      </div>
      {sending ? <Thinking seconds={seconds} what="The assistant is answering…" /> : null}
      {proposals.length && !sending ? (
        <div className="stack-sm">
          <span className="small-bold">Suggested for your plan</span>
          {proposals.map((item, index) => {
            const done = addedTitles.has(item.title);
            return <SuggestionRow key={`${item.title}-${index}`} item={item} currency={trip.currency} selected={done} actionLabel={done ? 'Added' : 'Add'} onClick={done ? undefined : () => void addProposal(item)} />;
          })}
        </div>
      ) : null}
      <Alert error>{error}</Alert>
      <form className="stack-sm" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <TextArea label="Your question" placeholder="Ask about your trip…" value={draft} maxLength={2000} rows={2}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } }} />
        <div className="row-sm">
          <Button type="submit" loading={sending} disabled={!draft.trim()}>Send</Button>
          {messages.length ? <Button variant="secondary" disabled={sending} onClick={() => { remember([]); setProposals([]); setError(null); }}>New chat</Button> : null}
        </div>
      </form>
    </div>
  );
}

function SuggestionRow({ item, currency, selected, onClick, actionLabel }: {
  item: AiSuggestion; currency: string; selected: boolean; onClick?: () => void; actionLabel?: string;
}) {
  const category = planCategory(item.category);
  const when = `${formatDate(item.activity_date, { weekday: 'short', day: 'numeric', month: 'short' })}${item.start_time ? ` · ${item.start_time}` : ''}`;
  return (
    <button type="button" className={`card suggestion${selected && !actionLabel ? ' selected' : ''}`} onClick={onClick} disabled={!onClick}
      aria-pressed={actionLabel ? undefined : selected}>
      <Icon name={category.icon} size={22} className="primary-text" />
      <span className="flex stack-xs">
        <span className="small-bold">{item.title}</span>
        <span className="small muted">{when}{item.cost ? ` · about ${formatMoney(item.cost, currency)}` : ''}</span>
        {item.description ? <span className="small muted">{item.description}</span> : null}
      </span>
      {actionLabel
        ? <span className={`small-bold ${selected ? 'muted' : 'primary-text'}`}>{actionLabel}</span>
        : <Icon name={selected ? 'check_circle' : 'add'} size={22} className={selected ? 'primary-text' : 'muted'} />}
    </button>
  );
}
