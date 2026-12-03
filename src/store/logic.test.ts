import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGoogleMapsDirectionsUrl,
  calculateQuote,
  canRiderConfirmStep,
  computeCashLogSummary,
  computeCrashLogSummary,
  computeFeedbackStats,
  createProofSnapshotDataUrl,
  detectCardBrand,
  detectDatabaseAnomalies,
  distributePostersToColumns,
  filterMenuByDietary,
  formatProofSummary,
  getBestsellingMenuItems,
  getMembershipPrice,
  getUnitsSold,
  luhn,
  triageSupportEmail,
  validateCardDetails,
  validateOnlineBankDetails,
  validateStudentVerificationInput,
} from './logic';
import { POSTER_IMAGES } from './seed';
import type {
  CashLogEntry,
  CrashLogEntry,
  CustomerFeedback,
  Delivery,
  MenuItem,
  Order,
  Payment,
  Promo,
} from './types';

test('luhn validates real test cards and rejects invalid digits', () => {
  assert.equal(luhn('4242424242424242'), true);
  assert.equal(luhn('4242 4242 4242 4241'), false);
  assert.equal(luhn('1234'), false);
});

test('validateCardDetails enforces holder, expiry, CVV, and extracts last4', () => {
  const valid = validateCardDetails({
    cardNumber: '4242 4242 4242 4242',
    expiry: '12/29',
    cvv: '842',
    holderName: 'Omar Ahmed',
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.last4, '4242');
  assert.equal(valid.brand, 'Visa');
  assert.equal(detectCardBrand('5555 5555 5555 4444'), 'Mastercard');

  const fpxValid = validateOnlineBankDetails({
    bankName: 'Maybank2u',
    accountRef: '1142508891',
  });
  assert.equal(fpxValid.ok, true);
  assert.equal(fpxValid.last4, '8891');
  assert.equal(fpxValid.bankLabel, 'Maybank2u');

  const fpxBad = validateOnlineBankDetails({
    bankName: 'CIMB Clicks',
    accountRef: '123',
  });
  assert.equal(fpxBad.ok, false);

  const expired = validateCardDetails({
    cardNumber: '4242424242424242',
    expiry: '01/20',
    cvv: '842',
    holderName: 'Omar Ahmed',
  });
  assert.equal(expired.ok, false);
});

test('calculateQuote applies promo, GOODFOOD+ membership, and verified student perks properly', () => {
  const pctPromo: Promo = {
    id: 1,
    code: 'WELCOME10',
    pct: 10,
    start: '2026-01-01',
    end: '2026-12-31',
    active: true,
  };
  const q1 = calculateQuote({ subtotal: 30, mode: 'Delivery', promo: pctPromo });
  assert.equal(q1.discount, 3);
  assert.equal(q1.deliveryFee, 4);
  assert.equal(q1.total, 31);

  const freeDel: Promo = {
    id: 3,
    code: 'FREEDELIVERY',
    pct: 0,
    freeDelivery: true,
    start: '2026-01-01',
    end: '2026-12-31',
    active: true,
  };
  const q2 = calculateQuote({ subtotal: 20, mode: 'Delivery', promo: freeDel });
  assert.equal(q2.deliveryFee, 0);
  assert.equal(q2.total, 20);

  // GOODFOOD+ member (5% + free delivery) + Verified Student (10%)
  const q3 = calculateQuote({
    subtotal: 40,
    mode: 'Delivery',
    isMember: true,
    isVerifiedStudent: true,
  });
  assert.equal(q3.memberDiscount, 2);
  assert.equal(q3.studentDiscount, 4);
  assert.equal(q3.discount, 6);
  assert.equal(q3.deliveryFee, 0);
  assert.equal(q3.total, 34);
});

test('getMembershipPrice lowers membership cost for verified students', () => {
  assert.equal(getMembershipPrice('Monthly', false), 9.9);
  assert.equal(getMembershipPrice('Monthly', true), 4.9);
  assert.equal(getMembershipPrice('Annual', false), 89);
  assert.equal(getMembershipPrice('Annual', true), 45);
});

test('validateStudentVerificationInput enforces accredited student emails and ID format', () => {
  assert.equal(
    validateStudentVerificationInput({
      university: 'Universiti Malaya',
      studentEmail: 'aina@siswa.um.edu.my',
      studentId: 'UM240812',
    }).ok,
    true,
  );
  assert.equal(
    validateStudentVerificationInput({
      university: 'Universiti Malaya',
      studentEmail: 'aina@gmail.com',
      studentId: 'UM240812',
    }).ok,
    false,
  );
  assert.equal(
    validateStudentVerificationInput({
      university: 'UM',
      studentEmail: 'aina@um.edu.my',
      studentId: 'UM240812',
    }).ok,
    false,
  );
  assert.equal(
    validateStudentVerificationInput({
      university: 'Universiti Malaya',
      studentEmail: 'aina@um.edu.my',
      studentId: '12',
    }).ok,
    false,
  );
});

test('filterMenuByDietary filters Halal, Vegetarian, and Non-Halal dishes cleanly', () => {
  const sample: MenuItem[] = [
    {
      id: 1,
      restId: 1,
      name: 'Chicken Rice',
      category: 'Rice Bowls',
      dietary: 'Halal',
      description: '',
      price: 12,
      available: true,
      imageUrl: '',
      calories: 500,
      prepTime: '15m',
      addons: [],
    },
    {
      id: 2,
      restId: 2,
      name: 'Veg Bowl',
      category: 'Plant-Based',
      dietary: 'Vegetarian',
      description: '',
      price: 14,
      available: true,
      imageUrl: '',
      calories: 400,
      prepTime: '12m',
      addons: [],
    },
    {
      id: 3,
      restId: 3,
      name: 'Tonkotsu Ramen',
      category: 'Noodles',
      dietary: 'Non-Halal',
      description: '',
      price: 22,
      available: true,
      imageUrl: '',
      calories: 700,
      prepTime: '15m',
      addons: [],
    },
  ];
  assert.equal(filterMenuByDietary(sample, 'All').length, 3);
  assert.equal(filterMenuByDietary(sample, 'Halal').map((x) => x.id).join(','), '1');
  assert.equal(filterMenuByDietary(sample, 'Vegetarian').map((x) => x.id).join(','), '2');
  assert.equal(filterMenuByDietary(sample, 'Non-Halal').map((x) => x.id).join(','), '3');
});

test('computeCashLogSummary aggregates COD collections, settlements, refunds, and pending COD', () => {
  const logs: CashLogEntry[] = [
    {
      id: 1,
      type: 'Manual Adjustment',
      amount: 100,
      actorName: 'Admin',
      note: 'Float',
      date: '2026-12-01',
      time: '08:00 AM',
    },
    {
      id: 2,
      type: 'COD Collection',
      amount: 35.5,
      actorName: 'Basim',
      note: 'Order #10',
      date: '2026-12-01',
      time: '12:00 PM',
    },
    {
      id: 3,
      type: 'Rider Settlement',
      amount: -35.5,
      actorName: 'Admin',
      note: 'Vault deposit',
      date: '2026-12-01',
      time: '09:00 PM',
    },
    {
      id: 4,
      type: 'Cash Refund',
      amount: -10,
      actorName: 'Admin',
      note: 'Refund',
      date: '2026-12-01',
      time: '09:15 PM',
    },
  ];
  const payments: Payment[] = [
    {
      id: 1,
      orderId: 101,
      method: 'Cash on delivery',
      status: 'Pending',
      last4: '',
      amount: 30.4,
      date: '2026-12-02',
    },
    {
      id: 2,
      orderId: 102,
      method: 'Credit / Debit Card',
      status: 'Paid',
      last4: '4242',
      amount: 50,
      date: '2026-12-02',
    },
  ];
  const sum = computeCashLogSummary(logs, payments);
  assert.equal(sum.codCollected, 35.5);
  assert.equal(sum.riderSettlements, -35.5);
  assert.equal(sum.cashRefunds, 10);
  assert.equal(sum.manualAdjustments, 100);
  assert.equal(sum.netCashBalance, 90);
  assert.equal(sum.pendingCod, 30.4);
});

test('distributePostersToColumns includes all 33 login poster assets across 4 columns', () => {
  const cols = distributePostersToColumns(POSTER_IMAGES, 4);
  assert.equal(cols.length, 4);
  const flat = cols.flat();
  assert.equal(flat.length, POSTER_IMAGES.length);
  assert.equal(new Set(flat).size, 33);
});

test('getUnitsSold ignores cancelled orders', () => {
  const orders: Order[] = [
    {
      id: 1,
      customerId: 6,
      restId: 1,
      date: '2026-12-01',
      time: '12:00',
      address: 'KL',
      mode: 'Delivery',
      deliveryFee: 4,
      total: 24,
      status: 'Delivered',
      lines: [{ itemId: 1, qty: 2, price: 10 }],
    },
    {
      id: 2,
      customerId: 6,
      restId: 1,
      date: '2026-12-01',
      time: '12:15',
      address: 'KL',
      mode: 'Delivery',
      deliveryFee: 4,
      total: 14,
      status: 'Cancelled',
      lines: [{ itemId: 1, qty: 5, price: 10 }],
    },
  ];
  const sold = getUnitsSold(orders);
  assert.equal(sold[1], 2);
});

test('buildGoogleMapsDirectionsUrl encodes destination properly', () => {
  const url = buildGoogleMapsDirectionsUrl('12 Jalan Ampang, Kuala Lumpur');
  assert.ok(url.startsWith('https://www.google.com/maps/dir/'));
  assert.ok(url.includes('destination=12+Jalan+Ampang'));
  assert.ok(url.includes('travelmode=driving'));
});

test('triageSupportEmail classifies payment and delivery tickets accurately', () => {
  const pay = triageSupportEmail('Charged twice', 'My card was charged twice for order 4');
  assert.equal(pay.priority, 'High');
  assert.equal(pay.category, 'Payment & Billing');

  const del = triageSupportEmail('Rider late', 'My order is late and missing chili');
  assert.equal(del.priority, 'High');
  assert.equal(del.category, 'Delivery & Order Quality');
});

test('canRiderConfirmStep enforces pickup and dropoff photo proof', () => {
  assert.equal(canRiderConfirmStep({ status: 'Assigned' }).ok, false);
  assert.equal(
    canRiderConfirmStep({ status: 'Assigned', pickupPhotoUrl: 'data:image/jpeg;base64,abc' }).ok,
    true,
  );
  assert.equal(
    canRiderConfirmStep({ status: 'Picked up', pickupPhotoUrl: 'data:image/jpeg;base64,abc' }).ok,
    false,
  );
  assert.equal(
    canRiderConfirmStep({
      status: 'Picked up',
      pickupPhotoUrl: 'data:image/jpeg;base64,abc',
      dropoffPhotoUrl: 'data:image/jpeg;base64,def',
    }).ok,
    true,
  );
});

test('computeFeedbackStats aggregates overall and dish-specific averages cleanly', () => {
  const sample: CustomerFeedback[] = [
    {
      id: 1,
      userId: 6,
      userName: 'Omar',
      dishId: 1,
      rating: 5,
      category: 'Food Quality',
      comment: 'Great',
      date: '2026-12-01',
    },
    {
      id: 2,
      userId: 6,
      userName: 'Omar',
      dishId: 1,
      rating: 4,
      category: 'Packaging',
      comment: 'Good',
      date: '2026-12-01',
    },
    {
      id: 3,
      userId: 6,
      userName: 'Omar',
      dishId: 3,
      rating: 3,
      category: 'Delivery Speed',
      comment: 'Ok',
      date: '2026-12-01',
    },
  ];
  assert.deepEqual(computeFeedbackStats(sample, 1), { average: 4.5, count: 2 });
  assert.deepEqual(computeFeedbackStats(sample), { average: 4.0, count: 3 });
  assert.deepEqual(computeFeedbackStats(sample, 99), { average: 0, count: 0 });
});

test('createProofSnapshotDataUrl produces valid SVG data URI with escaped metadata', () => {
  const url = createProofSnapshotDataUrl({
    stage: 'dropoff',
    orderId: 109,
    location: '12 Jalan Ampang <Lobby>',
    timestamp: '01:15 PM',
    handoff: 'Left at doorstep',
    note: 'Bench & mat',
  });
  assert.ok(url.startsWith('data:image/svg+xml;charset=utf-8,'));
  const decoded = decodeURIComponent(url.replace('data:image/svg+xml;charset=utf-8,', ''));
  assert.ok(decoded.includes('ORDER #109'));
  assert.ok(decoded.includes('DOORSTEP DROP-OFF PROOF'));
  assert.ok(decoded.includes('Bench &amp; mat'));
  assert.ok(!decoded.includes('<Lobby>'));
});

test('formatProofSummary summarizes pickup and dropoff timestamps clearly', () => {
  assert.equal(formatProofSummary({}), 'No proof photos attached yet');
  assert.equal(
    formatProofSummary({
      pickupPhotoUrl: 'data:image/svg+xml,abc',
      pickupPhotoAt: '12:10 PM',
    }),
    'Pickup proof (12:10 PM)',
  );
  assert.equal(
    formatProofSummary({
      pickupPhotoUrl: 'data:image/svg+xml,abc',
      pickupPhotoAt: '12:10 PM',
      dropoffPhotoUrl: 'data:image/svg+xml,def',
      dropoffPhotoAt: '12:35 PM',
      dropoffHandoff: 'Left at doorstep',
    }),
    'Pickup proof (12:10 PM) · Drop-off proof (12:35 PM) · Left at doorstep',
  );
});

test('getBestsellingMenuItems ranks available dishes by sold count respecting dietary label', () => {
  const menu: MenuItem[] = [
    {
      id: 1,
      restId: 1,
      name: 'Chicken Rice',
      category: 'Rice Bowls',
      dietary: 'Halal',
      description: '',
      price: 12.9,
      available: true,
      imageUrl: '',
      calories: 600,
      prepTime: '15m',
      addons: [],
    },
    {
      id: 2,
      restId: 1,
      name: 'Nasi Lemak',
      category: 'Rice Bowls',
      dietary: 'Halal',
      description: '',
      price: 13.5,
      available: true,
      imageUrl: '',
      calories: 650,
      prepTime: '14m',
      addons: [],
    },
    {
      id: 3,
      restId: 2,
      name: 'Veg Bowl',
      category: 'Plant-Based',
      dietary: 'Vegetarian',
      description: '',
      price: 15.5,
      available: true,
      imageUrl: '',
      calories: 540,
      prepTime: '14m',
      addons: [],
    },
  ];
  const orders: Order[] = [
    {
      id: 1,
      customerId: 6,
      restId: 1,
      date: '2026-12-01',
      time: '12:00',
      address: 'KL',
      mode: 'Delivery',
      deliveryFee: 4,
      total: 40,
      status: 'Delivered',
      lines: [
        { itemId: 2, qty: 4, price: 13.5 },
        { itemId: 1, qty: 1, price: 12.9 },
      ],
    },
  ];
  const topAll = getBestsellingMenuItems(menu, orders, 'All', 2);
  assert.equal(topAll[0].id, 2);
  assert.equal(topAll[0].soldCount, 4);
  const topVeg = getBestsellingMenuItems(menu, orders, 'Vegetarian', 2);
  assert.equal(topVeg.length, 1);
  assert.equal(topVeg[0].id, 3);
});

test('computeCrashLogSummary and detectDatabaseAnomalies report open alerts and orphan references', () => {
  const logs: CrashLogEntry[] = [
    {
      id: 1,
      code: 'DB_LOCK',
      severity: 'Critical',
      table: 'Orders',
      operation: 'UPDATE',
      message: 'Lock timeout',
      stackSummary: 'trace',
      date: '2026-12-02',
      timestamp: '10:00 AM',
      status: 'Open',
    },
    {
      id: 2,
      code: 'REPLICA_LAG',
      severity: 'Error',
      table: 'Payments',
      operation: 'SELECT',
      message: 'Lag',
      stackSummary: 'trace',
      date: '2026-12-02',
      timestamp: '09:00 AM',
      status: 'Resolved',
    },
  ];
  const summary = computeCrashLogSummary(logs);
  assert.equal(summary.total, 2);
  assert.equal(summary.open, 1);
  assert.equal(summary.resolved, 1);
  assert.equal(summary.criticalOpen, 1);

  const anomalies = detectDatabaseAnomalies({
    users: [],
    menu: [],
    orders: [
      {
        id: 101,
        customerId: 999,
        restId: 1,
        date: '2026-12-02',
        time: '12:00',
        address: 'KL',
        mode: 'Delivery',
        deliveryFee: 4,
        total: 10,
        status: 'Pending',
        lines: [],
      },
    ],
    payments: [],
    deliveries: [] as Delivery[],
  });
  assert.equal(anomalies.length, 1);
  assert.equal(anomalies[0].code, 'FK_ORPHAN_CUSTOMER');
});

