import React, { useEffect, useState } from 'react';
import {
  Boxes,
  ChefHat,
  CreditCard,
  Database,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu as MenuIcon,
  ReceiptText,
  RotateCcw,
  Shield,
  Store,
  Truck,
  User as UserIcon,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useGoodFood } from '../store/GoodFoodContext';
import { rm } from '../store/logic';
import { ROLE_NAMES, type RoleId } from '../store/types';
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
  const { users, me, setUserRole, toggleUserStatus } = useGoodFood();
  return (
    <div className="space-y-3">
      <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
        Guarded RBAC controls: Administrators cannot suspend or demote their own active session.
      </p>
      <div className="space-y-2.5">
        {users.map((u) => {
          const isSelf = u.id === me?.id;
          return (
            <div
              key={u.id}
              className="p-4 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#FAE3EB] dark:bg-[#262632] flex items-center justify-center text-lg">
                  {u.emoji}
                </div>
                <div>
                  <div className="text-sm font-extrabold">
                    {u.name} {isSelf && <span className="text-xs text-[#F5297F]">(You)</span>}
                  </div>
                  <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA] font-mono">
                    @{u.username} · {u.phone}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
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

export const DatabaseInspectorView: React.FC = () => {
  const {
    users,
    restaurants,
    menu,
    orders,
    payments,
    deliveries,
    tickets,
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
    | 'Deliveries'
    | 'Tickets'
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
  const { me, logout, updateProfile, config } = useGoodFood();
  const [page, setPage] = useState('dash');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [headlineDraft, setHeadlineDraft] = useState(me?.headline ?? '');
  const [aboutDraft, setAboutDraft] = useState(me?.about ?? '');

  useEffect(() => {
    setHeadlineDraft(me?.headline ?? '');
    setAboutDraft(me?.about ?? '');
  }, [me?.id, me?.headline, me?.about]);

  if (!me) return null;
  const roleName = ROLE_NAMES[me.roleId];

  const roleNavs: Record<string, DockNavItem[]> = {
    Restaurant: [
      { id: 'dash', label: 'Incoming Orders', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'menu', label: 'Menu CRUD', icon: <UtensilsCrossed className="w-4 h-4" /> },
      { id: 'recipes', label: 'Chef Recipes', icon: <ChefHat className="w-4 h-4" /> },
      { id: 'rest', label: 'My Restaurant', icon: <Store className="w-4 h-4" /> },
      { id: 'profile', label: 'My Profile', icon: <UserIcon className="w-4 h-4" /> },
    ],
    'Delivery Rider': [
      { id: 'dash', label: 'Rider Dispatch', icon: <Truck className="w-4 h-4" /> },
      { id: 'profile', label: 'My Profile', icon: <UserIcon className="w-4 h-4" /> },
    ],
    Manager: [
      { id: 'dash', label: 'Overview & Dispatch', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'staff', label: 'Staff & Inventory', icon: <Boxes className="w-4 h-4" /> },
      { id: 'pays', label: 'Payments Ledger', icon: <CreditCard className="w-4 h-4" /> },
      { id: 'orders', label: 'Orders Queue', icon: <ReceiptText className="w-4 h-4" /> },
      { id: 'menu', label: 'Menu Items', icon: <UtensilsCrossed className="w-4 h-4" /> },
      { id: 'support', label: 'Support Tickets', icon: <LifeBuoy className="w-4 h-4" /> },
      { id: 'profile', label: 'My Profile', icon: <UserIcon className="w-4 h-4" /> },
    ],
    'Support Staff': [
      { id: 'dash', label: 'Ticket & AI Triage', icon: <LifeBuoy className="w-4 h-4" /> },
      { id: 'orders', label: 'Order Lookup', icon: <ReceiptText className="w-4 h-4" /> },
      { id: 'profile', label: 'My Profile', icon: <UserIcon className="w-4 h-4" /> },
    ],
    Administrator: [
      { id: 'dash', label: 'Admin Console', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'users', label: 'Users & RBAC', icon: <Shield className="w-4 h-4" /> },
      { id: 'db', label: 'Database Viewer', icon: <Database className="w-4 h-4" /> },
      { id: 'pays', label: 'Payments Ledger', icon: <CreditCard className="w-4 h-4" /> },
      { id: 'profile', label: 'My Profile', icon: <UserIcon className="w-4 h-4" /> },
    ],
  };

  const navItems = roleNavs[roleName] ?? roleNavs.Manager;
  const activeNav = navItems.some((n) => n.id === page) ? page : 'dash';
  const currentTitle = navItems.find((n) => n.id === activeNav)?.label ?? 'Dashboard';

  const renderMain = () => {
    if (activeNav === 'profile') {
      return (
        <div className="max-w-2xl p-6 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-[#FAE3EB] dark:bg-[#262632] flex items-center justify-center text-3xl">
              {me.emoji}
            </div>
            <div>
              <h2 className="text-xl font-extrabold">{me.name}</h2>
              <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
                {roleName} · @{me.username} · {me.email || me.phone}
              </p>
            </div>
          </div>
          <div className="space-y-3">
            <input
              type="text"
              value={headlineDraft}
              onChange={(e) => setHeadlineDraft(e.target.value)}
              placeholder="Role headline"
              className="w-full px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
            />
            <textarea
              rows={3}
              value={aboutDraft}
              onChange={(e) => setAboutDraft(e.target.value)}
              placeholder="About"
              className="w-full px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
            />
            <button
              type="button"
              onClick={() => updateProfile(me.id, { headline: headlineDraft, about: aboutDraft })}
              className="px-5 py-2.5 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
            >
              Save Profile
            </button>
          </div>
        </div>
      );
    }

    if (roleName === 'Restaurant') {
      if (activeNav === 'menu') return <MenuManagementView />;
      if (activeNav === 'recipes') return <ChefRecipesView />;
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
