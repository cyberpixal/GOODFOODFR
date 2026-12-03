import type {
  AppUser,
  CashLogEntry,
  CrashLogEntry,
  CustomerFeedback,
  Delivery,
  DeliveryStatus,
  DietaryLabel,
  MembershipPlan,
  MenuItem,
  Order,
  OrderMode,
  Payment,
  Promo,
} from './types';

export function rm(value: number): string {
  return `RM ${value.toFixed(2)}`;
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/** Deterministic lightweight password hash for demo authentication. */
export function hashPasswordDemo(username: string, password: string): string {
  const input = `fd:${username.trim().toLowerCase()}:${password}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x1000193;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 = Math.imul(h2 ^ ch, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

/** Standard Luhn modulus-10 checksum validation for payment cards. */
export function luhn(rawDigits: string): boolean {
  const digits = rawDigits.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let x = Number(digits[i]);
    if (dbl) {
      x *= 2;
      if (x > 9) x -= 9;
    }
    sum += x;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

export type CardBrand = 'Visa' | 'Mastercard' | 'Amex' | 'Card';

export const FPX_BANKS = [
  'Maybank2u',
  'CIMB Clicks',
  'Public Bank',
  'RHB Now',
  'Hong Leong Connect',
  'Bank Islam',
] as const;

export function detectCardBrand(cardNumber: string): CardBrand {
  const digits = cardNumber.replace(/\D/g, '');
  if (digits.startsWith('4')) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^(34|37)/.test(digits)) return 'Amex';
  return 'Card';
}

export function validateCardDetails(params: {
  cardNumber: string;
  expiry: string;
  cvv: string;
  holderName: string;
}): { ok: boolean; error: string; last4: string; brand: CardBrand } {
  const cleanNum = params.cardNumber.replace(/\D/g, '');
  const brand = detectCardBrand(cleanNum);
  if (params.holderName.trim().length < 2) {
    return { ok: false, error: 'Enter the cardholder name.', last4: '', brand };
  }
  if (!luhn(cleanNum)) {
    return { ok: false, error: 'Card number failed Luhn check. Enter a valid 16-digit card.', last4: '', brand };
  }
  const expMatch = /^(\d{2})\/(\d{2})$/.exec(params.expiry.trim());
  if (!expMatch) {
    return { ok: false, error: 'Enter expiry in MM/YY format.', last4: '', brand };
  }
  const month = Number(expMatch[1]);
  const year = 2000 + Number(expMatch[2]);
  if (month < 1 || month > 12) {
    return { ok: false, error: 'Expiry month must be between 01 and 12.', last4: '', brand };
  }
  const now = new Date();
  const currentYm = now.getFullYear() * 100 + (now.getMonth() + 1);
  if (year * 100 + month < currentYm) {
    return { ok: false, error: 'This card is expired.', last4: '', brand };
  }
  const cleanCvv = params.cvv.replace(/\D/g, '');
  if (cleanCvv.length < 3 || cleanCvv.length > 4) {
    return { ok: false, error: 'Enter a valid 3 or 4 digit CVV.', last4: '', brand };
  }
  return { ok: true, error: '', last4: cleanNum.slice(-4), brand };
}

export function validateOnlineBankDetails(params: {
  bankName: string;
  accountRef: string;
}): { ok: boolean; error: string; last4: string; bankLabel: string } {
  const bankLabel = params.bankName.trim();
  if (!bankLabel) {
    return { ok: false, error: 'Select your online bank.', last4: '', bankLabel: '' };
  }
  const cleanRef = params.accountRef.replace(/[^A-Za-z0-9]/g, '');
  if (cleanRef.length < 6) {
    return {
      ok: false,
      error: 'Enter at least 6 characters for your online banking account or FPX ID.',
      last4: '',
      bankLabel,
    };
  }
  return {
    ok: true,
    error: '',
    last4: cleanRef.slice(-4).toUpperCase(),
    bankLabel,
  };
}

export function isPromoValid(promo: Promo, dateIso = todayIso()): boolean {
  return promo.active && promo.start <= dateIso && dateIso <= promo.end;
}

export function calculateQuote(params: {
  subtotal: number;
  mode: OrderMode;
  promo?: Promo | null;
  isMember?: boolean;
  isVerifiedStudent?: boolean;
}): {
  subtotal: number;
  promoDiscount: number;
  memberDiscount: number;
  studentDiscount: number;
  discount: number;
  deliveryFee: number;
  total: number;
} {
  const cleanSub = Number(Math.max(0, params.subtotal).toFixed(2));
  const baseDeliveryFee = params.mode === 'Delivery' && cleanSub > 0 ? 4.0 : 0.0;
  const promo = params.promo && isPromoValid(params.promo) ? params.promo : null;
  const promoDiscount = promo ? Number(((cleanSub * promo.pct) / 100).toFixed(2)) : 0;
  const memberDiscount = params.isMember ? Number((cleanSub * 0.05).toFixed(2)) : 0;
  const studentDiscount = params.isVerifiedStudent ? Number((cleanSub * 0.1).toFixed(2)) : 0;
  const discount = Number(Math.min(cleanSub, promoDiscount + memberDiscount + studentDiscount).toFixed(2));
  const deliveryFee = promo?.freeDelivery || params.isMember ? 0.0 : baseDeliveryFee;
  const total = Number(Math.max(0, cleanSub - discount + deliveryFee).toFixed(2));
  return {
    subtotal: cleanSub,
    promoDiscount,
    memberDiscount,
    studentDiscount,
    discount,
    deliveryFee,
    total,
  };
}

export function getUnitsSold(orders: Order[]): Record<number, number> {
  const sold: Record<number, number> = {};
  for (const order of orders) {
    if (order.status === 'Cancelled') continue;
    for (const line of order.lines) {
      sold[line.itemId] = (sold[line.itemId] ?? 0) + line.qty;
    }
  }
  return sold;
}

export function buildGoogleMapsDirectionsUrl(destination: string): string {
  const q = destination.trim();
  if (!q) return '';
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');
  url.searchParams.set('destination', q);
  url.searchParams.set('travelmode', 'driving');
  return url.toString();
}

export function triageSupportEmail(subject: string, body: string): {
  category: string;
  priority: 'High' | 'Medium' | 'Low';
  suggestedReply: string;
} {
  const text = `${subject} ${body}`.toLowerCase();
  if (/(refund|charged|double|payment|card|ewallet|failed)/.test(text)) {
    return {
      category: 'Payment & Billing',
      priority: 'High',
      suggestedReply:
        'Hi there — thank you for flagging this payment issue. We have verified your order receipt and queued a billing adjustment/refund review with our finance team. Expect an update within 2 hours.',
    };
  }
  if (/(missing|wrong|cold|spilled|never arrived|late|rider)/.test(text)) {
    return {
      category: 'Delivery & Order Quality',
      priority: 'High',
      suggestedReply:
        'We sincerely apologize for the hiccup with your delivery. We are contacting the kitchen & rider dispatch right now and issuing a priority voucher for your next meal.',
    };
  }
  if (/(promo|code|discount|voucher|coupon)/.test(text)) {
    return {
      category: 'Promotions',
      priority: 'Medium',
      suggestedReply:
        'Thanks for reaching out! Active codes like WELCOME10 and FOOD15 can be entered at Checkout before choosing your payment method. Let us know if you need help applying one.',
    };
  }
  return {
    category: 'General Feedback',
    priority: 'Low',
    suggestedReply:
      'Thank you for sharing your feedback with GOODFOOD! We have logged your note for our restaurant operations team.',
  };
}

export function nextId(items: { id: number }[]): number {
  return items.reduce((maxVal, item) => (item.id > maxVal ? item.id : maxVal), 0) + 1;
}

export function canRiderConfirmStep(delivery: {
  status: DeliveryStatus;
  pickupPhotoUrl?: string;
  dropoffPhotoUrl?: string;
}): { ok: boolean; reason: string } {
  if (delivery.status === 'Assigned') {
    if (!delivery.pickupPhotoUrl) {
      return {
        ok: false,
        reason: 'Take or upload a photo of the sealed package from the restaurant first.',
      };
    }
    return { ok: true, reason: '' };
  }
  if (delivery.status === 'Picked up') {
    if (!delivery.dropoffPhotoUrl) {
      return {
        ok: false,
        reason: 'Take or upload a drop-off package photo at the customer doorstep first.',
      };
    }
    return { ok: true, reason: '' };
  }
  return { ok: false, reason: 'This delivery is already completed.' };
}

export function computeFeedbackStats(
  feedbackList: CustomerFeedback[],
  dishId?: number,
): { average: number; count: number } {
  const list =
    dishId === undefined
      ? feedbackList
      : feedbackList.filter((f) => f.dishId === dishId);
  if (list.length === 0) return { average: 0, count: 0 };
  const sum = list.reduce((acc, f) => acc + Math.max(1, Math.min(5, f.rating)), 0);
  return {
    average: Number((sum / list.length).toFixed(1)),
    count: list.length,
  };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function createProofSnapshotDataUrl(params: {
  stage: 'pickup' | 'dropoff';
  orderId: number;
  location: string;
  timestamp: string;
  handoff?: string;
  note?: string;
}): string {
  const isPickup = params.stage === 'pickup';
  const title = isPickup ? 'SEALED PICKUP PROOF' : 'DOORSTEP DROP-OFF PROOF';
  const accent = isPickup ? '#F5297F' : '#10B981';
  const bgTop = isPickup ? '#10244E' : '#0F2E2A';
  const bgBottom = '#0B1328';
  const cleanLocation = escapeXml(params.location.slice(0, 42));
  const cleanTime = escapeXml(params.timestamp);
  const cleanHandoff = escapeXml((params.handoff || (isPickup ? 'Kitchen Counter Handoff' : 'Left at doorstep')).slice(0, 38));
  const cleanNote = params.note ? escapeXml(params.note.slice(0, 44)) : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${bgTop}" />
        <stop offset="100%" stop-color="${bgBottom}" />
      </linearGradient>
    </defs>
    <rect width="640" height="420" rx="24" fill="url(#bg)" />
    <rect x="28" y="28" width="584" height="364" rx="18" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="2" />
    <rect x="210" y="96" width="220" height="168" rx="22" fill="#FEFDFD" />
    <path d="M270 96 C270 68, 370 68, 370 96" fill="none" stroke="#FABFD7" stroke-width="10" stroke-linecap="round" />
    <rect x="242" y="128" width="156" height="42" rx="10" fill="${accent}" />
    <text x="320" y="155" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="800" fill="#FFFFFF">GOODFOOD</text>
    <text x="320" y="200" text-anchor="middle" font-family="monospace" font-size="15" font-weight="700" fill="#071C46">ORDER #${params.orderId}</text>
    <text x="320" y="226" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" fill="#5D6581">${isPickup ? 'Tamper-Sealed Bag' : 'Delivered Safely'}</text>
    <rect x="44" y="44" width="210" height="28" rx="14" fill="${accent}" />
    <text x="149" y="62" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">${title}</text>
    <text x="592" y="62" text-anchor="end" font-family="monospace" font-size="13" font-weight="700" fill="#FAE3EB">${cleanTime}</text>
    <rect x="44" y="294" width="552" height="82" rx="14" fill="rgba(7,28,70,0.85)" stroke="rgba(255,255,255,0.14)" />
    <text x="62" y="320" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#FFFFFF">${cleanHandoff}</text>
    <text x="62" y="344" font-family="monospace" font-size="12" fill="#FABFD7">${cleanLocation}</text>
    ${cleanNote ? `<text x="62" y="364" font-family="Arial, sans-serif" font-size="12" fill="#E2E8F0">Note: ${cleanNote}</text>` : ''}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function formatProofSummary(delivery: {
  pickupPhotoUrl?: string;
  pickupPhotoAt?: string;
  dropoffPhotoUrl?: string;
  dropoffPhotoAt?: string;
  dropoffHandoff?: string;
}): string {
  const parts: string[] = [];
  if (delivery.pickupPhotoUrl) {
    parts.push(`Pickup proof${delivery.pickupPhotoAt ? ` (${delivery.pickupPhotoAt})` : ''}`);
  }
  if (delivery.dropoffPhotoUrl) {
    parts.push(
      `Drop-off proof${delivery.dropoffPhotoAt ? ` (${delivery.dropoffPhotoAt})` : ''}${
        delivery.dropoffHandoff ? ` · ${delivery.dropoffHandoff}` : ''
      }`,
    );
  }
  return parts.length > 0 ? parts.join(' · ') : 'No proof photos attached yet';
}

export function filterMenuByDietary(
  items: MenuItem[],
  dietaryFilter: 'All' | DietaryLabel,
): MenuItem[] {
  if (dietaryFilter === 'All') return items;
  return items.filter((item) => item.dietary === dietaryFilter);
}

const ACCREDITED_STUDENT_DOMAINS = [
  '.edu',
  '.edu.my',
  '.ac.uk',
  '.ac.jp',
  '.ac.id',
  '.edu.sg',
  '.edu.au',
  'siswa.',
  'student.',
  'utm.my',
];

export function validateStudentVerificationInput(params: {
  university: string;
  studentEmail: string;
  studentId: string;
}): { ok: boolean; error: string } {
  const uni = params.university.trim();
  const email = params.studentEmail.trim().toLowerCase();
  const sid = params.studentId.trim();

  if (uni.length < 3) {
    return { ok: false, error: 'Enter your full university or college name.' };
  }
  const emailParts = email.split('@');
  if (emailParts.length !== 2 || !emailParts[0] || !emailParts[1].includes('.')) {
    return { ok: false, error: 'Enter a valid university email address.' };
  }
  const domain = emailParts[1];
  const isAcademic = ACCREDITED_STUDENT_DOMAINS.some(
    (suffix) => domain.endsWith(suffix) || domain.includes(suffix),
  );
  if (!isAcademic) {
    return {
      ok: false,
      error: 'Use an official student email ending in .edu, .edu.my, .ac.uk, or your campus student domain.',
    };
  }
  if (!/^[A-Za-z0-9-]{5,18}$/.test(sid)) {
    return {
      ok: false,
      error: 'Student ID must be 5–18 alphanumeric characters (e.g. UM240189).',
    };
  }
  return { ok: true, error: '' };
}

export function getMembershipPrice(plan: MembershipPlan, isVerifiedStudent: boolean): number {
  if (plan === 'Monthly') return isVerifiedStudent ? 4.9 : 9.9;
  return isVerifiedStudent ? 45.0 : 89.0;
}

export function computeCashLogSummary(
  cashLogs: CashLogEntry[],
  payments: Payment[],
): {
  codCollected: number;
  riderSettlements: number;
  cashRefunds: number;
  manualAdjustments: number;
  netCashBalance: number;
  pendingCod: number;
} {
  let codCollected = 0;
  let riderSettlements = 0;
  let cashRefunds = 0;
  let manualAdjustments = 0;
  let netCashBalance = 0;

  for (const log of cashLogs) {
    netCashBalance += log.amount;
    if (log.type === 'COD Collection') codCollected += log.amount;
    else if (log.type === 'Rider Settlement') riderSettlements += log.amount;
    else if (log.type === 'Cash Refund') cashRefunds += Math.abs(log.amount);
    else manualAdjustments += log.amount;
  }

  const pendingCod = payments
    .filter((p) => p.method === 'Cash on delivery' && p.status === 'Pending')
    .reduce((sum, p) => sum + p.amount, 0);

  return {
    codCollected: Number(codCollected.toFixed(2)),
    riderSettlements: Number(riderSettlements.toFixed(2)),
    cashRefunds: Number(cashRefunds.toFixed(2)),
    manualAdjustments: Number(manualAdjustments.toFixed(2)),
    netCashBalance: Number(netCashBalance.toFixed(2)),
    pendingCod: Number(pendingCod.toFixed(2)),
  };
}

export function distributePostersToColumns(posters: string[], columnCount = 4): string[][] {
  const cols: string[][] = Array.from({ length: Math.max(1, columnCount) }, () => []);
  posters.forEach((src, index) => {
    cols[index % cols.length].push(src);
  });
  return cols;
}

export function getBestsellingMenuItems(
  menu: MenuItem[],
  orders: Order[],
  dietaryFilter: 'All' | DietaryLabel = 'All',
  limit = 5,
): Array<MenuItem & { soldCount: number }> {
  const sold = getUnitsSold(orders);
  return filterMenuByDietary(menu, dietaryFilter)
    .filter((m) => m.available)
    .map((m) => ({ ...m, soldCount: sold[m.id] ?? 0 }))
    .sort((a, b) => b.soldCount - a.soldCount || a.id - b.id)
    .slice(0, Math.max(1, limit));
}

export function computeCrashLogSummary(crashLogs: CrashLogEntry[]): {
  total: number;
  open: number;
  investigating: number;
  resolved: number;
  criticalOpen: number;
  lastIncident: string;
} {
  let open = 0;
  let investigating = 0;
  let resolved = 0;
  let criticalOpen = 0;

  for (const log of crashLogs) {
    if (log.status === 'Open') {
      open += 1;
      if (log.severity === 'Critical') criticalOpen += 1;
    } else if (log.status === 'Investigating') {
      investigating += 1;
      if (log.severity === 'Critical') criticalOpen += 1;
    } else {
      resolved += 1;
    }
  }

  return {
    total: crashLogs.length,
    open,
    investigating,
    resolved,
    criticalOpen,
    lastIncident: crashLogs[0] ? `${crashLogs[0].date} · ${crashLogs[0].timestamp}` : 'None',
  };
}

export function detectDatabaseAnomalies(params: {
  users: AppUser[];
  menu: MenuItem[];
  orders: Order[];
  payments: Payment[];
  deliveries: Delivery[];
}): Array<{ table: string; code: string; severity: 'Critical' | 'Error' | 'Warning'; message: string }> {
  const userIds = new Set(params.users.map((u) => u.id));
  const menuIds = new Set(params.menu.map((m) => m.id));
  const orderIds = new Set(params.orders.map((o) => o.id));
  const issues: Array<{
    table: string;
    code: string;
    severity: 'Critical' | 'Error' | 'Warning';
    message: string;
  }> = [];

  for (const order of params.orders) {
    if (!userIds.has(order.customerId)) {
      issues.push({
        table: 'Orders',
        code: 'FK_ORPHAN_CUSTOMER',
        severity: 'Error',
        message: `Order #${order.id} references missing customerId #${order.customerId}.`,
      });
    }
    for (const line of order.lines) {
      if (!menuIds.has(line.itemId)) {
        issues.push({
          table: 'Orders',
          code: 'FK_MISSING_MENU_ITEM',
          severity: 'Warning',
          message: `Order #${order.id} references removed menu item #${line.itemId}.`,
        });
      }
    }
  }

  for (const pay of params.payments) {
    if (!orderIds.has(pay.orderId)) {
      issues.push({
        table: 'Payments',
        code: 'FK_ORPHAN_PAYMENT',
        severity: 'Critical',
        message: `Payment #${pay.id} references nonexistent Order #${pay.orderId}.`,
      });
    }
  }

  for (const del of params.deliveries) {
    if (!orderIds.has(del.orderId)) {
      issues.push({
        table: 'Deliveries',
        code: 'FK_ORPHAN_DELIVERY',
        severity: 'Error',
        message: `Delivery #${del.id} references nonexistent Order #${del.orderId}.`,
      });
    }
    if (!userIds.has(del.riderUserId)) {
      issues.push({
        table: 'Deliveries',
        code: 'FK_ORPHAN_RIDER',
        severity: 'Warning',
        message: `Delivery #${del.id} assigned to missing rider #${del.riderUserId}.`,
      });
    }
  }

  return issues;
}



