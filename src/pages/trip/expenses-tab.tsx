import { useState } from 'react';
import { Card } from '../../components/card';
import { ExpenseFormSheet } from '../../components/expense-form';
import { Alert, Button, DataStatus, EmptyState, Icon, SectionHeader } from '../../components/ui';
import { api, errorMessage } from '../../lib/api';
import { formatDate, formatMoney, personName, spentIn } from '../../lib/format';
import { useApi, type ApiState } from '../../lib/hooks';
import type { Balances, Expense, Member, Trip } from '../../lib/types';

type Props = { trip: Trip; canEdit: boolean; me: string; state: ApiState<Expense[]>; members: Member[] };

export function ExpensesTab({ trip, canEdit, me, state, members }: Props) {
  const [editing, setEditing] = useState<Expense | 'new' | null>(null);
  const shared = members.length > 1;
  const balances = useApi<Balances>(shared ? `/trips/${trip.id}/balances` : null);
  const expenses = state.data ?? [];
  const names = new Map(members.map((m) => [m.user_id, m.user_id === me ? 'You' : personName(m.email)]));
  const changed = () => { state.reload(); balances.reload(); };

  const totals = new Map<string, number>();
  expenses.filter((e) => !e.is_settlement).forEach((e) => totals.set(e.category, (totals.get(e.category) ?? 0) + (e.amount_in_base ?? e.amount)));
  const sorted = [...expenses].sort((a, b) => b.expense_date.localeCompare(a.expense_date));

  return (
    <div className="stack">
      <p className="small muted">
        Log what you spend on the go: coffee, taxis, souvenirs. Prices in your plan already count as planned, so you don’t need to add them here.
        {shared ? ' Split costs with your travel companions and see who owes whom.' : ''}
      </p>
      {canEdit ? <Button icon="add" onClick={() => setEditing('new')}>Log spending</Button> : null}
      <DataStatus loading={state.loading && !state.data} error={state.error} onRetry={state.reload} />

      {shared && balances.data && spentIn(expenses) > 0 ? <BalancesCard trip={trip} me={me} balances={balances.data} onSettled={changed} /> : null}

      {totals.size > 0 ? (
        <div className="tiles">
          {[...totals].sort((a, b) => b[1] - a[1]).map(([category, total]) => (
            <div key={category} className="tile">
              <div className="small muted capitalize">{category}</div>
              <div className="small-bold">{formatMoney(total, trip.currency)}</div>
            </div>
          ))}
        </div>
      ) : null}

      {sorted.length > 0 ? (
        <Card style={{ gap: 0, paddingBlock: 8 }}>
          {sorted.map((expense) => {
            const foreign = expense.currency && expense.currency !== trip.currency;
            const payer = names.get(expense.paid_by ?? expense.user_id);
            return (
              <button key={expense.id} type="button" className="list-row" onClick={() => setEditing(expense)}>
                {expense.is_settlement ? <div className="circle-icon"><Icon name="swap_horiz" size={20} /></div> : null}
                <div className="flex">
                  <div className="list-title">
                    {expense.is_settlement ? `${payer ?? 'Someone'} paid ${names.get(expense.shares[0]?.user_id) ?? 'someone'} back` : expense.title}
                  </div>
                  <div className="small muted">
                    <span className="capitalize">{expense.is_settlement ? 'Payback' : expense.category}</span>
                    {' · '}{formatDate(expense.expense_date, { day: 'numeric', month: 'short' })}
                    {shared && !expense.is_settlement && payer ? ` · paid by ${payer}` : ''}
                    {shared && expense.shares.length > 1 ? ` · split ${expense.shares.length} ways` : ''}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="small-bold">{formatMoney(expense.amount, expense.currency ?? trip.currency)}</div>
                  {foreign && expense.amount_in_base != null ? <div className="small muted">≈ {formatMoney(expense.amount_in_base, trip.currency)}</div> : null}
                </div>
              </button>
            );
          })}
        </Card>
      ) : state.data ? (
        <EmptyState icon="account_balance_wallet" title="Nothing spent yet"
          description="Everything you log here is added to your planned costs, so you always see what’s left of your budget." />
      ) : null}

      {editing ? (
        <ExpenseFormSheet trip={trip} members={members.length ? members : [{ user_id: me, email: null, role: 'owner', joined_at: '' }]} me={me}
          expense={editing === 'new' ? undefined : editing} readOnly={!canEdit || (editing !== 'new' && editing.is_settlement)}
          onClose={() => setEditing(null)} onChanged={changed} />
      ) : null}
    </div>
  );
}

/** Who paid what, each person's balance and the fewest paybacks that settle everything. */
function BalancesCard({ trip, me, balances, onSettled }: { trip: Trip; me: string; balances: Balances; onSettled: () => void }) {
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const name = (id: string, email: string | null) => (id === me ? 'You' : personName(email));

  async function settle(index: number) {
    const payment = balances.settle_up[index];
    if (!window.confirm(`Record that ${name(payment.from_user_id, payment.from_email)} paid ${name(payment.to_user_id, payment.to_email)} ${formatMoney(payment.amount, balances.currency)}?`)) return;
    setBusy(index);
    setError(null);
    try {
      await api(`/trips/${trip.id}/settlements`, { method: 'POST', body: { from_user_id: payment.from_user_id, to_user_id: payment.to_user_id, amount: payment.amount } });
      onSettled();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="stack">
      <SectionHeader title="Balances" detail={`${formatMoney(balances.total_spent, balances.currency)} spent together`} />
      <Card style={{ gap: 0, paddingBlock: 8 }}>
        {balances.members.map((member) => (
          <div key={member.user_id} className="list-row">
            <div className="flex">
              <div className="bold">{name(member.user_id, member.email)}</div>
              <div className="small muted">paid {formatMoney(member.paid, balances.currency)} · share {formatMoney(member.share, balances.currency)}</div>
            </div>
            <span className={`small-bold ${member.balance > 0 ? 'amount-pos' : member.balance < 0 ? 'danger-text' : 'muted'}`}>
              {member.balance > 0 ? `gets back ${formatMoney(member.balance, balances.currency)}`
                : member.balance < 0 ? `owes ${formatMoney(-member.balance, balances.currency)}` : 'settled'}
            </span>
          </div>
        ))}
      </Card>
      {balances.settle_up.length > 0 ? (
        <Card>
          <span className="small-bold">To settle up</span>
          {balances.settle_up.map((payment, index) => (
            <div key={`${payment.from_user_id}-${payment.to_user_id}`} className="between">
              <span>
                <strong>{name(payment.from_user_id, payment.from_email)}</strong> → <strong>{name(payment.to_user_id, payment.to_email)}</strong>{' '}
                {formatMoney(payment.amount, balances.currency)}
              </span>
              <Button small variant="secondary" loading={busy === index} disabled={busy !== null} onClick={() => settle(index)}>Mark as paid</Button>
            </div>
          ))}
          <Alert error>{error}</Alert>
        </Card>
      ) : (
        <p className="small muted" style={{ textAlign: 'center' }}><Icon name="check_circle" size={16} /> Everyone is settled up.</p>
      )}
    </section>
  );
}
