import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGoogleMapsDirectionsUrl,
  calculateQuote,
  canRiderConfirmStep,
  computeFeedbackStats,
  createProofSnapshotDataUrl,
  detectCardBrand,
  formatProofSummary,
  getUnitsSold,
  luhn,
  triageSupportEmail,
  validateCardDetails,
  validateOnlineBankDetails,
} from './logic';
import type { CustomerFeedback, Order, Promo } from './types';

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

test('calculateQuote applies percentage promo and free delivery properly', () => {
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

