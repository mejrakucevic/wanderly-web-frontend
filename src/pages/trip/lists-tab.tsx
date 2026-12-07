import { useState, type FormEvent } from 'react';
import { Card } from '../../components/card';
import { Alert, Button, ChipGroup, DataStatus, EmptyState, Icon, IconButton, ProgressBar, Select, Sheet, TextField } from '../../components/ui';
import { api, errorMessage } from '../../lib/api';
import { personName } from '../../lib/format';
import { useApi } from '../../lib/hooks';
import type { Checklist, ChecklistItem, ChecklistTemplate, Member, Trip } from '../../lib/types';

type Props = { trip: Trip; me: string; members: Member[] };

/** Packing and to-do lists: shared ones for the whole trip, personal ones just for me. */
export function ListsTab({ trip, me, members }: Props) {
  const lists = useApi<Checklist[]>(`/trips/${trip.id}/checklists`);
  const [creating, setCreating] = useState(false);
  const replace = (next: Checklist) => lists.setData((current) => (current ?? []).map((list) => (list.id === next.id ? next : list)));
  const remove = (id: string) => lists.setData((current) => (current ?? []).filter((list) => list.id !== id));

  return (
    <div className="stack">
      <p className="small muted">
        Pack together without forgetting anything. Shared lists are for the whole trip; a personal list is only for you.
      </p>
      <Button icon="add" onClick={() => setCreating(true)}>New list</Button>
      <DataStatus loading={lists.loading && !lists.data} error={lists.error} onRetry={lists.reload} />
      {lists.data?.map((list, index) => (
        <div key={list.id} className="stagger" style={{ '--i': index } as React.CSSProperties}><ListCard list={list} me={me} members={members} onChange={replace} onDeleted={() => remove(list.id)} /></div>
      ))}
      {lists.data && lists.data.length === 0 ? (
        <EmptyState icon="checklist" title="No lists yet" description="Start from a template like Essentials or Beach, then add your own things." />
      ) : null}
      {creating ? (
        <NewListSheet trip={trip} onClose={() => setCreating(false)}
          onCreated={(list) => lists.setData((current) => [...(current ?? []), list])} />
      ) : null}
    </div>
  );
}

function ListCard({ list, me, members, onChange, onDeleted }: {
  list: Checklist; me: string; members: Member[]; onChange: (list: Checklist) => void; onDeleted: () => void;
}) {
  const [hideDone, setHideDone] = useState(false);
  const [text, setText] = useState('');
  const [editing, setEditing] = useState<ChecklistItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const done = list.items.filter((item) => item.checked).length;
  const total = list.items.length;
  const name = (id: string | null) => (id === me ? 'You' : personName(members.find((m) => m.user_id === id)?.email));

  async function run(action: () => Promise<Checklist | void>) {
    setBusy(true);
    setError(null);
    try {
      const result = await action();
      if (result) onChange(result);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  const toggle = (item: ChecklistItem) =>
    run(() => api<Checklist>(`/checklists/${list.id}/items/${item.id}`, { method: 'PATCH', body: { checked: !item.checked } }));
  const add = (event: FormEvent) => {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;
    void run(async () => {
      const updated = await api<Checklist>(`/checklists/${list.id}/items`, { method: 'POST', body: { items: [{ text: value }] } });
      setText('');
      return updated;
    });
  };
  const untickAll = () => {
    if (window.confirm('Untick every item, e.g. to pack again for the way home?')) void run(() => api<Checklist>(`/checklists/${list.id}/reset`, { method: 'POST' }));
  };
  const rename = () => {
    const title = window.prompt('List name', list.title)?.trim();
    if (title && title !== list.title) void run(() => api<Checklist>(`/checklists/${list.id}`, { method: 'PATCH', body: { title } }));
  };
  const removeList = () => {
    if (!window.confirm(`Delete “${list.title}” and all its items?`)) return;
    void run(async () => {
      await api(`/checklists/${list.id}`, { method: 'DELETE' });
      onDeleted();
    });
  };

  // Items grouped by category, in the order they were added; unchecked first inside a group.
  const groups = new Map<string, ChecklistItem[]>();
  for (const item of list.items) {
    if (hideDone && item.checked) continue;
    const key = item.category ?? 'Other';
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }

  return (
    <Card style={{ gap: 12 }}>
      <div className="row-sm">
        <div className="circle-icon sm"><Icon name={list.kind === 'todo' ? 'task_alt' : 'luggage'} size={18} /></div>
        <div className="flex">
          <div className="row-sm wrap">
            <strong style={{ fontSize: 18 }}>{list.title}</strong>
            {list.personal ? <span className="pill" style={{ gap: 4, textTransform: 'none' }}><Icon name="lock" size={12} />Only you</span> : null}
          </div>
          <span className="small muted">
            {total === 0 ? 'Empty' : `${done} of ${total} ${list.kind === 'todo' ? 'done' : 'packed'}`}
          </span>
        </div>
        {list.can_edit ? (
          <>
            <IconButton icon="edit" label="Rename list" small onClick={rename} />
            <IconButton icon="delete" label="Delete list" variant="danger" small onClick={removeList} />
          </>
        ) : null}
      </div>
      {total > 0 ? <ProgressBar value={done / total} label={`${done} of ${total} done`} /> : null}

      {[...groups].map(([category, items]) => (
        <div key={category} className="stack-sm" style={{ gap: 0 }}>
          <span className="small-bold muted" style={{ marginTop: 4 }}>{category}</span>
          {items.map((item) => {
            const mayTick = list.can_edit || item.assigned_to === me;
            return (
              <div key={item.id} className="list-row checklist-row" style={{ minHeight: 44 }}>
                <button type="button" className={`checkbox ${item.checked ? 'on' : ''}`} role="checkbox" aria-checked={item.checked}
                  aria-label={item.text} disabled={!mayTick || busy} onClick={() => void toggle(item)}>
                  {item.checked ? <Icon name="check" size={18} /> : null}
                </button>
                <button type="button" className="item-text flex" disabled={!list.can_edit} onClick={() => setEditing(item)}>
                  <span className={item.checked ? 'done' : ''}>{item.text}</span>
                  {item.quantity > 1 ? <span className="small muted"> × {item.quantity}</span> : null}
                </button>
                {item.assigned_to ? <span className="pill" title="Assigned to">{name(item.assigned_to)}</span> : null}
              </div>
            );
          })}
        </div>
      ))}
      {total > 0 && hideDone && done === total ? <p className="small muted">Everything is done. 🎉</p> : null}

      {list.can_edit ? (
        <form className="row-sm" onSubmit={add}>
          <input className="input" style={{ minHeight: 44 }} placeholder="Add an item…" aria-label={`Add an item to ${list.title}`}
            value={text} maxLength={200} onChange={(e) => setText(e.target.value)} />
          <IconButton icon="add" label="Add item" variant="primary" submit />
        </form>
      ) : null}
      <div className="row-sm wrap">
        {done > 0 ? (
          <button type="button" className="text-btn" style={{ minHeight: 32 }} onClick={() => setHideDone((v) => !v)}>
            {hideDone ? `Show ticked items (${done})` : 'Hide ticked items'}
          </button>
        ) : null}
        {list.can_edit && done > 0 ? <button type="button" className="text-btn" style={{ minHeight: 32 }} onClick={untickAll}>Untick all</button> : null}
        {list.can_edit ? <AddTemplate list={list} onAdded={onChange} /> : null}
      </div>
      <Alert error>{error}</Alert>
      {editing ? (
        <ItemSheet list={list} item={editing} members={list.personal ? [] : members} me={me}
          onClose={() => setEditing(null)} onSaved={(next) => { onChange(next); setEditing(null); }} />
      ) : null}
    </Card>
  );
}

/** Adds a template's items that the list doesn't have yet. */
function AddTemplate({ list, onAdded }: { list: Checklist; onAdded: (list: Checklist) => void }) {
  const templates = useApi<ChecklistTemplate[]>('/checklist-templates');
  const [error, setError] = useState<string | null>(null);
  const choices = (templates.data ?? []).filter((tpl) => tpl.kind === list.kind);
  if (!choices.length) return null;
  return (
    <>
      <select className="text-btn" style={{ minHeight: 32, border: 0, background: 'none', cursor: 'pointer' }} aria-label="Add items from a template" value=""
        onChange={(e) => {
          const template = e.target.value;
          if (!template) return;
          api<Checklist>(`/checklists/${list.id}/items`, { method: 'POST', body: { template } }).then(onAdded).catch((cause) => setError(errorMessage(cause)));
        }}>
        <option value="">+ Add from a template…</option>
        {choices.map((tpl) => <option key={tpl.id} value={tpl.id}>{tpl.title}</option>)}
      </select>
      {error ? <span className="small danger-text">{error}</span> : null}
    </>
  );
}

function NewListSheet({ trip, onClose, onCreated }: { trip: Trip; onClose: () => void; onCreated: (list: Checklist) => void }) {
  const templates = useApi<ChecklistTemplate[]>('/checklist-templates');
  const viewer = trip.role === 'viewer';
  const [personal, setPersonal] = useState(viewer);
  const [chosen, setChosen] = useState<string[]>(['essentials']);
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The first template decides the kind; mixing a to-do template with packing ones is not offered.
  const kinds = new Set(chosen.map((id) => templates.data?.find((tpl) => tpl.id === id)?.kind));
  const count = new Set(chosen.flatMap((id) => templates.data?.find((tpl) => tpl.id === id)?.items.map((item) => item.text.toLowerCase()) ?? [])).size;

  function toggle(id: string) {
    const kind = templates.data?.find((tpl) => tpl.id === id)?.kind;
    setChosen((current) => current.includes(id) ? current.filter((x) => x !== id) : [...current.filter((x) => templates.data?.find((tpl) => tpl.id === x)?.kind === kind), id]);
  }

  async function create(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      onCreated(await api<Checklist>(`/trips/${trip.id}/checklists`, { method: 'POST', body: { title: title.trim() || undefined, personal, templates: chosen } }));
      onClose();
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
    }
  }

  return (
    <Sheet title="New list" onClose={onClose}>
      <form className="stack" onSubmit={create} noValidate>
        <div className="stack-sm">
          <span className="small-bold">Start from</span>
          <div className="chips wrap" role="group" aria-label="Templates">
            {(templates.data ?? []).map((tpl) => (
              <button key={tpl.id} type="button" className="chip" aria-pressed={chosen.includes(tpl.id)} onClick={() => toggle(tpl.id)} title={tpl.description}>
                {tpl.title}
              </button>
            ))}
          </div>
          <span className="small muted">
            {chosen.length ? `${count} items${kinds.has('todo') ? ' to do' : ' to pack'}. You can remove and add items later.` : 'An empty list.'}
          </span>
        </div>
        <TextField label="Name" placeholder={chosen.length ? templates.data?.find((tpl) => tpl.id === chosen[0])?.title : 'Packing list'}
          value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} hint="Optional" />
        <div className="stack-sm">
          <span className="small-bold">Who is it for</span>
          <ChipGroup label="Who is it for" wrap value={personal ? 'personal' : 'shared'} onChange={(value) => setPersonal(value === 'personal')}
            options={viewer ? [{ value: 'personal', label: 'Only me', icon: 'lock' }] : [{ value: 'shared', label: 'The whole trip', icon: 'group' }, { value: 'personal', label: 'Only me', icon: 'lock' }]} />
          <span className="small muted">{personal ? 'Only you see this list, e.g. what goes in your own suitcase.' : 'Everyone in the trip sees it; the owner and editors can change it.'}</span>
        </div>
        <Alert error>{error}</Alert>
        <Button type="submit" loading={busy}>Create list</Button>
      </form>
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
