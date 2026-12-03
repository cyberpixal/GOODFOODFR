import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  calculateQuote,
  detectDatabaseAnomalies,
  hashPasswordDemo,
  isPromoValid,
  nextId,
  nowTimeLabel,
  todayIso,
  triageSupportEmail,
  validateStudentVerificationInput,
} from './logic';
import { createSeedState } from './seed';
import type {
  AppUser,
  CashLogEntry,
  CashLogType,
  CommunityPost,
  CommunityRecipe,
  CommunityTopic,
  CrashLogEntry,
  CrashLogSeverity,
  CrashLogStatus,
  CustomerChatMessage,
  CustomerFeedback,
  Delivery,
  DeliveryHandoffType,
  DeliveryStatus,
  FeedbackCategory,
  FeedbackTarget,
  InventoryItem,
  MembershipPlan,
  MenuItem,
  Order,
  OrderMode,
  OrderStatus,
  Payment,
  PaymentMethod,
  Promo,
  Recipe,
  Restaurant,
  RoleId,
  SimulatedEmail,
  StudentVerificationStatus,
  SystemConfig,
  Ticket,
  TicketStatus,
} from './types';

export interface CartEntry {
  itemId: number;
  qty: number;
  selectedAddonIds: string[];
}

interface GoodFoodContextValue {
  darkMode: boolean;
  toggleDarkMode: () => void;
  setDarkMode: (val: boolean) => void;
  me: AppUser | null;
  users: AppUser[];
  restaurants: Restaurant[];
  menu: MenuItem[];
  promos: Promo[];
  orders: Order[];
  payments: Payment[];
  cashLogs: CashLogEntry[];
  crashLogs: CrashLogEntry[];
  deliveries: Delivery[];
  tickets: Ticket[];
  feedback: CustomerFeedback[];
  communityPosts: CommunityPost[];
  customerChatMessages: CustomerChatMessage[];
  inventory: InventoryItem[];
  recipes: Recipe[];
  inboxEmails: SimulatedEmail[];
  config: SystemConfig;
  riderOnline: boolean;
  setRiderOnline: (v: boolean) => void;
  orderMode: OrderMode;
  setOrderMode: (m: OrderMode) => void;
  promoPrefill: string;
  setPromoPrefill: (c: string) => void;
  cart: Record<number, CartEntry>;
  favourites: Record<number, number[]>;
  toast: string | null;
  showToast: (msg: string) => void;

  // Auth & Profile
  login: (username: string, password: string) => string | null;
  loginAsDemo: (username: string) => void;
  signUp: (params: {
    name: string;
    username: string;
    phone: string;
    password: string;
    roleId: 1 | 3;
    email?: string;
    accountType?: 'Standard' | 'Student';
    university?: string;
    studentEmail?: string;
    studentId?: string;
  }) => string | null;
  logout: () => void;
  updateProfile: (userId: number, patch: Partial<AppUser>) => void;

  // Membership & Student Verification
  subscribeMembership: (plan: MembershipPlan) => void;
  cancelMembership: () => void;
  requestStudentVerification: (params: {
    university: string;
    studentEmail: string;
    studentId: string;
    cardProofName?: string;
  }) => { ok: boolean; error: string; code?: string };
  confirmStudentVerificationCode: (code: string) => { ok: boolean; error: string };
  adminSetStudentStatus: (userId: number, status: StudentVerificationStatus) => void;

  // Cart & Orders
  addToCart: (itemId: number, qty?: number, addonIds?: string[]) => void;
  setCartQty: (itemId: number, qty: number) => void;
  clearCart: () => void;
  toggleFavourite: (itemId: number) => void;
  cartSubtotal: number;
  cartCount: number;
  findPromo: (code: string) => Promo | null;
  quoteOrder: (promoCode: string) => {
    subtotal: number;
    promoDiscount: number;
    memberDiscount: number;
    studentDiscount: number;
    discount: number;
    deliveryFee: number;
    total: number;
  };
  placeOrder: (params: {
    address: string;
    promoCode: string;
    method: PaymentMethod;
    provider?: string;
    last4?: string;
  }) => Order | null;

  // Operations & Cash Logs
  setOrderStatus: (orderId: number, status: OrderStatus) => void;
  setDeliveryStatus: (deliveryId: number, status: DeliveryStatus) => void;
  attachDeliveryPhoto: (
    deliveryId: number,
    stage: 'pickup' | 'dropoff',
    dataUrl: string,
    meta?: { handoff?: DeliveryHandoffType; note?: string },
  ) => void;
  assignRider: (orderId: number, riderUserId: number) => void;
  settlePayment: (paymentId: number) => void;
  refundPayment: (paymentId: number) => void;
  addCashLog: (params: {
    type: CashLogType;
    amount: number;
    note: string;
    orderId?: number;
    riderName?: string;
  }) => void;

  // Menu, Recipes, Restaurants, Inventory
  addMenuItem: (item: Omit<MenuItem, 'id'>) => void;
  updateMenuItem: (id: number, patch: Partial<MenuItem>) => void;
  deleteMenuItem: (id: number) => void;
  updateRestaurant: (id: number, patch: Partial<Restaurant>) => void;
  addRecipe: (recipe: Omit<Recipe, 'id'>) => void;
  deleteRecipe: (id: number) => void;
  adjustInventory: (id: number, delta: number) => void;
  addInventoryItem: (item: Omit<InventoryItem, 'id'>) => void;

  // Users, Staff, Admin
  hireStaff: (params: {
    name: string;
    username: string;
    phone: string;
    email: string;
    roleId: RoleId;
    password: string;
  }) => string | null;
  setUserRole: (userId: number, roleId: RoleId) => void;
  toggleUserStatus: (userId: number) => void;
  deleteUser: (userId: number) => void;
  updateConfig: (patch: Partial<SystemConfig>) => void;
  resetDemoData: () => void;

  // Support, AI Triage & Feedback
  createTicket: (subject: string, message: string, category?: string) => void;
  setTicketStatus: (ticketId: number, status: TicketStatus) => void;
  replyTicket: (ticketId: number, body: string) => void;
  triageEmailToTicket: (emailId: string) => void;
  submitFeedback: (params: {
    rating: number;
    category: FeedbackCategory;
    comment: string;
    orderId?: number;
    dishId?: number;
    restId?: number;
    target?: FeedbackTarget;
  }) => void;
  replyFeedback: (feedbackId: number, reply: string, markActioned?: boolean) => void;

  // Community Space & Live Customer Chat
  createCommunityPost: (params: {
    topic: CommunityTopic;
    locationArea: string;
    dishId?: number;
    title: string;
    body: string;
    recipe?: CommunityRecipe;
  }) => void;
  toggleLikePost: (postId: number) => void;
  replyCommunityPost: (postId: number, body: string) => void;
  sendCustomerChatMessage: (params: {
    text: string;
    recommendedDishId?: number;
    recipeTitle?: string;
    recipeNote?: string;
  }) => void;

  // Database Crash Logs (Administrator)
  logDatabaseCrash: (params: {
    code: string;
    severity: CrashLogSeverity;
    table: string;
    operation: string;
    message: string;
    stackSummary?: string;
  }) => void;
  updateCrashLogStatus: (
    crashId: number,
    status: CrashLogStatus,
    resolutionNote?: string,
  ) => void;
  clearResolvedCrashLogs: () => void;
  runDatabaseDiagnostic: () => number;
}

const GoodFoodContext = createContext<GoodFoodContextValue | null>(null);

export function GoodFoodProvider({ children }: { children: React.ReactNode }) {
  const initialSeed = useMemo(() => createSeedState(), []);
  const [darkMode, setDarkModeState] = useState<boolean>(() => {
    try {
      return localStorage.getItem('goodfood_dark') === 'true';
    } catch {
      return false;
    }
  });

  const [meId, setMeId] = useState<number | null>(null);
  const [users, setUsers] = useState<AppUser[]>(initialSeed.users);
  const [restaurants, setRestaurants] = useState<Restaurant[]>(initialSeed.restaurants);
  const [menu, setMenu] = useState<MenuItem[]>(initialSeed.menu);
  const [promos, setPromos] = useState<Promo[]>(initialSeed.promos);
  const [orders, setOrders] = useState<Order[]>(initialSeed.orders);
  const [payments, setPayments] = useState<Payment[]>(initialSeed.payments);
  const [cashLogs, setCashLogs] = useState<CashLogEntry[]>(initialSeed.cashLogs);
  const [crashLogs, setCrashLogs] = useState<CrashLogEntry[]>(initialSeed.crashLogs);
  const [deliveries, setDeliveries] = useState<Delivery[]>(initialSeed.deliveries);
  const [tickets, setTickets] = useState<Ticket[]>(initialSeed.tickets);
  const [feedback, setFeedback] = useState<CustomerFeedback[]>(initialSeed.feedback);
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>(initialSeed.communityPosts);
  const [customerChatMessages, setCustomerChatMessages] = useState<CustomerChatMessage[]>(
    initialSeed.customerChatMessages,
  );
  const [inventory, setInventory] = useState<InventoryItem[]>(initialSeed.inventory);
  const [recipes, setRecipes] = useState<Recipe[]>(initialSeed.recipes);
  const [inboxEmails, setInboxEmails] = useState<SimulatedEmail[]>(initialSeed.inboxEmails);
  const [config, setConfig] = useState<SystemConfig>(initialSeed.config);

  const [riderOnline, setRiderOnline] = useState(true);
  const [orderMode, setOrderMode] = useState<OrderMode>('Delivery');
  const [promoPrefill, setPromoPrefill] = useState('');
  const [cart, setCart] = useState<Record<number, CartEntry>>({});
  const [favourites, setFavourites] = useState<Record<number, number[]>>({ 6: [1, 3], 7: [7, 15] });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('goodfood_dark', String(darkMode));
    } catch {
      // ignore storage failure
    }
  }, [darkMode]);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const onRuntimeError = (ev: ErrorEvent) => {
      setCrashLogs((prev) => [
        {
          id: nextId(prev),
          code: 'RUNTIME_DB_FAULT',
          severity: 'Error',
          table: 'ClientStore',
          operation: 'WINDOW_ERROR',
          message: ev.message || 'Unhandled client runtime fault.',
          stackSummary: `${ev.filename || 'app'}:${ev.lineno || 0}:${ev.colno || 0}`,
          date: todayIso(),
          timestamp: nowTimeLabel(),
          status: 'Open',
        },
        ...prev,
      ]);
    };
    const onPromiseError = (ev: PromiseRejectionEvent) => {
      const reason =
        ev.reason instanceof Error ? ev.reason.message : String(ev.reason ?? 'Unhandled rejection');
      setCrashLogs((prev) => [
        {
          id: nextId(prev),
          code: 'ASYNC_TX_REJECTION',
          severity: 'Warning',
          table: 'AsyncSync',
          operation: 'PROMISE_REJECTION',
          message: reason.slice(0, 220),
          stackSummary: ev.reason instanceof Error && ev.reason.stack ? ev.reason.stack.slice(0, 260) : reason,
          date: todayIso(),
          timestamp: nowTimeLabel(),
          status: 'Open',
        },
        ...prev,
      ]);
    };
    window.addEventListener('error', onRuntimeError);
    window.addEventListener('unhandledrejection', onPromiseError);
    return () => {
      window.removeEventListener('error', onRuntimeError);
      window.removeEventListener('unhandledrejection', onPromiseError);
    };
  }, []);

  const setDarkMode = (val: boolean) => setDarkModeState(val);
  const toggleDarkMode = () => setDarkModeState((d) => !d);

  const me = useMemo(() => users.find((u) => u.id === meId) ?? null, [users, meId]);

  const login = (username: string, password: string): string | null => {
    const h = hashPasswordDemo(username, password);
    const found = users.find(
      (u) =>
        u.username.toLowerCase() === username.trim().toLowerCase() &&
        u.passwordHash === h &&
        u.status === 'Active',
    );
    if (!found) {
      const suspended = users.find(
        (u) => u.username.toLowerCase() === username.trim().toLowerCase() && u.status === 'Suspended',
      );
      if (suspended) return 'This account is suspended. Contact an Administrator.';
      return 'Invalid username or password. Check both and try again.';
    }
    setMeId(found.id);
    return null;
  };

  const loginAsDemo = (username: string) => {
    const found = users.find((u) => u.username.toLowerCase() === username.toLowerCase());
    if (found) {
      if (found.status !== 'Active') {
        setUsers((prev) => prev.map((u) => (u.id === found.id ? { ...u, status: 'Active' } : u)));
      }
      setMeId(found.id);
      showToast(`Signed in as ${found.name}`);
    }
  };

  const signUp = (params: {
    name: string;
    username: string;
    phone: string;
    password: string;
    roleId: 1 | 3;
    email?: string;
    accountType?: 'Standard' | 'Student';
    university?: string;
    studentEmail?: string;
    studentId?: string;
  }): string | null => {
    const uname = params.username.trim();
    if (!params.name.trim() || !uname) return 'Please enter your full name and username.';
    if (params.phone.trim().length < 7) return 'Please enter a valid mobile number for OTP.';
    if (params.password.length < 6) return 'Password must be at least 6 characters.';
    if (users.some((u) => u.username.toLowerCase() === uname.toLowerCase())) {
      return 'That username is already taken.';
    }

    let studentVerification: AppUser['studentVerification'] = {
      status: 'Unverified',
      university: '',
      studentEmail: '',
      studentId: '',
    };
    if (params.accountType === 'Student' && params.roleId === 1) {
      const check = validateStudentVerificationInput({
        university: params.university ?? '',
        studentEmail: params.studentEmail ?? params.email ?? '',
        studentId: params.studentId ?? '',
      });
      if (!check.ok) return check.error;
      studentVerification = {
        status: 'Pending',
        university: (params.university ?? '').trim(),
        studentEmail: (params.studentEmail ?? params.email ?? '').trim(),
        studentId: (params.studentId ?? '').trim().toUpperCase(),
        pendingCode: String(100000 + Math.floor(Math.random() * 900000)),
      };
    }

    const newUser: AppUser = {
      id: nextId(users),
      name: params.name.trim(),
      username: uname,
      passwordHash: hashPasswordDemo(uname, params.password),
      roleId: params.roleId,
      phone: params.phone.trim(),
      email: params.email?.trim() || params.studentEmail?.trim() || '',
      address: 'Kuala Lumpur',
      status: 'Active',
      headline:
        params.roleId === 3
          ? 'Delivery Rider'
          : params.accountType === 'Student'
            ? `${params.university || 'Campus'} Student`
            : '',
      about: '',
      skills: params.roleId === 3 ? 'City Routing, Express Delivery' : '',
      work: params.roleId === 3 ? 'GOODFOOD Fleet' : params.university ?? '',
      bio: params.roleId === 1 ? 'Exploring GOODFOOD favourites!' : '',
      emoji: params.roleId === 3 ? '🛵' : params.accountType === 'Student' ? '🎓' : '😋',
      color: '#F5297F',
      dietaryPref: 'All',
      accountType: params.roleId === 1 ? params.accountType ?? 'Standard' : 'Standard',
      membershipTier: 'None',
      studentVerification,
    };
    setUsers((prev) => [...prev, newUser]);
    setMeId(newUser.id);
    showToast(
      studentVerification.status === 'Pending'
        ? `Welcome ${newUser.name}! Verify your campus code in Profile/Offers to unlock 10% student savings.`
        : `Welcome to GOODFOOD, ${newUser.name}!`,
    );
    return null;
  };

  const logout = () => {
    setMeId(null);
    setCart({});
  };

  const updateProfile = (userId: number, patch: Partial<AppUser>) => {
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, ...patch } : u)));
    showToast('Account settings updated.');
  };

  const subscribeMembership = (plan: MembershipPlan) => {
    if (!me) return;
    const expires = new Date(
      Date.now() + (plan === 'Annual' ? 365 : 30) * 86400000,
    )
      .toISOString()
      .slice(0, 10);
    setUsers((prev) =>
      prev.map((u) =>
        u.id === me.id
          ? {
              ...u,
              membershipTier: 'GOODFOOD+',
              membershipPlan: plan,
              membershipExpiresAt: expires,
            }
          : u,
      ),
    );
    showToast(`GOODFOOD+ (${plan}) activated! Free delivery & 5% savings unlocked.`);
  };

  const cancelMembership = () => {
    if (!me) return;
    setUsers((prev) =>
      prev.map((u) =>
        u.id === me.id
          ? { ...u, membershipTier: 'None', membershipPlan: undefined, membershipExpiresAt: undefined }
          : u,
      ),
    );
    showToast('GOODFOOD+ membership cancelled.');
  };

  const requestStudentVerification = (params: {
    university: string;
    studentEmail: string;
    studentId: string;
    cardProofName?: string;
  }): { ok: boolean; error: string; code?: string } => {
    if (!me) return { ok: false, error: 'Sign in first.' };
    const check = validateStudentVerificationInput(params);
    if (!check.ok) return { ok: false, error: check.error };
    const code = String(100000 + Math.floor(Math.random() * 900000));
    setUsers((prev) =>
      prev.map((u) =>
        u.id === me.id
          ? {
              ...u,
              accountType: 'Student',
              studentVerification: {
                status: 'Pending',
                university: params.university.trim(),
                studentEmail: params.studentEmail.trim(),
                studentId: params.studentId.trim().toUpperCase(),
                pendingCode: code,
                cardProofName: params.cardProofName?.trim() || u.studentVerification?.cardProofName,
              },
            }
          : u,
      ),
    );
    showToast(`Verification code dispatched to ${params.studentEmail.trim()}.`);
    return { ok: true, error: '', code };
  };

  const confirmStudentVerificationCode = (code: string): { ok: boolean; error: string } => {
    if (!me || !me.studentVerification) {
      return { ok: false, error: 'Submit your university email and Student ID first.' };
    }
    const clean = code.trim();
    const expected = me.studentVerification.pendingCode;
    if (!expected || clean !== expected) {
      return { ok: false, error: `Invalid verification code. Expected ${expected}.` };
    }
    setUsers((prev) =>
      prev.map((u) =>
        u.id === me.id && u.studentVerification
          ? {
              ...u,
              accountType: 'Student',
              studentVerification: {
                ...u.studentVerification,
                status: 'Verified',
                pendingCode: undefined,
                verifiedAt: todayIso(),
              },
            }
          : u,
      ),
    );
    showToast('Student status verified! 10% Student Discount is now active at checkout.');
    return { ok: true, error: '' };
  };

  const adminSetStudentStatus = (userId: number, status: StudentVerificationStatus) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        const current = u.studentVerification ?? {
          status: 'Unverified',
          university: 'Campus Partner',
          studentEmail: u.email,
          studentId: `GF-${u.id}001`,
        };
        return {
          ...u,
          accountType: status === 'Verified' || status === 'Pending' ? 'Student' : 'Standard',
          studentVerification: {
            ...current,
            status,
            verifiedAt: status === 'Verified' ? todayIso() : current.verifiedAt,
          },
        };
      }),
    );
    showToast(`Student verification status set to ${status}.`);
  };

  const addToCart = (itemId: number, qty = 1, addonIds: string[] = []) => {
    setCart((prev) => {
      const existing = prev[itemId];
      const mergedAddons = existing
        ? Array.from(new Set([...existing.selectedAddonIds, ...addonIds]))
        : addonIds;
      return {
        ...prev,
        [itemId]: {
          itemId,
          qty: (existing?.qty ?? 0) + qty,
          selectedAddonIds: mergedAddons,
        },
      };
    });
    const dish = menu.find((m) => m.id === itemId);
    if (dish) showToast(`${dish.name} added to cart.`);
  };

  const setCartQty = (itemId: number, qty: number) => {
    setCart((prev) => {
      if (qty <= 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      const existing = prev[itemId];
      return {
        ...prev,
        [itemId]: {
          itemId,
          qty,
          selectedAddonIds: existing?.selectedAddonIds ?? [],
        },
      };
    });
  };

  const clearCart = () => setCart({});

  const toggleFavourite = (itemId: number) => {
    if (!me) return;
    setFavourites((prev) => {
      const list = prev[me.id] ?? [];
      const next = list.includes(itemId) ? list.filter((id) => id !== itemId) : [...list, itemId];
      return { ...prev, [me.id]: next };
    });
  };

  const cartSubtotal = useMemo(() => {
    let total = 0;
    for (const entry of Object.values(cart)) {
      const item = menu.find((m) => m.id === entry.itemId);
      if (!item) continue;
      const addonsTotal = entry.selectedAddonIds.reduce((sum, aid) => {
        const addon = item.addons.find((a) => a.id === aid);
        return sum + (addon?.price ?? 0);
      }, 0);
      total += (item.price + addonsTotal) * entry.qty;
    }
    return Number(total.toFixed(2));
  }, [cart, menu]);

  const cartCount = useMemo(
    () => Object.values(cart).reduce((sum, entry) => sum + entry.qty, 0),
    [cart],
  );

  const findPromo = (code: string): Promo | null => {
    const clean = code.trim().toUpperCase();
    if (!clean) return null;
    return promos.find((p) => p.code.toUpperCase() === clean && isPromoValid(p)) ?? null;
  };

  const quoteOrder = (promoCode: string) =>
    calculateQuote({
      subtotal: cartSubtotal,
      mode: orderMode,
      promo: findPromo(promoCode),
      isMember: me?.membershipTier === 'GOODFOOD+',
      isVerifiedStudent: me?.studentVerification?.status === 'Verified',
    });

  const placeOrder = (params: {
    address: string;
    promoCode: string;
    method: PaymentMethod;
    provider?: string;
    last4?: string;
  }): Order | null => {
    const entries = Object.values(cart);
    if (!me || entries.length === 0) return null;
    const promo = findPromo(params.promoCode);
    const quote = quoteOrder(params.promoCode);
    const firstItem = menu.find((m) => m.id === entries[0].itemId);
    const newOrderId = nextId(orders);
    const today = todayIso();

    const lines = entries.map((entry) => {
      const item = menu.find((m) => m.id === entry.itemId)!;
      const addonNames = entry.selectedAddonIds
        .map((aid) => item.addons.find((a) => a.id === aid)?.name)
        .filter((x): x is string => Boolean(x));
      const addonsUnit = entry.selectedAddonIds.reduce(
        (sum, aid) => sum + (item.addons.find((a) => a.id === aid)?.price ?? 0),
        0,
      );
      return {
        itemId: entry.itemId,
        qty: entry.qty,
        price: Number((item.price + addonsUnit).toFixed(2)),
        addons: addonNames,
      };
    });

    const newOrder: Order = {
      id: newOrderId,
      customerId: me.id,
      restId: firstItem?.restId ?? 1,
      date: today,
      time: nowTimeLabel(),
      address: orderMode === 'Delivery' ? params.address.trim() : `${orderMode} · Pelita Restaurant`,
      mode: orderMode,
      promoId: promo?.id,
      deliveryFee: quote.deliveryFee,
      total: quote.total,
      lines,
      status: 'Pending',
    };

    const newPayment: Payment = {
      id: nextId(payments),
      orderId: newOrderId,
      method: params.method,
      provider: params.provider,
      status: params.method === 'Cash on delivery' ? 'Pending' : 'Paid',
      last4: params.last4 ?? '',
      amount: quote.total,
      date: today,
    };

    const rider = users.find((u) => u.roleId === 3 && u.status === 'Active') ?? users[0];
    const newDelivery: Delivery = {
      id: nextId(deliveries),
      orderId: newOrderId,
      riderUserId: rider.id,
      pickup: '',
      done: '',
      status: 'Assigned',
    };

    setOrders((prev) => [newOrder, ...prev]);
    setPayments((prev) => [newPayment, ...prev]);
    setDeliveries((prev) => [newDelivery, ...prev]);
    setCart({});
    setPromoPrefill('');
    return newOrder;
  };

  const appendCashLog = (entry: Omit<CashLogEntry, 'id' | 'date' | 'time'>) => {
    setCashLogs((prev) => [
      {
        ...entry,
        id: nextId(prev),
        date: todayIso(),
        time: nowTimeLabel(),
      },
      ...prev,
    ]);
  };

  const settleCashForOrder = (orderId: number) => {
    const targetPay = payments.find(
      (p) => p.orderId === orderId && p.method === 'Cash on delivery' && p.status === 'Pending',
    );
    if (targetPay) {
      const delivery = deliveries.find((d) => d.orderId === orderId);
      const rider = users.find((u) => u.id === delivery?.riderUserId);
      appendCashLog({
        type: 'COD Collection',
        amount: targetPay.amount,
        orderId,
        deliveryId: delivery?.id,
        riderName: rider?.name,
        actorName: me?.name ?? rider?.name ?? 'Rider',
        note: `COD cash collected upon delivery of Order #${orderId}.`,
      });
    }
    setPayments((prev) =>
      prev.map((p) =>
        p.orderId === orderId && p.method === 'Cash on delivery' && p.status === 'Pending'
          ? { ...p, status: 'Paid' }
          : p,
      ),
    );
  };

  const setOrderStatus = (orderId: number, status: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    if (status === 'Delivered') {
      settleCashForOrder(orderId);
      setDeliveries((prev) =>
        prev.map((d) =>
          d.orderId === orderId ? { ...d, status: 'Delivered', done: d.done || todayIso() } : d,
        ),
      );
    } else if (status === 'Out for delivery') {
      setDeliveries((prev) =>
        prev.map((d) =>
          d.orderId === orderId && d.status === 'Assigned'
            ? { ...d, status: 'Picked up', pickup: d.pickup || todayIso() }
            : d,
        ),
      );
    }
    showToast(`Order #${orderId} updated to ${status}.`);
  };

  const setDeliveryStatus = (deliveryId: number, status: DeliveryStatus) => {
    const target = deliveries.find((d) => d.id === deliveryId);
    if (!target) return;
    const today = todayIso();
    setDeliveries((prev) =>
      prev.map((d) =>
        d.id === deliveryId
          ? {
              ...d,
              status,
              pickup: status === 'Picked up' || status === 'Delivered' ? d.pickup || today : d.pickup,
              done: status === 'Delivered' ? today : d.done,
            }
          : d,
      ),
    );
    if (status === 'Picked up') {
      setOrders((prev) =>
        prev.map((o) => (o.id === target.orderId ? { ...o, status: 'Out for delivery' } : o)),
      );
    } else if (status === 'Delivered') {
      setOrders((prev) =>
        prev.map((o) => (o.id === target.orderId ? { ...o, status: 'Delivered' } : o)),
      );
      settleCashForOrder(target.orderId);
    }
    showToast(`Delivery #${deliveryId} marked ${status}.`);
  };

  const attachDeliveryPhoto = (
    deliveryId: number,
    stage: 'pickup' | 'dropoff',
    dataUrl: string,
    meta?: { handoff?: DeliveryHandoffType; note?: string },
  ) => {
    const timeStr = nowTimeLabel();
    setDeliveries((prev) =>
      prev.map((d) =>
        d.id === deliveryId
          ? stage === 'pickup'
            ? { ...d, pickupPhotoUrl: dataUrl, pickupPhotoAt: timeStr }
            : {
                ...d,
                dropoffPhotoUrl: dataUrl,
                dropoffPhotoAt: timeStr,
                dropoffHandoff: meta?.handoff ?? d.dropoffHandoff ?? 'Left at doorstep',
                dropoffNote: meta?.note !== undefined ? meta.note.trim() : d.dropoffNote,
              }
          : d,
      ),
    );
    showToast(
      stage === 'pickup'
        ? `Restaurant pickup package photo attached for Delivery #${deliveryId}.`
        : `Drop-off proof photo attached for Delivery #${deliveryId}.`,
    );
  };

  const assignRider = (orderId: number, riderUserId: number) => {
    setDeliveries((prev) => {
      const exists = prev.some((d) => d.orderId === orderId);
      if (exists) {
        return prev.map((d) => (d.orderId === orderId ? { ...d, riderUserId } : d));
      }
      return [
        { id: nextId(prev), orderId, riderUserId, pickup: '', done: '', status: 'Assigned' },
        ...prev,
      ];
    });
    const rider = users.find((u) => u.id === riderUserId);
    showToast(`Assigned ${rider?.name ?? 'rider'} to Order #${orderId}.`);
  };

  const settlePayment = (paymentId: number) => {
    const target = payments.find((p) => p.id === paymentId);
    if (target && target.method === 'Cash on delivery' && target.status === 'Pending') {
      const delivery = deliveries.find((d) => d.orderId === target.orderId);
      const rider = users.find((u) => u.id === delivery?.riderUserId);
      appendCashLog({
        type: 'COD Collection',
        amount: target.amount,
        orderId: target.orderId,
        deliveryId: delivery?.id,
        riderName: rider?.name,
        actorName: me?.name ?? 'Finance Admin',
        note: `Manual COD settlement recorded for Payment #${paymentId}.`,
      });
    }
    setPayments((prev) => prev.map((p) => (p.id === paymentId ? { ...p, status: 'Paid' } : p)));
    showToast(`Payment #${paymentId} settled.`);
  };

  const refundPayment = (paymentId: number) => {
    const target = payments.find((p) => p.id === paymentId);
    if (target && target.method === 'Cash on delivery') {
      appendCashLog({
        type: 'Cash Refund',
        amount: -Math.abs(target.amount),
        orderId: target.orderId,
        actorName: me?.name ?? 'Admin',
        note: `Cash refund disbursed for Order #${target.orderId}.`,
      });
    }
    setPayments((prev) =>
      prev.map((p) => (p.id === paymentId ? { ...p, status: 'Refunded' } : p)),
    );
    showToast(`Payment #${paymentId} refunded.`);
  };

  const addCashLog = (params: {
    type: CashLogType;
    amount: number;
    note: string;
    orderId?: number;
    riderName?: string;
  }) => {
    if (!params.note.trim() || !Number.isFinite(params.amount) || params.amount === 0) return;
    const signedAmount =
      params.type === 'Cash Refund' || params.type === 'Rider Settlement'
        ? -Math.abs(params.amount)
        : params.amount;
    appendCashLog({
      type: params.type,
      amount: Number(signedAmount.toFixed(2)),
      orderId: params.orderId,
      riderName: params.riderName?.trim() || undefined,
      actorName: me?.name ?? 'Administrator',
      note: params.note.trim(),
    });
    showToast(`Cash log (${params.type}) recorded.`);
  };

  const addMenuItem = (item: Omit<MenuItem, 'id'>) => {
    setMenu((prev) => [...prev, { ...item, id: nextId(prev) }]);
    showToast(`Added ${item.name} to menu.`);
  };

  const updateMenuItem = (id: number, patch: Partial<MenuItem>) => {
    setMenu((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const deleteMenuItem = (id: number) => {
    setMenu((prev) => prev.filter((m) => m.id !== id));
    setCart((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    showToast('Menu item deleted.');
  };

  const updateRestaurant = (id: number, patch: Partial<Restaurant>) => {
    setRestaurants((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    showToast('Restaurant details updated.');
  };

  const addRecipe = (recipe: Omit<Recipe, 'id'>) => {
    setRecipes((prev) => [{ ...recipe, id: nextId(prev) }, ...prev]);
    showToast(`Recipe "${recipe.title}" saved.`);
  };

  const deleteRecipe = (id: number) => {
    setRecipes((prev) => prev.filter((r) => r.id !== id));
    showToast('Recipe removed.');
  };

  const adjustInventory = (id: number, delta: number) => {
    setInventory((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, stock: Math.max(0, item.stock + delta) } : item,
      ),
    );
  };

  const addInventoryItem = (item: Omit<InventoryItem, 'id'>) => {
    setInventory((prev) => [...prev, { ...item, id: nextId(prev) }]);
    showToast(`Added ${item.name} to inventory.`);
  };

  const hireStaff = (params: {
    name: string;
    username: string;
    phone: string;
    email: string;
    roleId: RoleId;
    password: string;
  }): string | null => {
    const uname = params.username.trim();
    if (!params.name.trim() || !uname) return 'Name and username are required.';
    if (params.password.length < 4) return 'Password must be at least 4 characters.';
    if (users.some((u) => u.username.toLowerCase() === uname.toLowerCase())) {
      return 'Username already exists.';
    }
    const staff: AppUser = {
      id: nextId(users),
      name: params.name.trim(),
      username: uname,
      passwordHash: hashPasswordDemo(uname, params.password),
      roleId: params.roleId,
      phone: params.phone.trim(),
      email: params.email.trim(),
      address: 'Kuala Lumpur',
      status: 'Active',
      headline: 'GOODFOOD Team Member',
      about: 'Onboarded by Management.',
      skills: 'Operations, Customer First',
      work: 'GOODFOOD',
      bio: '',
      emoji: params.roleId === 3 ? '🛵' : params.roleId === 2 ? '🧑‍🍳' : '💼',
      color: '#071C46',
    };
    setUsers((prev) => [...prev, staff]);
    showToast(`Hired ${staff.name}.`);
    return null;
  };

  const setUserRole = (userId: number, roleId: RoleId) => {
    if (me?.id === userId) {
      showToast('You cannot change your own active Administrator role.');
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, roleId } : u)));
    showToast('User role updated.');
  };

  const toggleUserStatus = (userId: number) => {
    if (me?.id === userId) {
      showToast('You cannot suspend your own active session.');
      return;
    }
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId ? { ...u, status: u.status === 'Active' ? 'Suspended' : 'Active' } : u,
      ),
    );
  };

  const deleteUser = (userId: number) => {
    if (me?.id === userId) {
      showToast('You cannot remove your own active account.');
      return;
    }
    setUsers((prev) => prev.filter((u) => u.id !== userId));
    showToast('User account removed.');
  };

  const updateConfig = (patch: Partial<SystemConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const createTicket = (subject: string, message: string, category = 'General Inquiry') => {
    if (!me) return;
    const t: Ticket = {
      id: nextId(tickets),
      userId: me.id,
      subject: subject.trim(),
      message: message.trim(),
      date: todayIso(),
      category,
      priority: 'Medium',
      status: 'Open',
      replies: [],
    };
    setTickets((prev) => [t, ...prev]);
    showToast(`Support ticket #${t.id} submitted.`);
  };

  const setTicketStatus = (ticketId: number, status: TicketStatus) => {
    setTickets((prev) => prev.map((t) => (t.id === ticketId ? { ...t, status } : t)));
    showToast(`Ticket #${ticketId} marked ${status}.`);
  };

  const replyTicket = (ticketId: number, body: string) => {
    if (!me || !body.trim()) return;
    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              status: t.status === 'Open' ? 'In progress' : t.status,
              replies: [
                ...t.replies,
                {
                  id: `rep-${Date.now()}`,
                  author: me.name,
                  role: me.roleId === 6 ? 'Support Staff' : 'Customer',
                  body: body.trim(),
                  time: nowTimeLabel(),
                },
              ],
            }
          : t,
      ),
    );
  };

  const triageEmailToTicket = (emailId: string) => {
    const email = inboxEmails.find((e) => e.id === emailId);
    if (!email || email.processed) return;
    const analysis = triageSupportEmail(email.subject, email.body);
    const customer = users.find((u) => u.roleId === 1) ?? users[0];
    const newTicket: Ticket = {
      id: nextId(tickets),
      userId: customer.id,
      subject: `[Email: ${email.fromName}] ${email.subject}`,
      message: `${email.body} (${email.fromEmail})`,
      date: todayIso(),
      category: analysis.category,
      priority: analysis.priority,
      status: 'In progress',
      replies: [
        {
          id: `ai-${Date.now()}`,
          author: me?.name ?? 'Hafsa Hossen',
          role: 'Support Staff · Auto-Drafted',
          body: analysis.suggestedReply,
          time: nowTimeLabel(),
        },
      ],
    };
    setTickets((prev) => [newTicket, ...prev]);
    setInboxEmails((prev) =>
      prev.map((e) => (e.id === emailId ? { ...e, processed: true } : e)),
    );
    showToast(`Converted email into ${analysis.priority}-priority Ticket #${newTicket.id}.`);
  };

  const submitFeedback = (params: {
    rating: number;
    category: FeedbackCategory;
    comment: string;
    orderId?: number;
    dishId?: number;
    restId?: number;
    target?: FeedbackTarget;
  }) => {
    if (!me || !params.comment.trim()) return;
    const dish = params.dishId ? menu.find((m) => m.id === params.dishId) : undefined;
    const entry: CustomerFeedback = {
      id: nextId(feedback),
      userId: me.id,
      userName: me.name,
      userEmoji: me.emoji,
      orderId: params.orderId,
      dishId: params.dishId,
      restId: params.restId ?? dish?.restId,
      target: params.target ?? (params.dishId ? 'Restaurant' : 'Both'),
      rating: Math.max(1, Math.min(5, Math.round(params.rating))),
      category: params.category,
      comment: params.comment.trim(),
      date: todayIso(),
    };
    setFeedback((prev) => [entry, ...prev]);
    showToast('Thank you! Your review & feedback has been shared.');
  };

  const replyFeedback = (feedbackId: number, reply: string, markActioned = false) => {
    if (!me || !reply.trim()) return;
    const isRestaurant = me.roleId === 2;
    setFeedback((prev) =>
      prev.map((f) => {
        if (f.id !== feedbackId) return f;
        if (isRestaurant) {
          return {
            ...f,
            restaurantReply: `${me.name}: ${reply.trim()}`,
            restaurantActioned: markActioned || f.restaurantActioned,
          };
        }
        return {
          ...f,
          staffReply: `${me.name}: ${reply.trim()}`,
        };
      }),
    );
    showToast(`Response posted to feedback #${feedbackId}.`);
  };

  const createCommunityPost = (params: {
    topic: CommunityTopic;
    locationArea: string;
    dishId?: number;
    title: string;
    body: string;
    recipe?: CommunityRecipe;
  }) => {
    if (!me || !params.title.trim() || !params.body.trim()) return;
    const post: CommunityPost = {
      id: nextId(communityPosts),
      authorId: me.id,
      authorName: me.name,
      authorRole:
        me.roleId === 1
          ? 'Customer'
          : me.roleId === 2
            ? 'Restaurant'
            : me.roleId === 3
              ? 'Delivery Rider'
              : me.roleId === 6
                ? 'Support Staff'
                : 'GOODFOOD Team',
      authorEmoji: me.emoji,
      authorMember: me.membershipTier === 'GOODFOOD+',
      authorVerifiedStudent: me.studentVerification?.status === 'Verified',
      topic: params.topic,
      locationArea: params.locationArea,
      dishId: params.dishId,
      title: params.title.trim(),
      body: params.body.trim(),
      recipe: params.recipe,
      likedByUserIds: [],
      createdAt: 'Just now',
      replies: [],
    };
    setCommunityPosts((prev) => [post, ...prev]);
    showToast(
      params.recipe
        ? 'Recipe shared to Food Community!'
        : 'Posted to Food & Location Community!',
    );
  };

  const toggleLikePost = (postId: number) => {
    if (!me) return;
    setCommunityPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const has = p.likedByUserIds.includes(me.id);
        return {
          ...p,
          likedByUserIds: has
            ? p.likedByUserIds.filter((id) => id !== me.id)
            : [...p.likedByUserIds, me.id],
        };
      }),
    );
  };

  const replyCommunityPost = (postId: number, body: string) => {
    if (!me || !body.trim()) return;
    setCommunityPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              replies: [
                ...p.replies,
                {
                  id: `cr-${Date.now()}`,
                  authorId: me.id,
                  authorName: me.name,
                  authorRole: me.roleId === 1 ? 'Customer' : 'GOODFOOD Team',
                  authorEmoji: me.emoji,
                  body: body.trim(),
                  createdAt: 'Just now',
                },
              ],
            }
          : p,
      ),
    );
    showToast('Reply added to discussion.');
  };

  const sendCustomerChatMessage = (params: {
    text: string;
    recommendedDishId?: number;
    recipeTitle?: string;
    recipeNote?: string;
  }) => {
    if (!me || !params.text.trim()) return;
    const msg: CustomerChatMessage = {
      id: nextId(customerChatMessages),
      authorId: me.id,
      authorName: me.name,
      authorRole: me.roleId === 1 ? 'Customer' : 'GOODFOOD Team',
      authorEmoji: me.emoji,
      authorMember: me.membershipTier === 'GOODFOOD+',
      authorVerifiedStudent: me.studentVerification?.status === 'Verified',
      text: params.text.trim(),
      recommendedDishId: params.recommendedDishId,
      recipeTitle: params.recipeTitle?.trim() || undefined,
      recipeNote: params.recipeNote?.trim() || undefined,
      createdAt: nowTimeLabel(),
    };
    setCustomerChatMessages((prev) => [...prev, msg]);
    showToast('Message sent to Customer Lounge!');
  };

  const logDatabaseCrash = (params: {
    code: string;
    severity: CrashLogSeverity;
    table: string;
    operation: string;
    message: string;
    stackSummary?: string;
  }) => {
    setCrashLogs((prev) => [
      {
        id: nextId(prev),
        code: params.code.trim().toUpperCase(),
        severity: params.severity,
        table: params.table,
        operation: params.operation,
        message: params.message.trim(),
        stackSummary:
          params.stackSummary?.trim() ||
          `at AdminConsole.captureTrace (db/monitor.ts:44)\nat Table(${params.table}).${params.operation}`,
        date: todayIso(),
        timestamp: nowTimeLabel(),
        status: 'Open',
      },
      ...prev,
    ]);
    showToast(`Database crash trace ${params.code.toUpperCase()} logged.`);
  };

  const updateCrashLogStatus = (
    crashId: number,
    status: CrashLogStatus,
    resolutionNote?: string,
  ) => {
    setCrashLogs((prev) =>
      prev.map((c) =>
        c.id === crashId
          ? {
              ...c,
              status,
              resolvedBy: status === 'Resolved' ? me?.name ?? 'Administrator' : c.resolvedBy,
              resolutionNote:
                resolutionNote !== undefined && resolutionNote.trim()
                  ? resolutionNote.trim()
                  : c.resolutionNote,
            }
          : c,
      ),
    );
    showToast(`Crash incident #${crashId} marked ${status}.`);
  };

  const clearResolvedCrashLogs = () => {
    setCrashLogs((prev) => prev.filter((c) => c.status !== 'Resolved'));
    showToast('Cleared resolved database crash logs.');
  };

  const runDatabaseDiagnostic = (): number => {
    const issues = detectDatabaseAnomalies({
      users,
      menu,
      orders,
      payments,
      deliveries,
    });
    if (issues.length === 0) {
      showToast('Database integrity scan passed: 0 orphan keys or table crashes found.');
      return 0;
    }
    setCrashLogs((prev) => {
      let next = prev;
      for (const issue of issues) {
        next = [
          {
            id: nextId(next),
            code: issue.code,
            severity: issue.severity,
            table: issue.table,
            operation: 'INTEGRITY_SCAN',
            message: issue.message,
            stackSummary: `at detectDatabaseAnomalies (store/logic.ts)\ntable=${issue.table}`,
            date: todayIso(),
            timestamp: nowTimeLabel(),
            status: 'Open',
          },
          ...next,
        ];
      }
      return next;
    });
    showToast(`Integrity scan flagged ${issues.length} issue(s) in Crash Logs.`);
    return issues.length;
  };

  const resetDemoData = () => {
    const fresh = createSeedState();
    setUsers(fresh.users);
    setRestaurants(fresh.restaurants);
    setMenu(fresh.menu);
    setPromos(fresh.promos);
    setOrders(fresh.orders);
    setPayments(fresh.payments);
    setCashLogs(fresh.cashLogs);
    setCrashLogs(fresh.crashLogs);
    setDeliveries(fresh.deliveries);
    setTickets(fresh.tickets);
    setFeedback(fresh.feedback);
    setCommunityPosts(fresh.communityPosts);
    setCustomerChatMessages(fresh.customerChatMessages);
    setInventory(fresh.inventory);
    setRecipes(fresh.recipes);
    setInboxEmails(fresh.inboxEmails);
    setConfig(fresh.config);
    setCart({});
    showToast('Demo data restored to factory defaults.');
  };

  return (
    <GoodFoodContext.Provider
      value={{
        darkMode,
        toggleDarkMode,
        setDarkMode,
        me,
        users,
        restaurants,
        menu,
        promos,
        orders,
        payments,
        cashLogs,
        crashLogs,
        deliveries,
        tickets,
        feedback,
        communityPosts,
        customerChatMessages,
        inventory,
        recipes,
        inboxEmails,
        config,
        riderOnline,
        setRiderOnline,
        orderMode,
        setOrderMode,
        promoPrefill,
        setPromoPrefill,
        cart,
        favourites,
        toast,
        showToast,
        login,
        loginAsDemo,
        signUp,
        logout,
        updateProfile,
        subscribeMembership,
        cancelMembership,
        requestStudentVerification,
        confirmStudentVerificationCode,
        adminSetStudentStatus,
        addToCart,
        setCartQty,
        clearCart,
        toggleFavourite,
        cartSubtotal,
        cartCount,
        findPromo,
        quoteOrder,
        placeOrder,
        setOrderStatus,
        setDeliveryStatus,
        attachDeliveryPhoto,
        assignRider,
        settlePayment,
        refundPayment,
        addCashLog,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        updateRestaurant,
        addRecipe,
        deleteRecipe,
        adjustInventory,
        addInventoryItem,
        hireStaff,
        setUserRole,
        toggleUserStatus,
        deleteUser,
        updateConfig,
        resetDemoData,
        createTicket,
        setTicketStatus,
        replyTicket,
        triageEmailToTicket,
        submitFeedback,
        replyFeedback,
        createCommunityPost,
        toggleLikePost,
        replyCommunityPost,
        sendCustomerChatMessage,
        logDatabaseCrash,
        updateCrashLogStatus,
        clearResolvedCrashLogs,
        runDatabaseDiagnostic,
      }}
    >
      {children}
    </GoodFoodContext.Provider>
  );
}

export function useGoodFood(): GoodFoodContextValue {
  const ctx = useContext(GoodFoodContext);
  if (!ctx) throw new Error('useGoodFood must be used inside GoodFoodProvider');
  return ctx;
}
