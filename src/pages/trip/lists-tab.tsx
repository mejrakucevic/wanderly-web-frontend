import { useState, type FormEvent } from 'react';
import { Card } from '../../components/card';
import { Menu } from '../../components/menu';
import { Alert, Button, DataStatus, Icon, IconButton, ProgressBar, Select, Sheet, Spinner, TextField } from '../../components/ui';
import { api, errorMessage } from '../../lib/api';
import { personName } from '../../lib/format';
import { useApi } from '../../lib/hooks';
import { usePresence } from '../../lib/use-presence';
import type { Checklist, ChecklistItem, ChecklistTemplate, Member, Trip } from '../../lib/types';

/** Extra ready-made items, offered in a list's ⋯ menu (ids from GET /api/checklist-templates). */
const EXTRAS = [
  { id: 'essentials', label: '🧳 Essentials' },
  { id: 'beach', label: '🏖️ Beach' },
  { id: 'city', label: '🏙️ City break' },
  { id: 'winter', label: '⛷️ Winter' },
  { id: 'hiking', label: '🥾 Hiking' },
  { id: 'business', label: '💼 Business' },
  { id: 'before-you-go', label: '✅ Before you go' },
] as const;
export const CATEGORY_ORDER = ['Documents', 'Clothes', 'Toiletries', 'Health', 'Electronics', 'Gear', 'Other', 'To do'];

type Props = { trip: Trip; me: string; members: Member[] };
type Row = { leaving?: boolean; key: string; text: string; quantity: number; category: string | null; checked: boolean; mayTick: boolean; who?: string | null; item?: ChecklistItem };

/**
 * The trip's packing list (like the app): an "add an item" field at the top and the Essentials
 * checklist right below. Until someone ticks or adds something, Essentials is only a preview; the
 * first change saves the list (shared with the trip for the owner and editors, your own for
 * viewers). More ready-made items, unticking and a private list are in the ⋯ menu.
 */
export function ListsTab({ trip, me, members }: Props) {
  const lists = useApi<Checklist[]>(`/trips/${trip.id}/checklists`);
  const replace = (next: Checklist) => lists.setData((current) => (current ?? []).map((list) => (list.id === next.id ? next : list)));
  const remove = (id: string) => lists.setData((current) => (current ?? []).filter((list) => list.id !== id));
  const add = (list: Checklist) => lists.setData((current) => [...(current ?? []), list]);

  if (!lists.data) return <DataStatus loading={lists.loading} error={lists.error} onRetry={lists.reload} />;
  if (lists.data.length === 0) return <StarterList trip={trip} onCreated={(list) => lists.setData([list])} />;
  // Shared lists first, then personal ones.
  const ordered = [...lists.data].sort((a, b) => Number(a.personal) - Number(b.personal));
  return (
    <div className="stack">
      {ordered.map((list, index) => (
        <div key={list.id} className="fade-in-up" style={{ animationDelay: `${index * 70}ms` }}>
          <ListCard trip={trip} list={list} me={me} members={members} hasPrivate={lists.data!.some((l) => l.personal)}
            onChange={replace} onDeleted={() => remove(list.id)} onAdded={add} />
        </div>
      ))}
    </div>
  );
}

/** No list yet: the add field and the Essentials preview. The first tick or new item saves the list. */
function StarterList({ trip, onCreated }: { trip: Trip; onCreated: (list: Checklist) => void }) {
  const templates = useApi<ChecklistTemplate[]>('/checklist-templates');
  const essentials = templates.data?.find((t) => t.id === 'essentials') ?? null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const personal = trip.role === 'viewer';

  /** Saves the list with Essentials, then applies the first change to it. */
  async function start(change: (list: Checklist) => Promise<Checklist>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const list = await api<Checklist>(`/trips/${trip.id}/checklists`, { method: 'POST', body: { personal, templates: ['essentials'] } });
      onCreated(await change(list).catch(() => list));
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
    }
  }

  const rows: Row[] = (essentials?.items ?? []).map((item, index) => ({
    key: `essential-${index}`, text: item.text, quantity: item.quantity ?? 1, category: item.category ?? null, checked: false, mayTick: !busy,
  }));
  return (
    <Card style={{ gap: 12 }}>
      <Header title="Packing list" subtitle={personal ? '🔒 Only you can see your list' : 'Shared with everyone in the trip'} />
      <AddItem label="Packing list" busy={busy} onAdd={(text) => void start((list) => api<Checklist>(`/checklists/${list.id}/items`, { method: 'POST', body: { items: [{ text }] } }))} />
      <Alert error>{error ?? templates.error?.message ?? null}</Alert>
      {essentials ? (
        <>
          <p className="small muted">Our essentials. Tick what you’ve packed; use ✎ on an item later to change or remove it.</p>
          <Groups rows={rows} onTick={(row) => void start(async (list) => {
            const item = list.items.find((i) => i.text === row.text && !i.checked);
            return item ? api<Checklist>(`/checklists/${list.id}/items/${item.id}`, { method: 'PATCH', body: { checked: true } }) : list;
          })} />
        </>
      ) : templates.loading ? <Spinner /> : null}
    </Card>
  );
}

function ListCard({ trip, list, me, members, hasPrivate, onChange, onDeleted, onAdded }: {
  trip: Trip; list: Checklist; me: string; members: Member[]; hasPrivate: boolean;
  onChange: (list: Checklist) => void; onDeleted: () => void; onAdded: (list: Checklist) => void;
}) {
  const [editing, setEditing] = useState<ChecklistItem | null>(null);
  const [extras, setExtras] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const done = list.items.filter((item) => item.checked).length;
  const total = list.items.length;
  const noun = list.kind === 'todo' ? 'done' : 'packed';
  const name = (id: string | null) => (id === me ? 'You' : personName(members.find((m) => m.user_id === id)?.email));

  async function run(action: () => Promise<Checklist | void>) {
    setError(null);
    try {
      const updated = await action();
      if (updated) onChange(updated);
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }
  function tick(item: ChecklistItem) {
    onChange({ ...list, items: list.items.map((i) => (i.id === item.id ? { ...i, checked: !i.checked } : i)) }); // feels instant
    void run(() => api<Checklist>(`/checklists/${list.id}/items/${item.id}`, { method: 'PATCH', body: { checked: !item.checked } }));
  }
  const menu = [
    { label: 'Add ready-made items…', icon: 'checklist', onSelect: () => setExtras(true) },
    ...(done > 0 ? [{ label: 'Untick everything', icon: 'undo', onSelect: () => void run(() => api<Checklist>(`/checklists/${list.id}/reset`, { method: 'POST' })) }] : []),
    ...(!list.personal && !hasPrivate ? [{
      label: 'Start a private list', icon: 'lock',
      onSelect: () => void api<Checklist>(`/trips/${trip.id}/checklists`, { method: 'POST', body: { personal: true, title: 'My own list' } }).then(onAdded, (cause) => setError(errorMessage(cause))),
    }] : []),
    {
      label: 'Delete list', icon: 'delete', danger: true,
      onSelect: () => { if (window.confirm(`Delete “${list.title}”? Its items will be deleted too.`)) void run(async () => { await api(`/checklists/${list.id}`, { method: 'DELETE' }); onDeleted(); }); },
    },
  ];
  const rows: Row[] = list.items.map((item) => ({
    key: item.id, text: item.text, quantity: item.quantity, category: item.category, checked: item.checked, item,
    mayTick: list.can_edit || item.assigned_to === me, who: item.assigned_to ? name(item.assigned_to) : null,
  }));
  return (
    <Card style={{ gap: 12 }}>
      <Header title={list.title} subtitle={`${list.personal ? '🔒 Only you · ' : ''}${done} of ${total} ${noun}`}
        action={list.can_edit ? <Menu label={`More options for ${list.title}`} items={menu} /> : null} />
      {list.can_edit ? <AddItem label={list.title} onAdd={(text) => void run(() => api<Checklist>(`/checklists/${list.id}/items`, { method: 'POST', body: { items: [{ text }] } }))} /> : null}
      {total > 0 ? <ProgressBar value={done / total} label={`${done} of ${total} ${noun}`} /> : null}
      {done === total && total > 0 ? <p className="small-bold primary-text fade-in-up">{list.kind === 'todo' ? 'All done. Have a great trip! ✈️' : 'All packed. Have a great trip! ✈️'}</p> : null}
      <Alert error>{error}</Alert>
      {total === 0 ? <p className="small muted">Nothing here yet. Add your first item above.</p> : null}
      <Groups rows={rows} onTick={(row) => { if (row.item) tick(row.item); }} onEdit={list.can_edit ? (row) => { if (row.item) setEditing(row.item); } : undefined} />
      {extras ? <ExtrasSheet list={list} onClose={() => setExtras(false)} onAdded={(next) => { onChange(next); setExtras(false); }} /> : null}
      {editing ? (
        <ItemSheet list={list} item={editing} members={list.personal ? [] : members} me={me}
          onClose={() => setEditing(null)} onSaved={(next) => { onChange(next); setEditing(null); }} />
      ) : null}
    </Card>
  );
}

function Header({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) {
  return (
    <div className="row-sm">
      <div className="flex stack-xs">
        <strong style={{ fontSize: 18, lineHeight: '24px' }}>{title}</strong>
        <span className="small muted">{subtitle}</span>
      </div>
      {action}
    </div>
  );
}

/** The "add an item" field, always first. */
function AddItem({ label, onAdd, busy = false }: { label: string; onAdd: (text: string) => void; busy?: boolean }) {
  const [text, setText] = useState('');
  function add(event: FormEvent) {
    event.preventDefault();
    const value = text.trim();
    if (!value || busy) return;
    setText('');
    onAdd(value);
  }
  return (
    <form className="add-item" onSubmit={add}>
      <input aria-label={`Add an item to ${label}`} placeholder="Add an item, e.g. Sunglasses" value={text} maxLength={200} disabled={busy} onChange={(e) => setText(e.target.value)} />
      {busy ? <Spinner /> : <IconButton icon="add" label="Add item" variant="primary" small submit />}
    </form>
  );
}

/** Items grouped by category in a sensible order; new ones fade in. */
function Groups({ rows, onTick, onEdit }: { rows: Row[]; onTick: (row: Row) => void; onEdit?: (row: Row) => void }) {
  // Removed items fade out (not with "reduce motion").
  const shown = usePresence(rows, (row) => row.key).map(({ item, leaving }) => ({ ...item, leaving }));
  const groups = new Map<string, Row[]>();
  for (const row of shown) {
    const key = row.category ?? 'Other';
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  const ordered = [...groups].sort(([a], [b]) => {
    const ia = CATEGORY_ORDER.indexOf(a);
    const ib = CATEGORY_ORDER.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || a.localeCompare(b);
  });
  return (
    <>
      {ordered.map(([category, items]) => (
        <div key={category} className="stack-xs">
          <span className="small-bold muted list-group-title">{category.toUpperCase()}</span>
          {items.map((row) => (
            <div key={row.key} className={`checklist-row ${row.leaving ? 'fade-out' : 'fade-in'}`} aria-hidden={row.leaving || undefined}>
              <button type="button" className="checklist-tick" role="checkbox" aria-checked={row.checked} disabled={!row.mayTick} onClick={() => onTick(row)}>
                <span className={`checkbox ${row.checked ? 'on' : ''}`} aria-hidden="true">{row.checked ? <Icon name="check" size={16} /> : null}</span>
                <span className={`flex ${row.checked ? 'done' : ''}`}>{row.text}{row.quantity > 1 ? <span className="muted"> ×{row.quantity}</span> : null}</span>
              </button>
              {row.who ? <span className="small primary-text">{row.who}</span> : null}
              {onEdit ? <IconButton icon="edit" label={`Change or remove ${row.text}`} small onClick={() => onEdit(row)} /> : null}
            </div>
          ))}
        </div>
      ))}
    </>
  );
}

/** "Add ready-made items": only items that aren't on the list yet are added. */
function ExtrasSheet({ list, onClose, onAdded }: { list: Checklist; onClose: () => void; onAdded: (list: Checklist) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function add(template: string) {
    setBusy(template);
    setError(null);
    try {
      onAdded(await api<Checklist>(`/checklists/${list.id}/items`, { method: 'POST', body: { template } }));
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(null);
    }
  }
  return (
    <Sheet title="Add ready-made items" onClose={onClose}>
      <p className="small muted">Only items that aren’t on your list yet are added.</p>
      <div className="stack-sm">
        {EXTRAS.map((extra) => <Button key={extra.id} variant="secondary" loading={busy === extra.id} disabled={busy !== null} onClick={() => void add(extra.id)}>{extra.label}</Button>)}
      </div>
      <Alert error>{error}</Alert>
    </Sheet>
  );
}

function ItemSheet({ list, item, members, me, onClose, onSaved }: {
  list: Checklist; item: ChecklistItem; members: Member[]; me: string; onClose: () => void; onSaved: (list: Checklist) => void;
}) {
  const [text, setText] = useState(item.text);
  const [quantity, setQuantity] = useState(String(item.quantity));
  const [category, setCategory] = useState(item.category ?? '');
  const [assignee, setAssignee] = useState(item.assigned_to ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const categories = [...new Set(list.items.map((i) => i.category).filter((c): c is string => Boolean(c)))];

  async function save(event: FormEvent) {
    event.preventDefault();
    const amount = Number(quantity);
    if (!text.trim()) return setError('Write what it is.');
    if (!Number.isInteger(amount) || amount < 1 || amount > 99) return setError('Quantity must be a whole number from 1 to 99.');
    setBusy(true);
    setError(null);
    try {
      onSaved(await api<Checklist>(`/checklists/${list.id}/items/${item.id}`, {
        method: 'PATCH',
        body: { text: text.trim(), quantity: amount, category: category.trim() || null, ...(members.length ? { assigned_to: assignee || null } : {}) },
      }));
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      onSaved(await api<Checklist>(`/checklists/${list.id}/items/${item.id}`, { method: 'DELETE' }));
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
    }
  }

  return (
    <Sheet title="Edit item" onClose={onClose}>
      <form className="stack" onSubmit={save} noValidate>
        <TextField label="Item" value={text} maxLength={200} onChange={(e) => setText(e.target.value)} />
        <div className="grid-2">
          <TextField label="Quantity" inputMode="numeric" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          <TextField label="Group" list={`${item.id}-categories`} placeholder="Clothes, Documents…" value={category} maxLength={40} onChange={(e) => setCategory(e.target.value)} />
          <datalist id={`${item.id}-categories`}>{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
        {members.length > 1 ? (
          <Select label="Who takes care of it" value={assignee} onChange={(e) => setAssignee(e.target.value)}
            hint="They can tick it off even if they can only view the trip.">
            <option value="">Nobody in particular</option>
            {members.map((m) => <option key={m.user_id} value={m.user_id}>{m.user_id === me ? 'You' : personName(m.email)}</option>)}
          </Select>
        ) : null}
        <Alert error>{error}</Alert>
        <Button type="submit" loading={busy}>Save</Button>
        <Button variant="danger" icon="delete" disabled={busy} onClick={() => void remove()}>Delete item</Button>
      </form>
    </Sheet>
  );
}
