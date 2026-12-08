import { useEffect, useState, type FormEvent } from 'react';
import { api, errorMessage } from '../lib/api';
import { dateInTrip, formatMoney, personName } from '../lib/format';
import { EXPENSE_CATEGORIES, type Expense, type ExpenseCategory, type Member, type Split, type SplitType, type Trip } from '../lib/types';
import { Alert, Button, ChipGroup, Segmented, Select, Sheet, TextField } from './ui';

type Props = { trip: Trip; members: Member[]; me: string; expense?: Expense; readOnly: boolean; onClose: () => void; onChanged: () => void };
type Rate = { rate: number; rate_date: string; source: string };

const CATEGORY_OPTIONS = EXPENSE_CATEGORIES.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }));
const SPLITS = [
  { value: 'equal', label: 'Equally' },
  { value: 'exact', label: 'Amounts' },
  { value: 'percent', label: 'Percent' },
] as const;
const toNumber = (text: string) => Number(text.replace(',', '.'));

/**
 * Log spending: who paid, how it is split between trip members, and in which currency.
 * Other currencies are converted on the server with the day's rate (or the rate you type in).
 */
export function ExpenseFormSheet({ trip, members, me, expense, readOnly, onClose, onChanged }: Props) {
  const people = members.filter((member) => member.email !== null || expense?.shares.some((share) => share.user_id === member.user_id));
  const [title, setTitle] = useState(expense?.title ?? '');
  const [amount, setAmount] = useState(expense ? String(expense.amount) : '');
  const [currency, setCurrency] = useState(expense?.currency ?? trip.currency);
  const [category, setCategory] = useState<ExpenseCategory>(expense?.category ?? 'food');
  const [date, setDate] = useState(expense?.expense_date ?? dateInTrip(trip));
  const [paidBy, setPaidBy] = useState(expense?.paid_by ?? expense?.user_id ?? me);
  const [splitType, setSplitType] = useState<SplitType>(expense?.split_type ?? 'equal');
  // Who shares the cost, and the typed amount or percent per person.
  const [included, setIncluded] = useState<Set<string>>(() => new Set(
    expense?.shares.length ? expense.shares.map((share) => share.user_id) : people.length > 1 && !expense ? people.map((p) => p.user_id) : [expense?.paid_by ?? expense?.user_id ?? me],
  ));
  const [parts, setParts] = useState<Record<string, string>>(() => Object.fromEntries((expense?.shares ?? []).map((share) =>
    [share.user_id, String(expense?.split_type === 'percent' ? share.percent ?? '' : share.amount)])));
  const [manualRate, setManualRate] = useState(expense?.fx?.source === 'manual' ? String(expense.fx.rate) : '');
  // The looked-up rate belongs to one currency and date; a stale answer is ignored.
  const [rateResult, setRateResult] = useState<{ key: string; rate: Rate | null; error: string | null } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const foreign = /^[A-Z]{3}$/.test(currency) && currency !== trip.currency;
  const rateKey = foreign && date ? `${currency}|${trip.currency}|${date}` : null;
  useEffect(() => {
    if (!rateKey) return;
    const controller = new AbortController();
    api<Rate>(`/currencies/rate?from=${currency}&to=${trip.currency}&date=${date}`, { signal: controller.signal })
      .then((found) => setRateResult({ key: rateKey, rate: found, error: null }))
      .catch((cause: Error) => { if (cause.name !== 'AbortError') setRateResult({ key: rateKey, rate: null, error: cause.message }); });
    return () => controller.abort();
  }, [rateKey, currency, trip.currency, date]);
  const rate = rateResult?.key === rateKey ? rateResult.rate : null;
  const rateError = rateResult?.key === rateKey ? rateResult.error : null;

  const shared = people.length > 1;
  const value = toNumber(amount);
  const usedRate = manualRate.trim() ? toNumber(manualRate) : rate?.rate;

  function buildSplit(next: Record<string, string>): Split | undefined {
    const ids = people.map((p) => p.user_id).filter((id) => included.has(id));
    if (!ids.length) { next.split = 'Choose at least one person.'; return undefined; }
    if (splitType === 'equal') return { type: 'equal', user_ids: ids };
    const numbers = ids.map((id) => toNumber(parts[id] ?? ''));
    if (numbers.some((n) => !Number.isFinite(n) || n < 0)) { next.split = 'Fill in a number for everyone in the split.'; return undefined; }
    const sum = numbers.reduce((a, b) => a + b, 0);
    if (splitType === 'percent') {
      if (Math.abs(sum - 100) > 0.001) next.split = `Percentages add up to ${+sum.toFixed(2)}, not 100.`;
      return { type: 'percent', shares: ids.map((user_id, i) => ({ user_id, percent: numbers[i] })) };
    }
    if (Math.abs(sum - value) > 0.0001) next.split = `Amounts add up to ${+sum.toFixed(2)}, not ${value}.`;
    return { type: 'exact', shares: ids.map((user_id, i) => ({ user_id, amount: numbers[i] })) };
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = 'What was it for?';
    if (!amount.trim() || !Number.isFinite(value) || value <= 0) next.amount = 'Enter an amount above 0.';
    if (!/^[A-Z]{3}$/.test(currency)) next.currency = 'Use a 3-letter code.';
    if (!date) next.date = 'Choose a date.';
    if (manualRate.trim() && !(toNumber(manualRate) > 0)) next.rate = 'Enter a rate above 0, or leave it empty.';
    const split = shared ? buildSplit(next) : undefined;
    setErrors(next);
    if (Object.keys(next).length) return;

    const body = {
      title: title.trim(), amount: value, currency, category, expense_date: date,
      ...(shared ? { paid_by: paidBy, split } : {}),
      ...(foreign && manualRate.trim() ? { exchange_rate: toNumber(manualRate) } : {}),
    };
    setBusy(true);
    setFailure(null);
    try {
      if (expense) await api(`/expenses/${expense.id}`, { method: 'PATCH', body });
      else await api('/expenses', { method: 'POST', body: { ...body, trip_id: trip.id } });
      onChanged();
      onClose();
    } catch (cause) {
      setFailure(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!expense || !window.confirm(`Delete “${expense.title}”?`)) return;
    setBusy(true);
    try {
      await api(`/expenses/${expense.id}`, { method: 'DELETE' });
      onChanged();
      onClose();
    } catch (cause) {
      setFailure(errorMessage(cause));
      setBusy(false);
    }
  }

  function toggle(id: string) {
    setIncluded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  const equalShare = included.size && Number.isFinite(value) && value > 0 ? value / included.size : null;
  return (
    <Sheet title={expense ? (readOnly ? expense.title : 'Edit spending') : 'Log spending'} onClose={onClose}>
      <form className="stack" onSubmit={save} noValidate>
        <fieldset disabled={readOnly} className="stack" style={{ border: 0, padding: 0, margin: 0 }}>
          <TextField label="What for?" placeholder="Dinner, taxi, museum tickets…" value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title} maxLength={150} />
          <div className="grid-2">
            <TextField label="Amount" inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} error={errors.amount} />
            <TextField label="Currency" maxLength={3} value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} error={errors.currency}
              hint={currency === trip.currency ? 'The trip currency' : undefined} />
          </div>
          {foreign ? (
            <div className="alert stack-sm">
              <span className="small">
                {rateError ? rateError
                  : rate ? <>1 {currency} = <strong>{rate.rate}</strong> {trip.currency} ({rate.source === 'peg' ? 'fixed peg' : `rate of ${rate.rate_date}`})</>
                    : 'Looking up the exchange rate…'}
                {usedRate && value > 0 ? <> · ≈ <strong>{formatMoney(value * usedRate, trip.currency)}</strong></> : null}
              </span>
              <TextField label="Your own rate (optional)" inputMode="decimal" placeholder={rate ? String(rate.rate) : 'e.g. from your card statement'}
                value={manualRate} onChange={(e) => setManualRate(e.target.value)} error={errors.rate} />
            </div>
          ) : null}
          <ChipGroup label="Category" options={CATEGORY_OPTIONS} value={category} onChange={setCategory} />
          <TextField label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} error={errors.date} />

          {shared ? (
            <>
              <Select label="Paid by" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
                {people.map((p) => <option key={p.user_id} value={p.user_id}>{p.user_id === me ? 'You' : personName(p.email)}</option>)}
              </Select>
              <div className="stack-sm">
                <span className="small-bold">Split</span>
                <Segmented segments={SPLITS} value={splitType} onChange={setSplitType} />
                <div className="card" style={{ gap: 0, paddingBlock: 4 }}>
                  {people.map((p) => (
                    <div key={p.user_id} className="list-row">
                      <label className="check flex">
                        <input type="checkbox" checked={included.has(p.user_id)} onChange={() => toggle(p.user_id)} />
                        <span className="clamp-1">{p.user_id === me ? 'You' : personName(p.email)}</span>
                      </label>
                      {included.has(p.user_id) && splitType === 'equal' && equalShare ? <span className="small muted">{formatMoney(equalShare, currency)}</span> : null}
                      {included.has(p.user_id) && splitType !== 'equal' ? (
                        <input className="input" style={{ width: 110, minHeight: 40, padding: '6px 10px' }} inputMode="decimal"
                          aria-label={`${splitType === 'percent' ? 'Percent' : 'Amount'} for ${personName(p.email)}`}
                          placeholder={splitType === 'percent' ? '%' : currency} value={parts[p.user_id] ?? ''}
                          onChange={(e) => setParts({ ...parts, [p.user_id]: e.target.value })} />
                      ) : null}
                    </div>
                  ))}
                </div>
                {errors.split ? <span className="small danger-text">{errors.split}</span> : null}
              </div>
            </>
          ) : null}
        </fieldset>
        <Alert error>{failure}</Alert>
        {readOnly ? <p className="small muted">You can view this trip but not change it.</p> : (
          <>
            <Button type="submit" loading={busy}>{expense ? 'Save changes' : 'Log spending'}</Button>
            {expense ? <Button variant="danger" icon="delete" disabled={busy} onClick={remove}>Delete</Button> : null}
          </>
        )}
      </form>
    </Sheet>
  );
}
