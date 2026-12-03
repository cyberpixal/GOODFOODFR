import React, { useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Eye,
  Mail,
  MessageSquare,
  Minus,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Star,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useGoodFood } from '../store/GoodFoodContext';
import { formatProofSummary, rm, triageSupportEmail } from '../store/logic';
import {
  DELIVERY_STATUSES,
  ROLE_NAMES,
  TICKET_STATUSES,
  type Delivery,
  type DeliveryStatus,
  type RoleId,
  type TicketStatus,
} from '../store/types';
import { ProofViewerModal } from './ProofOfDeliveryModal';

export const ManagerOverviewView: React.FC = () => {
  const { orders, users, menu, inventory, deliveries, assignRider, setDeliveryStatus } =
    useGoodFood();
  const [proofViewerDelivery, setProofViewerDelivery] = useState<Delivery | null>(null);

  const totalSales = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((s, o) => s + o.total, 0);
  const lowStockCount = inventory.filter((i) => i.stock <= i.reorderAt).length;
  const riders = users.filter((u) => u.roleId === 3 && u.status === 'Active');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total Sales', value: rm(totalSales) },
          { label: 'Total Orders', value: String(orders.length) },
          { label: 'Available Dishes', value: String(menu.filter((m) => m.available).length) },
          { label: 'Low Stock Alerts', value: String(lowStockCount) },
        ].map((st) => (
          <div
            key={st.label}
            className="p-4 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A]"
          >
            <div className="text-2xl font-extrabold font-mono text-[#071C46] dark:text-white">
              {st.value}
            </div>
            <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">{st.label}</div>
          </div>
        ))}
      </div>

      {/* Dispatch & Rider Assignment */}
      <div className="space-y-3">
        <h2 className="text-lg font-extrabold text-[#071C46] dark:text-white">
          Rider & Order Dispatch
        </h2>
        {deliveries.map((d) => {
          const order = orders.find((o) => o.id === d.orderId);
          const hasProof = Boolean(d.pickupPhotoUrl || d.dropoffPhotoUrl);
          return (
            <div
              key={d.id}
              className="p-4 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <div className="text-sm font-extrabold">
                  Delivery #{d.id} · Order #{d.orderId} ({order?.status ?? 'Pending'})
                </div>
                <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
                  {order?.address ?? '-'} · {rm(order?.total ?? 0)}
                </div>
                <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA] mt-0.5">
                  {formatProofSummary(d)}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {hasProof && (
                  <button
                    type="button"
                    onClick={() => setProofViewerDelivery(d)}
                    aria-label={`View proof for Delivery #${d.id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] hover:border-[#F5297F] text-xs font-bold cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#F5297F]" />
                    <span>View Proof</span>
                  </button>
                )}
                <select
                  aria-label={`Assign rider for order #${d.orderId}`}
                  value={d.riderUserId}
                  onChange={(e) => assignRider(d.orderId, Number(e.target.value))}
                  className="px-3 py-1.5 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs font-bold"
                >
                  {riders.map((r) => (
                    <option key={r.id} value={r.id}>
                      Rider: {r.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label={`Delivery #${d.id} status`}
                  value={d.status}
                  onChange={(e) => setDeliveryStatus(d.id, e.target.value as DeliveryStatus)}
                  className="px-3 py-1.5 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs font-bold"
                >
                  {DELIVERY_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          );
        })}
      </div>

      {proofViewerDelivery && (
        <ProofViewerModal
          delivery={proofViewerDelivery}
          riderName={users.find((u) => u.id === proofViewerDelivery.riderUserId)?.name}
          orderAddress={orders.find((o) => o.id === proofViewerDelivery.orderId)?.address}
          onClose={() => setProofViewerDelivery(null)}
        />
      )}
    </div>
  );
};

export const StaffAndInventoryView: React.FC = () => {
  const {
    users,
    hireStaff,
    toggleUserStatus,
    deleteUser,
    inventory,
    adjustInventory,
    addInventoryItem,
    me,
  } = useGoodFood();

  const [showHire, setShowHire] = useState(false);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [roleId, setRoleId] = useState<RoleId>(3);
  const [password, setPassword] = useState('123456');
  const [hireError, setHireError] = useState('');

  const [invName, setInvName] = useState('');
  const [invUnit, setInvUnit] = useState('kg');
  const [invStock, setInvStock] = useState('20');

  const staffList = users.filter((u) => u.roleId !== 1);

  const handleHire = (e: React.FormEvent) => {
    e.preventDefault();
    const err = hireStaff({ name, username, phone, email, roleId, password });
    if (err) {
      setHireError(err);
      return;
    }
    setShowHire(false);
    setName('');
    setUsername('');
    setPhone('');
    setEmail('');
    setHireError('');
  };

  return (
    <div className="space-y-8">
      {/* Staff Hire / Fire */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-[#071C46] dark:text-white">
              Staff Roster (Hire / Suspend / Remove)
            </h2>
            <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
              Manage Restaurant, Rider, Support, and Operations team accounts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowHire(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Hire Staff</span>
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          {staffList.map((u) => {
            const isSelf = u.id === me?.id;
            return (
              <div
                key={u.id}
                className="p-4 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#FAE3EB] dark:bg-[#262632] flex items-center justify-center text-lg shrink-0">
                    {u.emoji}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold truncate">{u.name}</div>
                    <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA] truncate">
                      @{u.username} · {ROLE_NAMES[u.roleId]}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={isSelf}
                    onClick={() => toggleUserStatus(u.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer disabled:opacity-40 ${
                      u.status === 'Active'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                        : 'bg-[#F5297F]/15 text-[#F5297F]'
                    }`}
                  >
                    {u.status}
                  </button>
                  {!isSelf && u.roleId !== 4 && (
                    <button
                      type="button"
                      onClick={() => deleteUser(u.id)}
                      aria-label={`Fire ${u.name}`}
                      className="p-1.5 rounded-lg text-[#5D6581] hover:text-[#F5297F] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Inventory Stock Tracker */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Boxes className="w-5 h-5 text-[#F5297F]" />
          <h2 className="text-lg font-extrabold text-[#071C46] dark:text-white">
            Kitchen Inventory & Restock Controls
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {inventory.map((item) => {
            const low = item.stock <= item.reorderAt;
            return (
              <div
                key={item.id}
                className="p-4 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-extrabold">{item.name}</div>
                    <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
                      {item.category} · Reorder at {item.reorderAt} {item.unit}
                    </div>
                  </div>
                  {low && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#F5297F]">
                      <AlertTriangle className="w-3.5 h-3.5" /> Low
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div className="text-xl font-extrabold font-mono">
                    {item.stock} <span className="text-xs font-normal">{item.unit}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Decrease ${item.name} stock`}
                      onClick={() => adjustInventory(item.id, -1)}
                      className="w-8 h-8 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Restock ${item.name}`}
                      onClick={() => adjustInventory(item.id, 5)}
                      className="px-3 h-8 rounded-full bg-[#071C46] dark:bg-[#F5297F] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> 5
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick Add Inventory Row */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!invName.trim()) return;
            addInventoryItem({
              name: invName.trim(),
              unit: invUnit.trim() || 'pcs',
              stock: Number(invStock) || 10,
              reorderAt: 5,
              category: 'Supplies',
            });
            setInvName('');
          }}
          className="p-4 rounded-3xl bg-[#FAE3EB]/45 dark:bg-[#1C1C24] border border-[#FABFD7]/60 dark:border-[#2D2D3A] flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            value={invName}
            onChange={(e) => setInvName(e.target.value)}
            placeholder="New stock item (e.g. Pandan Leaves)"
            className="flex-1 min-w-[180px] px-3.5 py-2 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs"
          />
          <input
            type="text"
            value={invUnit}
            onChange={(e) => setInvUnit(e.target.value)}
            placeholder="Unit"
            className="w-20 px-3 py-2 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs"
          />
          <input
            type="number"
            value={invStock}
            onChange={(e) => setInvStock(e.target.value)}
            placeholder="Qty"
            className="w-20 px-3 py-2 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs font-mono"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
          >
            Add Stock Item
          </button>
        </form>
      </section>

      {showHire && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Hire Staff Member"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleHire}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] p-6 space-y-3"
          >
            <h2 className="text-lg font-extrabold">Hire New Staff Member</h2>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              required
              className="w-full px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username"
                required
                className="px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
              />
              <select
                aria-label="Staff Role"
                value={roleId}
                onChange={(e) => setRoleId(Number(e.target.value) as RoleId)}
                className="px-3 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
              >
                <option value={2}>Restaurant</option>
                <option value={3}>Delivery Rider</option>
                <option value={6}>Support Staff</option>
                <option value={5}>Manager</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone"
                className="px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Temp Password"
                className="px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
              />
            </div>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Work Email"
              className="w-full px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
            />
            {hireError && <p className="text-xs font-bold text-[#F5297F]">{hireError}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowHire(false)}
                className="px-4 py-2 text-xs font-bold text-[#5D6581] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
              >
                Create Staff Account
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const PaymentsLedgerView: React.FC = () => {
  const { payments, settlePayment, refundPayment } = useGoodFood();
  const totalPaid = payments
    .filter((p) => p.status === 'Paid')
    .reduce((s, p) => s + p.amount, 0);
  const totalPending = payments
    .filter((p) => p.status === 'Pending')
    .reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <div className="p-4 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A]">
          <div className="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
            {rm(totalPaid)}
          </div>
          <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">Settled Revenue</div>
        </div>
        <div className="p-4 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A]">
          <div className="text-2xl font-extrabold font-mono text-[#F5297F]">
            {rm(totalPending)}
          </div>
          <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">Pending Cash / Collection</div>
        </div>
      </div>

      <div className="space-y-2.5">
        {payments.map((p) => (
          <div
            key={p.id}
            className="p-4 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] flex flex-wrap items-center justify-between gap-3"
          >
            <div>
              <div className="text-sm font-extrabold">
                Payment #{p.id} · Order #{p.orderId} ·{' '}
                <span className="font-mono text-[#F5297F]">{rm(p.amount)}</span>
              </div>
              <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
                {p.method}
                {p.last4 ? ` •••• ${p.last4}` : ''} · {p.date}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  p.status === 'Paid'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                    : p.status === 'Pending'
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'bg-[#FAE3EB] text-[#F5297F]'
                }`}
              >
                {p.status}
              </span>
              {p.status === 'Pending' && (
                <button
                  type="button"
                  onClick={() => settlePayment(p.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Settle</span>
                </button>
              )}
              {p.status === 'Paid' && (
                <button
                  type="button"
                  onClick={() => refundPayment(p.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#F5297F] text-[#F5297F] text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Refund</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const SupportStaffView: React.FC = () => {
  const {
    tickets,
    setTicketStatus,
    replyTicket,
    inboxEmails,
    triageEmailToTicket,
    feedback,
    menu,
    replyFeedback,
    createTicket,
  } = useGoodFood();
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [fbReplyDrafts, setFbReplyDrafts] = useState<Record<number, string>>({});

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      {/* Ticket Queue + Customer Feedback Queue */}
      <div className="lg:col-span-2 space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#071C46] dark:text-white flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[#F5297F]" />
              <span>Active Support Tickets ({tickets.length})</span>
            </h2>
          </div>

          {tickets.map((t) => (
            <article
              key={t.id}
              className="p-5 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-[#F5297F]">
                    #{t.id} · {t.category} · {t.priority} Priority
                  </div>
                  <h3 className="text-base font-extrabold text-[#071C46] dark:text-white">
                    {t.subject}
                  </h3>
                  <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA] mt-0.5">{t.message}</p>
                </div>
                <select
                  aria-label={`Ticket #${t.id} status`}
                  value={t.status}
                  onChange={(e) => setTicketStatus(t.id, e.target.value as TicketStatus)}
                  className="px-3 py-1.5 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs font-bold"
                >
                  {TICKET_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {t.replies.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {t.replies.map((r) => (
                    <div
                      key={r.id}
                      className="p-3 rounded-2xl bg-[#FAE3EB]/50 dark:bg-[#262632] text-xs"
                    >
                      <div className="font-bold text-[#071C46] dark:text-[#FB9CBE]">
                        {r.author} · {r.role} · {r.time}
                      </div>
                      <p className="mt-0.5">{r.body}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={replyDrafts[t.id] ?? ''}
                  onChange={(e) =>
                    setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                  }
                  placeholder="Write a reply to customer..."
                  className="flex-1 px-4 py-2 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    const body = replyDrafts[t.id] ?? '';
                    if (!body.trim()) return;
                    replyTicket(t.id, body);
                    setReplyDrafts((prev) => ({ ...prev, [t.id]: '' }));
                  }}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Reply</span>
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* Customer Feedback & Constructive Criticism */}
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold text-[#071C46] dark:text-white flex items-center gap-2">
            <Star className="w-5 h-5 text-[#F5297F]" />
            <span>Customer Feedback & Constructive Criticism ({feedback.length})</span>
          </h2>
          {feedback.map((f) => {
            const dish = f.dishId ? menu.find((m) => m.id === f.dishId) : undefined;
            return (
              <article
                key={f.id}
                className="p-4 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-bold text-[#F5297F]">{f.category}</span>
                    <span className="mx-1.5">·</span>
                    <span className="font-bold text-[#071C46] dark:text-white">
                      {f.userEmoji || '😋'} {f.userName}
                    </span>
                    <span className="text-[#5D6581] dark:text-[#A1A1AA] ml-1.5">
                      To {f.target ?? 'Restaurant'}
                      {dish ? ` (${dish.name})` : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#F5297F]">{'★'.repeat(f.rating)}</span>
                    <button
                      type="button"
                      onClick={() =>
                        createTicket(
                          `Feedback Follow-up: ${f.category}`,
                          `${f.userName}: ${f.comment}`,
                          f.category,
                        )
                      }
                      className="text-[11px] font-bold text-[#071C46] dark:text-[#FB9CBE] hover:underline cursor-pointer"
                    >
                      + Create Ticket
                    </button>
                  </div>
                </div>
                <p className="text-xs text-[#071C46] dark:text-[#E2E8F0]">{f.comment}</p>
                {f.restaurantReply && (
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 text-xs text-emerald-800 dark:text-emerald-300">
                    <span className="font-bold">Kitchen:</span> {f.restaurantReply}
                  </div>
                )}
                {f.staffReply && (
                  <div className="p-2.5 rounded-xl bg-[#FAE3EB]/50 dark:bg-[#262632] text-xs">
                    <span className="font-bold">Support Reply:</span> {f.staffReply}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={fbReplyDrafts[f.id] ?? ''}
                    onChange={(e) =>
                      setFbReplyDrafts((prev) => ({ ...prev, [f.id]: e.target.value }))
                    }
                    placeholder="Reply as Support Staff..."
                    aria-label={`Support reply for feedback #${f.id}`}
                    className="flex-1 px-3.5 py-1.5 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const body = fbReplyDrafts[f.id] ?? '';
                      if (!body.trim()) return;
                      replyFeedback(f.id, body);
                      setFbReplyDrafts((prev) => ({ ...prev, [f.id]: '' }));
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-[#071C46] dark:bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
                  >
                    Post Support Reply
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* AI Email & Feedback Triage Automation */}
      <aside className="space-y-3">
        <div className="p-5 rounded-3xl bg-[#071C46] text-white space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FB9CBE]">
            <Sparkles className="w-4 h-4" />
            <span>AI Support Automation</span>
          </div>
          <h3 className="text-base font-extrabold">Incoming Email & Feedback Triage</h3>
          <p className="text-xs text-[#FAE3EB]/80">
            Auto-categorizes priority, drafts a contextual reply, and converts emails into tracked
            support tickets.
          </p>
        </div>

        {inboxEmails.map((em) => {
          const preview = triageSupportEmail(em.subject, em.body);
          return (
            <div
              key={em.id}
              className="p-4 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] space-y-2.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 font-bold text-[#071C46] dark:text-white">
                  <Mail className="w-3.5 h-3.5 text-[#F5297F]" />
                  {em.fromName}
                </span>
                <span className="text-[#5D6581] dark:text-[#A1A1AA]">{em.receivedAt}</span>
              </div>
              <div className="text-xs font-extrabold">{em.subject}</div>
              <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">{em.body}</p>
              <div className="p-2.5 rounded-2xl bg-[#FAE3EB]/50 dark:bg-[#262632] text-[11px] space-y-1">
                <div className="font-bold text-[#F5297F]">
                  Auto-Tag: {preview.category} · {preview.priority} Priority
                </div>
                <div className="text-[#071C46] dark:text-[#E2E8F0]">
                  Draft: “{preview.suggestedReply}”
                </div>
              </div>
              <button
                type="button"
                disabled={em.processed}
                onClick={() => triageEmailToTicket(em.id)}
                className="w-full py-2 rounded-full bg-[#F5297F] disabled:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
              >
                {em.processed ? 'Converted to Ticket ✓' : 'Auto-Triage & Create Ticket'}
              </button>
            </div>
          );
        })}
      </aside>
    </div>
  );
};
