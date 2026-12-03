import type { CustomerFeedback, DeliveryStatus, Order, OrderMode, Promo } from './types';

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
}): { subtotal: number; discount: number; deliveryFee: number; total: number } {
  const baseDeliveryFee = params.mode === 'Delivery' && params.subtotal > 0 ? 4.0 : 0.0;
  const promo = params.promo && isPromoValid(params.promo) ? params.promo : null;
  const discount = promo ? Number(((params.subtotal * promo.pct) / 100).toFixed(2)) : 0;
  const deliveryFee = promo?.freeDelivery ? 0.0 : baseDeliveryFee;
  const total = Number(Math.max(0, params.subtotal - discount + deliveryFee).toFixed(2));
  return {
    subtotal: Number(params.subtotal.toFixed(2)),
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

