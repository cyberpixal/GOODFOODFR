import React, { useState } from 'react';
import {
  Banknote,
  Boxes,
  Bug,
  ChefHat,
  CreditCard,
  Database,
  GraduationCap,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu as MenuIcon,
  MessageSquare,
  Plus,
  ReceiptText,
  RefreshCw,
  RotateCcw,
  Shield,
  Star,
  Store,
  Truck,
  User as UserIcon,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useGoodFood } from '../store/GoodFoodContext';
import { computeCashLogSummary, computeCrashLogSummary, rm } from '../store/logic';
import {
  CASH_LOG_TYPES,
  CRASH_LOG_SEVERITIES,
  ROLE_NAMES,
  type CashLogType,
  type CrashLogSeverity,
  type RoleId,
} from '../store/types';
import { AccountProfileView } from './AccountProfileView';
import { CommunitySpaceView } from './CommunitySpaceView';
import { DayNightSwitch } from './DayNightSwitch';
import { GoodFoodLogo } from './GoodFoodLogo';
import { MagneticSidebarDock, type DockNavItem } from './MagneticDock';
import {
  ManagerOverviewView,
  PaymentsLedgerView,
  StaffAndInventoryView,
  SupportStaffView,
} from './ManagerAndSupportViews';
import {
  ChefRecipesView,
  MenuManagementView,
  RestaurantFeedbackView,
  RestaurantOrdersView,
  RestaurantsView,
} from './RestaurantViews';
import { RiderDashboardView } from './RiderViews';

export const AdminDashboardView: React.FC<{ onGoUsers: () => void; onGoDb: () => void }> = ({
  onGoUsers,
  onGoDb,
}) => {
  const { users, orders, tickets, menu, config, updateConfig } = useGoodFood();
  const totalSales = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((s, o) => s + o.total, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Users', value: String(users.length) },
          { label: 'Customers', value: String(users.filter((u) => u.roleId === 1).length) },
          { label: 'Total Orders', value: String(orders.length) },
          { label: 'Total Sales', value: rm(totalSales) },
          {
            label: 'Open Tickets',
            value: String(tickets.filter((t) => t.status === 'Open').length),
          },
          {
            label: 'Dishes On Sale',
            value: String(menu.filter((m) => m.available).length),
          },
        ].map((s, idx) => (
          <div
            key={s.label}
            className={`p-4 rounded-3xl border ${
              idx === 2
                ? 'bg-[#071C46] text-white border-[#071C46]'
                : 'bg-white dark:bg-[#1C1C24] border-[#FABFD7] dark:border-[#2D2D3A]'
            }`}
          >
            <div className="text-xl font-extrabold font-mono">{s.value}</div>
            <div
              className={`text-xs mt-0.5 ${
                idx === 2 ? 'text-[#FAE3EB]/80' : 'text-[#5D6581] dark:text-[#A1A1AA]'
              }`}
            >
              {s.label}
            </div>
          </div>
        ))}
      </div>

      {/* Platform System Switches */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="p-5 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] space-y-3">
          <div className="flex items-center gap-2 text-base font-extrabold">
            <Shield className="w-5 h-5 text-[#F5297F]" />
            <span>Platform Guarded Controls</span>
          </div>
          {[
            {
              key: 'allowCod' as const,
              label: 'Allow Cash on Delivery at Checkout',
              val: config.allowCod,
            },
            {
              key: 'autoAssignRider' as const,
              label: 'Auto-Assign Active Rider to New Orders',
              val: config.autoAssignRider,
            },
            {
              key: 'maintenanceBanner' as const,
              label: 'Show Scheduled Maintenance Notice',
              val: config.maintenanceBanner,
            },
          ].map((sw) => (
            <label
              key={sw.key}
              className="flex items-center justify-between py-2 border-b last:border-b-0 border-[#FABFD7]/40 dark:border-[#2D2D3A] text-sm cursor-pointer"
            >
              <span>{sw.label}</span>
              <input
                type="checkbox"
                checked={sw.val}
                onChange={(e) => updateConfig({ [sw.key]: e.target.checked })}
                className="accent-[#F5297F] w-4 h-4"
              />
            </label>
          ))}
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold">Recent Members</h3>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onGoUsers}
                className="text-xs font-bold text-[#F5297F] hover:underline cursor-pointer"
              >
                Manage Users
              </button>
              <button
                type="button"
                onClick={onGoDb}
                className="text-xs font-bold text-[#071C46] dark:text-[#FB9CBE] hover:underline cursor-pointer"
              >
                Open Database
              </button>
            </div>
          </div>
          <div className="divide-y divide-[#FABFD7]/40 dark:divide-[#2D2D3A]">
            {users.slice(0, 5).map((u) => (
              <div key={u.id} className="py-2 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="text-base">{u.emoji}</span>
                  <div>
                    <div className="font-bold">{u.name}</div>
                    <div className="text-[#5D6581] dark:text-[#A1A1AA] font-mono">
                      @{u.username}
                    </div>
                  </div>
                </div>
                <span className="font-bold text-[#F5297F]">{ROLE_NAMES[u.roleId]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const AdminUsersView: React.FC = () => {
  const { users, me, setUserRole, toggleUserStatus, adminSetStudentStatus } = useGoodFood();
  return (
    <div className="space-y-3">
      <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
        Guarded RBAC controls: Administrators can manage roles, account status, and student
        verification approvals.
      </p>
      <div className="space-y-2.5">
        {users.map((u) => {
          const isSelf = u.id === me?.id;
          const svStatus = u.studentVerification?.status ?? 'Unverified';
          return (
            <div
              key={u.id}
              className="p-4 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#FAE3EB] dark:bg-[#262632] flex items-center justify-center text-lg shrink-0">
                  {u.emoji}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold">
                    <span>{u.name}</span>
                    {isSelf && <span className="text-xs text-[#F5297F]">(You)</span>}
                    {u.membershipTier === 'GOODFOOD+' && (
                      <span className="text-[11px] font-bold text-[#F5297F]">GOODFOOD+</span>
                    )}
                    {u.roleId === 1 && svStatus !== 'Unverified' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        <GraduationCap className="w-3.5 h-3.5" />
                        {svStatus} Student
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA] font-mono truncate">
                    @{u.username} · {u.phone}
                    {u.studentVerification?.university
                      ? ` · ${u.studentVerification.university} (${u.studentVerification.studentId})`
                      : ''}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {u.roleId === 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      adminSetStudentStatus(
                        u.id,
                        svStatus === 'Verified' ? 'Unverified' : 'Verified',
                      )
                    }
                    className="px-3 py-1.5 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] hover:border-[#F5297F] text-xs font-bold cursor-pointer"
                  >
                    {svStatus === 'Verified' ? 'Revoke Student' : 'Verify Student'}
                  </button>
                )}
                <select
                  aria-label={`Role for ${u.name}`}
                  disabled={isSelf}
                  value={u.roleId}
                  onChange={(e) => setUserRole(u.id, Number(e.target.value) as RoleId)}
                  className="px-3 py-1.5 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs font-bold disabled:opacity-50"
                >
                  {Object.entries(ROLE_NAMES).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={isSelf}
                  onClick={() => toggleUserStatus(u.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer disabled:opacity-50 ${
                    u.status === 'Active'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      : 'bg-[#F5297F]/15 text-[#F5297F]'
                  }`}
                >
                  {u.status}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const AdminCashLogsView: React.FC = () => {
  const { cashLogs, payments, users, addCashLog } = useGoodFood();
  const [filterType, setFilterType] = useState<'All' | CashLogType>('All');
  const [logType, setLogType] = useState<CashLogType>('Rider Settlement');
  const [amountInput, setAmountInput] = useState('');
  const [riderNameInput, setRiderNameInput] = useState(
    users.find((u) => u.roleId === 3)?.name ?? 'Syed Basim Ali',
  );
  const [orderIdInput, setOrderIdInput] = useState('');
  const [noteInput, setNoteInput] = useState('');

  const summary = computeCashLogSummary(cashLogs, payments);
  const visibleLogs =
    filterType === 'All' ? cashLogs : cashLogs.filter((c) => c.type === filterType);

  const handleRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number.parseFloat(amountInput);
    if (Number.isNaN(num) || num === 0 || !noteInput.trim()) return;
    addCashLog({
      type: logType,
      amount: num,
      note: noteInput,
      riderName: riderNameInput || undefined,
      orderId: orderIdInput ? Number(orderIdInput) : undefined,
    });
    setAmountInput('');
    setOrderIdInput('');
    setNoteInput('');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: 'Net Cash Balance', value: rm(summary.netCashBalance), accent: true },
          { label: 'COD Collected', value: rm(summary.codCollected) },
          { label: 'Rider Settlements', value: rm(summary.riderSettlements) },
          { label: 'Cash Refunds', value: rm(summary.cashRefunds) },
          { label: 'Pending COD Float', value: rm(summary.pendingCod) },
        ].map((card) => (
          <div
            key={card.label}
            className={`p-4 rounded-3xl border ${
              card.accent
                ? 'bg-[#071C46] text-white border-[#071C46]'
                : 'bg-white dark:bg-[#1C1C24] border-[#FABFD7] dark:border-[#2D2D3A]'
            }`}
          >
            <div className="text-xl font-extrabold font-mono">{card.value}</div>
            <div
              className={`text-xs mt-0.5 ${
                card.accent ? 'text-[#FAE3EB]/80' : 'text-[#5D6581] dark:text-[#A1A1AA]'
              }`}
            >
              {card.label}
            </div>
          </div>
        ))}
      </div>

      {/* Record Manual Cash Log / Rider Settlement */}
      <form
        onSubmit={handleRecord}
        className="p-5 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] space-y-3"
      >
        <div className="flex items-center gap-2 text-sm font-extrabold text-[#071C46] dark:text-white">
          <Banknote className="w-4 h-4 text-[#F5297F]" />
          <span>Record Cash Entry / Rider Settlement</span>
        </div>
        <div className="grid sm:grid-cols-4 gap-2.5">
          <select
            aria-label="Cash log type"
            value={logType}
            onChange={(e) => setLogType(e.target.value as CashLogType)}
            className="px-3.5 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs font-bold"
          >
            {CASH_LOG_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <input
            type="number"
            step="0.01"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            placeholder="Amount (RM)"
            aria-label="Cash amount in RM"
            required
            className="px-3.5 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs font-mono"
          />
          <input
            type="text"
            value={riderNameInput}
            onChange={(e) => setRiderNameInput(e.target.value)}
            placeholder="Rider Name (optional)"
            aria-label="Rider name"
            className="px-3.5 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs"
          />
          <input
            type="number"
            value={orderIdInput}
            onChange={(e) => setOrderIdInput(e.target.value)}
            placeholder="Order # (optional)"
            aria-label="Order ID"
            className="px-3.5 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs font-mono"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="Audit note (e.g. Evening cash drawer handover & float reconciliation)"
            aria-label="Cash log audit note"
            required
            className="flex-1 min-w-[220px] px-4 py-2 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Record Log</span>
          </button>
        </div>
      </form>

      {/* Filter & Ledger Table */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(['All', ...CASH_LOG_TYPES] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                filterType === t
                  ? 'bg-[#071C46] text-white dark:bg-[#F5297F]'
                  : 'bg-[#FAE3EB]/70 dark:bg-[#1C1C24] border border-[#FABFD7]/50 dark:border-[#2D2D3A]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#FABFD7]/60 dark:border-[#2D2D3A] bg-[#FAE3EB]/40 dark:bg-[#262632]">
              <tr>
                <th className="px-4 py-3 font-extrabold uppercase">ID</th>
                <th className="px-4 py-3 font-extrabold uppercase">Type</th>
                <th className="px-4 py-3 font-extrabold uppercase">Amount</th>
                <th className="px-4 py-3 font-extrabold uppercase">Rider / Order</th>
                <th className="px-4 py-3 font-extrabold uppercase">Actor</th>
                <th className="px-4 py-3 font-extrabold uppercase">Audit Note</th>
                <th className="px-4 py-3 font-extrabold uppercase">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FABFD7]/40 dark:divide-[#2D2D3A]">
              {visibleLogs.map((log) => (
                <tr key={log.id} className="hover:bg-[#FAE3EB]/25 dark:hover:bg-[#262632]/60">
                  <td className="px-4 py-3 font-mono font-bold">#{log.id}</td>
                  <td className="px-4 py-3 font-bold">{log.type}</td>
                  <td
                    className={`px-4 py-3 font-mono font-extrabold whitespace-nowrap ${
                      log.amount >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-[#F5297F]'
                    }`}
                  >
                    {log.amount >= 0 ? `+${rm(log.amount)}` : rm(log.amount)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {log.riderName || '-'}
                    {log.orderId ? ` · #${log.orderId}` : ''}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{log.actorName}</td>
                  <td className="px-4 py-3 max-w-xs">{log.note}</td>
                  <td className="px-4 py-3 font-mono whitespace-nowrap text-[#5D6581] dark:text-[#A1A1AA]">
                    {log.date} · {log.time}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const AdminCrashLogsView: React.FC = () => {
  const {
    crashLogs,
    logDatabaseCrash,
    updateCrashLogStatus,
    clearResolvedCrashLogs,
    runDatabaseDiagnostic,
  } = useGoodFood();

  const [severityFilter, setSeverityFilter] = useState<'All' | CrashLogSeverity>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Open' | 'Investigating' | 'Resolved'>('All');
  const [expandedId, setExpandedId] = useState<number | null>(crashLogs[0]?.id ?? null);
  const [noteDrafts, setNoteDrafts] = useState<Record<number, string>>({});

  const summary = computeCrashLogSummary(crashLogs);
  const visible = crashLogs.filter(
    (c) =>
      (severityFilter === 'All' || c.severity === severityFilter) &&
      (statusFilter === 'All' || c.status === statusFilter),
  );

  const severityTone: Record<CrashLogSeverity, string> = {
    Critical: 'bg-[#F5297F]/15 text-[#F5297F]',
    Error: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    Warning: 'bg-[#071C46]/10 text-[#071C46] dark:bg-white/10 dark:text-[#FB9CBE]',
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Incidents', value: String(summary.total) },
          { label: 'Open Crashes', value: String(summary.open), accent: summary.open > 0 },
          { label: 'Critical Open', value: String(summary.criticalOpen) },
          { label: 'Resolved', value: String(summary.resolved) },
          { label: 'Last Incident', value: summary.lastIncident },
        ].map((card) => (
          <div
            key={card.label}
            className={`p-4 rounded-3xl border ${
              card.accent
                ? 'bg-[#071C46] text-white border-[#071C46]'
                : 'bg-white dark:bg-[#1C1C24] border-[#FABFD7] dark:border-[#2D2D3A]'
            }`}
          >
            <div className="text-lg font-extrabold font-mono truncate">{card.value}</div>
            <div
              className={`text-xs mt-0.5 ${
                card.accent ? 'text-[#FAE3EB]/80' : 'text-[#5D6581] dark:text-[#A1A1AA]'
              }`}
            >
              {card.label}
            </div>
          </div>
        ))}
      </div>

      {/* Diagnostic Controls */}
      <div className="p-5 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#071C46] dark:text-white">
            <Bug className="w-4 h-4 text-[#F5297F]" />
            <span>Database Diagnostics & Crash Trace Capture</span>
          </div>
          <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
            Scans Orders, Payments, Deliveries, and Menu foreign keys plus runtime exceptions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => runDatabaseDiagnostic()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#071C46] dark:bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Run DB Integrity Scan</span>
          </button>
          <button
            type="button"
            onClick={() =>
              logDatabaseCrash({
                code: 'TX_DEADLOCK_RETRY',
                severity: 'Error',
                table: 'Orders',
                operation: 'UPDATE_ORDER_LINE_LOCK',
                message:
                  'Simulated lock contention detected on Orders row during high-volume dinner surge.',
              })
            }
            className="px-4 py-2 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] hover:border-[#F5297F] text-xs font-bold cursor-pointer"
          >
            Capture Test Trace
          </button>
          <button
            type="button"
            onClick={clearResolvedCrashLogs}
            className="px-4 py-2 rounded-full border border-[#F5297F]/60 text-[#F5297F] text-xs font-bold cursor-pointer"
          >
            Clear Resolved
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(['All', ...CRASH_LOG_SEVERITIES] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSeverityFilter(s)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                severityFilter === s
                  ? 'bg-[#071C46] text-white dark:bg-[#F5297F]'
                  : 'bg-[#FAE3EB]/70 dark:bg-[#1C1C24] border border-[#FABFD7]/50 dark:border-[#2D2D3A]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['All', 'Open', 'Investigating', 'Resolved'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#F5297F] text-white'
                  : 'bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/60 dark:border-[#2D2D3A]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Crash Logs List */}
      <div className="space-y-3">
        {visible.length === 0 ? (
          <div className="p-8 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] text-center text-sm text-[#5D6581] dark:text-[#A1A1AA]">
            No database crash incidents match these filters.
          </div>
        ) : (
          visible.map((c) => {
            const expanded = expandedId === c.id;
            return (
              <div
                key={c.id}
                className="p-5 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-[#F5297F]">
                        #{c.id} · {c.code}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${severityTone[c.severity]}`}
                      >
                        {c.severity}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FAE3EB]/70 dark:bg-[#262632] text-[11px] font-bold">
                        Table: {c.table}
                      </span>
                      <span className="text-[11px] font-mono text-[#5D6581] dark:text-[#A1A1AA]">
                        {c.operation}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-[#071C46] dark:text-white mt-1.5">
                      {c.message}
                    </p>
                    <div className="text-[11px] font-mono text-[#5D6581] dark:text-[#A1A1AA] mt-0.5">
                      {c.date} · {c.timestamp}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold ${
                        c.status === 'Resolved'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                          : c.status === 'Investigating'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'bg-[#F5297F]/15 text-[#F5297F]'
                      }`}
                    >
                      {c.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : c.id)}
                      className="text-xs font-bold text-[#071C46] dark:text-[#FB9CBE] hover:underline cursor-pointer"
                    >
                      {expanded ? 'Hide Trace' : 'Inspect Trace'}
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="space-y-3 pt-2 border-t border-[#FABFD7]/40 dark:border-[#2D2D3A]">
                    <pre className="p-3.5 rounded-2xl bg-[#071C46] text-[#FAE3EB] text-[11px] font-mono overflow-x-auto leading-relaxed">
                      {c.stackSummary}
                    </pre>

                    {c.resolutionNote && (
                      <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 text-xs">
                        <span className="font-bold">Resolution ({c.resolvedBy}):</span>{' '}
                        {c.resolutionNote}
                      </div>
                    )}

                    {c.status !== 'Resolved' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={noteDrafts[c.id] ?? ''}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                          }
                          placeholder="Resolution note (e.g. Index rebuilt / retry succeeded)..."
                          aria-label={`Resolution note for crash #${c.id}`}
                          className="flex-1 min-w-[200px] px-4 py-2 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs"
                        />
                        {c.status === 'Open' && (
                          <button
                            type="button"
                            onClick={() => updateCrashLogStatus(c.id, 'Investigating')}
                            className="px-3.5 py-2 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] text-xs font-bold cursor-pointer"
                          >
                            Investigate
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            updateCrashLogStatus(
                              c.id,
                              'Resolved',
                              noteDrafts[c.id] || 'Verified recovered by Administrator.',
                            );
                            setNoteDrafts((prev) => ({ ...prev, [c.id]: '' }));
                          }}
                          className="px-4 py-2 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
                        >
                          Resolve Incident
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export const DatabaseInspectorView: React.FC = () => {
  const {
    users,
    restaurants,
    menu,
    orders,
    payments,
    cashLogs,
    crashLogs,
    deliveries,
    tickets,
    feedback,
    communityPosts,
    inventory,
    recipes,
    resetDemoData,
  } = useGoodFood();

  const [table, setTable] = useState<
    | 'Users'
    | 'Restaurants'
    | 'Menu'
    | 'Orders'
    | 'Payments'
    | 'CashLogs'
    | 'CrashLogs'
    | 'Deliveries'
    | 'Tickets'
    | 'Feedback'
    | 'Community'
    | 'Inventory'
    | 'Recipes'
  >('Orders');
  const [confirmReset, setConfirmReset] = useState(false);

  const tables = {
    Users: users.map((u) => ({
      id: u.id,
      name: u.name,
      username: u.username,
      role: ROLE_NAMES[u.roleId],
      member: u.membershipTier ?? 'None',
      student: u.studentVerification?.status ?? 'Unverified',
      status: u.status,
    })),
    Restaurants: restaurants.map((r) => ({
      id: r.id,
      name: r.name,
      cuisine: r.cuisine,
      area: r.area,
      status: r.status,
    })),
    Menu: menu.map((m) => ({
      id: m.id,
      name: m.name,
      category: m.category,
      dietary: m.dietary,
      price: rm(m.price),
      available: String(m.available),
    })),
    Orders: orders.map((o) => ({
      id: o.id,
      customerId: o.customerId,
      mode: o.mode,
      total: rm(o.total),
      status: o.status,
      date: o.date,
    })),
    Payments: payments.map((p) => ({
      id: p.id,
      orderId: p.orderId,
      method: p.method,
      amount: rm(p.amount),
      status: p.status,
    })),
    CashLogs: cashLogs.map((c) => ({
      id: c.id,
      type: c.type,
      amount: rm(c.amount),
      rider: c.riderName || '-',
      actor: c.actorName,
      date: c.date,
    })),
    CrashLogs: crashLogs.map((c) => ({
      id: c.id,
      code: c.code,
      severity: c.severity,
      table: c.table,
      status: c.status,
      time: `${c.date} ${c.timestamp}`,
    })),
    Deliveries: deliveries.map((d) => ({
      id: d.id,
      orderId: d.orderId,
      riderUserId: d.riderUserId,
      status: d.status,
      pickupProof: d.pickupPhotoUrl ? d.pickupPhotoAt || 'Attached' : '-',
      dropoffProof: d.dropoffPhotoUrl ? d.dropoffPhotoAt || 'Attached' : '-',
      done: d.done || '-',
    })),
    Tickets: tickets.map((t) => ({
      id: t.id,
      subject: t.subject,
      priority: t.priority,
      status: t.status,
    })),
    Feedback: feedback.map((f) => ({
      id: f.id,
      user: f.userName,
      category: f.category,
      target: f.target ?? 'Restaurant',
      rating: `${f.rating}/5`,
      actioned: String(Boolean(f.restaurantActioned)),
    })),
    Community: communityPosts.map((c) => ({
      id: c.id,
      author: c.authorName,
      topic: c.topic,
      location: c.locationArea,
      likes: c.likedByUserIds.length,
    })),
    Inventory: inventory.map((i) => ({
      id: i.id,
      name: i.name,
      stock: `${i.stock} ${i.unit}`,
      reorderAt: i.reorderAt,
    })),
    Recipes: recipes.map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      prep: `${r.prepMinutes}m`,
    })),
  };

  const rows = tables[table];
  const cols = rows.length > 0 ? Object.keys(rows[0]) : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(tables) as Array<keyof typeof tables>).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTable(t)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                table === t
                  ? 'bg-[#071C46] text-white dark:bg-[#F5297F]'
                  : 'bg-[#FAE3EB]/70 dark:bg-[#1C1C24] border border-[#FABFD7]/50 dark:border-[#2D2D3A]'
              }`}
            >
              {t} ({tables[t].length})
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#F5297F] text-[#F5297F] text-xs font-bold cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Demo Data</span>
        </button>
      </div>

      <div className="rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#FABFD7]/60 dark:border-[#2D2D3A] bg-[#FAE3EB]/40 dark:bg-[#262632]">
            <tr>
              {cols.map((c) => (
                <th key={c} className="px-4 py-3 font-extrabold uppercase tracking-wider">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#FABFD7]/40 dark:divide-[#2D2D3A]">
            {rows.map((row, idx) => (
              <tr key={idx} className="hover:bg-[#FAE3EB]/25 dark:hover:bg-[#262632]/60">
                {cols.map((c) => (
                  <td key={c} className="px-4 py-2.5 font-mono whitespace-nowrap">
                    {String((row as Record<string, unknown>)[c] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {confirmReset && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reset Demo Data"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] p-6 space-y-4">
            <h2 className="text-lg font-extrabold">Reset Demo Data?</h2>
            <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
              This restores all seeded orders, payments, deliveries, inventory, and tickets back to
              their initial state.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-4 py-2 text-xs font-bold text-[#5D6581] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setConfirmReset(false);
                }}
                className="px-5 py-2 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const AppShell: React.FC = () => {
  const { me, logout, config } = useGoodFood();
  const [page, setPage] = useState('dash');
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (!me) return null;
  const roleName = ROLE_NAMES[me.roleId];

  const roleNavs: Record<string, DockNavItem[]> = {
    Restaurant: [
      { id: 'dash', label: 'Incoming Orders', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'menu', label: 'Menu CRUD', icon: <UtensilsCrossed className="w-4 h-4" /> },
      { id: 'recipes', label: 'Chef Recipes', icon: <ChefHat className="w-4 h-4" /> },
      { id: 'feedback', label: 'Customer Feedback', icon: <Star className="w-4 h-4" /> },
      { id: 'rest', label: 'My Restaurant', icon: <Store className="w-4 h-4" /> },
      { id: 'community', label: 'Community Space', icon: <MessageSquare className="w-4 h-4" /> },
      { id: 'profile', label: 'Account Settings', icon: <UserIcon className="w-4 h-4" /> },
    ],
    'Delivery Rider': [
      { id: 'dash', label: 'Rider Dispatch', icon: <Truck className="w-4 h-4" /> },
      { id: 'community', label: 'Community Space', icon: <MessageSquare className="w-4 h-4" /> },
      { id: 'profile', label: 'Account Settings', icon: <UserIcon className="w-4 h-4" /> },
    ],
    Manager: [
      { id: 'dash', label: 'Overview & Dispatch', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'staff', label: 'Staff & Inventory', icon: <Boxes className="w-4 h-4" /> },
      { id: 'pays', label: 'Payments Ledger', icon: <CreditCard className="w-4 h-4" /> },
      { id: 'orders', label: 'Orders Queue', icon: <ReceiptText className="w-4 h-4" /> },
      { id: 'menu', label: 'Menu Items', icon: <UtensilsCrossed className="w-4 h-4" /> },
      { id: 'support', label: 'Support & Feedback', icon: <LifeBuoy className="w-4 h-4" /> },
      { id: 'community', label: 'Community Space', icon: <MessageSquare className="w-4 h-4" /> },
      { id: 'profile', label: 'Account Settings', icon: <UserIcon className="w-4 h-4" /> },
    ],
    'Support Staff': [
      { id: 'dash', label: 'Tickets & Feedback', icon: <LifeBuoy className="w-4 h-4" /> },
      { id: 'orders', label: 'Order Lookup', icon: <ReceiptText className="w-4 h-4" /> },
      { id: 'community', label: 'Community Space', icon: <MessageSquare className="w-4 h-4" /> },
      { id: 'profile', label: 'Account Settings', icon: <UserIcon className="w-4 h-4" /> },
    ],
    Administrator: [
      { id: 'dash', label: 'Admin Console', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'cash', label: 'Cash Logs', icon: <Banknote className="w-4 h-4" /> },
      { id: 'crash', label: 'Crash Logs', icon: <Bug className="w-4 h-4" /> },
      { id: 'users', label: 'Users & RBAC', icon: <Shield className="w-4 h-4" /> },
      { id: 'db', label: 'Database Viewer', icon: <Database className="w-4 h-4" /> },
      { id: 'pays', label: 'Payments Ledger', icon: <CreditCard className="w-4 h-4" /> },
      { id: 'community', label: 'Community Space', icon: <MessageSquare className="w-4 h-4" /> },
      { id: 'profile', label: 'Account Settings', icon: <UserIcon className="w-4 h-4" /> },
    ],
  };

  const navItems = roleNavs[roleName] ?? roleNavs.Manager;
  const activeNav = navItems.some((n) => n.id === page) ? page : 'dash';
  const currentTitle = navItems.find((n) => n.id === activeNav)?.label ?? 'Dashboard';

  const renderMain = () => {
    if (activeNav === 'profile') {
      return <AccountProfileView />;
    }
    if (activeNav === 'community') {
      return <CommunitySpaceView />;
    }

    if (roleName === 'Restaurant') {
      if (activeNav === 'menu') return <MenuManagementView />;
      if (activeNav === 'recipes') return <ChefRecipesView />;
      if (activeNav === 'feedback') return <RestaurantFeedbackView />;
      if (activeNav === 'rest') return <RestaurantsView onGoMenu={() => setPage('menu')} />;
      return <RestaurantOrdersView />;
    }

    if (roleName === 'Delivery Rider') {
      return <RiderDashboardView />;
    }

    if (roleName === 'Support Staff') {
      if (activeNav === 'orders') return <RestaurantOrdersView />;
      return <SupportStaffView />;
    }

    if (roleName === 'Manager') {
      if (activeNav === 'staff') return <StaffAndInventoryView />;
      if (activeNav === 'pays') return <PaymentsLedgerView />;
      if (activeNav === 'orders') return <RestaurantOrdersView />;
      if (activeNav === 'menu') return <MenuManagementView />;
      if (activeNav === 'support') return <SupportStaffView />;
      return <ManagerOverviewView />;
    }

    // Administrator
    if (activeNav === 'cash') return <AdminCashLogsView />;
    if (activeNav === 'crash') return <AdminCrashLogsView />;
    if (activeNav === 'users') return <AdminUsersView />;
    if (activeNav === 'db') return <DatabaseInspectorView />;
    if (activeNav === 'pays') return <PaymentsLedgerView />;
    return (
      <AdminDashboardView
        onGoUsers={() => setPage('users')}
        onGoDb={() => setPage('db')}
      />
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full p-4">
      <div className="px-2 pb-5 flex items-center justify-between">
        <GoodFoodLogo size={34} />
      </div>

      <div className="flex-1 overflow-y-auto">
        <MagneticSidebarDock
          items={navItems}
          activeId={activeNav}
          onSelect={(id) => {
            setPage(id);
            setDrawerOpen(false);
          }}
        />
      </div>

      <div className="mt-4 p-3 rounded-3xl bg-[#FAE3EB] dark:bg-[#262632] flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-white dark:bg-[#1C1C24] flex items-center justify-center text-lg shrink-0">
          {me.emoji}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-xs font-extrabold text-[#071C46] dark:text-white truncate">
            {me.name}
          </div>
          <div className="text-[11px] text-[#5D6581] dark:text-[#A1A1AA] truncate">
            {roleName}
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          aria-label="Log out"
          title="Log out"
          className="p-2 rounded-full hover:bg-white/60 dark:hover:bg-white/10 text-[#071C46] dark:text-white cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FEFDFD] dark:bg-[#121216] text-[#071C46] dark:text-[#F8FAFC] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[275px] shrink-0 p-3">
        <div className="sticky top-3 h-[calc(100vh-24px)] rounded-[28px] bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A]">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 w-72 h-full bg-white dark:bg-[#1C1C24] border-r border-[#FABFD7] dark:border-[#2D2D3A]">
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setDrawerOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-full text-[#5D6581]"
            >
              <X className="w-4 h-4" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-[#FEFDFD]/95 dark:bg-[#121216]/95 border-b border-[#FABFD7]/50 dark:border-[#2D2D3A] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl border border-[#FABFD7] dark:border-[#2D2D3A]"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <h1 className="text-lg sm:text-xl font-extrabold text-[#071C46] dark:text-white truncate">
              {currentTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <DayNightSwitch />
            <button
              type="button"
              onClick={logout}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] text-xs font-bold hover:border-[#F5297F] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Switch Role</span>
            </button>
          </div>
        </header>

        {config.maintenanceBanner && (
          <div className="bg-[#F5297F] text-white text-xs font-bold px-6 py-2 text-center">
            Scheduled Maintenance Notice active (toggled by Administrator).
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto">{renderMain()}</main>
      </div>
    </div>
  );
};
