import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ShoppingBag,
  Smartphone,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useGoodFood } from '../store/GoodFoodContext';
import {
  detectCardBrand,
  FPX_BANKS,
  rm,
  validateCardDetails,
  validateOnlineBankDetails,
} from '../store/logic';
import type { Order, PaymentMethod } from '../store/types';

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  onOrderConfirmed: (order: Order) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  open,
  onClose,
  onOrderConfirmed,
}) => {
  const {
    me,
    cart,
    menu,
    orderMode,
    setOrderMode,
    promoPrefill,
    findPromo,
    quoteOrder,
    setCartQty,
    placeOrder,
    config,
  } = useGoodFood();

  const [address, setAddress] = useState(me?.address || '12 Jalan Ampang, Kuala Lumpur');
  const [promoCode, setPromoCode] = useState(promoPrefill);
  const [method, setMethod] = useState<PaymentMethod>('Credit / Debit Card');
  const [holderName, setHolderName] = useState(me?.name || '');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [fpxBank, setFpxBank] = useState<string>(FPX_BANKS[0]);
  const [fpxAccountRef, setFpxAccountRef] = useState('1142508891');
  const [ewalletProvider, setEwalletProvider] = useState<'Touch n Go' | 'GrabPay'>('Touch n Go');
  const [ewalletPhone, setEwalletPhone] = useState(me?.phone || '01150006131');
  const [confirmedProvider, setConfirmedProvider] = useState('');
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!open) return;
    setPromoCode(promoPrefill);
    setAddress(me?.address || '12 Jalan Ampang, Kuala Lumpur');
    setHolderName(me?.name || '');
    setEwalletPhone(me?.phone || '01150006131');
    setError('');
  }, [open, promoPrefill, me?.id, me?.address, me?.name, me?.phone]);

  if (!open) return null;

  const cartItems = Object.values(cart)
    .map((entry) => {
      const item = menu.find((m) => m.id === entry.itemId);
      if (!item) return null;
      const addonsUnit = entry.selectedAddonIds.reduce(
        (sum, id) => sum + (item.addons.find((a) => a.id === id)?.price ?? 0),
        0,
      );
      const addonNames = entry.selectedAddonIds
        .map((id) => item.addons.find((a) => a.id === id)?.name)
        .filter((x): x is string => Boolean(x));
      return {
        entry,
        item,
        unitPrice: item.price + addonsUnit,
        addonNames,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const quote = quoteOrder(promoCode);
  const promoObj = promoCode.trim() ? findPromo(promoCode) : null;

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (cartItems.length === 0) {
      setError('Your cart is empty.');
      return;
    }
    if (orderMode === 'Delivery' && address.trim().length < 5) {
      setError('Please enter a valid delivery address.');
      return;
    }
    if (promoCode.trim() && !promoObj) {
      setError('Promo code is invalid or expired. Try WELCOME10, FOOD15, or FREEDELIVERY.');
      return;
    }

    let last4 = '';
    let provider: string | undefined;
    if (method === 'Credit / Debit Card') {
      const res = validateCardDetails({ cardNumber, expiry, cvv, holderName });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      last4 = res.last4;
      provider = res.brand;
    } else if (method === 'Online Banking (FPX)') {
      const bankRes = validateOnlineBankDetails({ bankName: fpxBank, accountRef: fpxAccountRef });
      if (!bankRes.ok) {
        setError(bankRes.error);
        return;
      }
      last4 = bankRes.last4;
      provider = bankRes.bankLabel;
    } else if (method === 'E-Wallet (TnG / GrabPay)') {
      const digits = ewalletPhone.replace(/\D/g, '');
      if (digits.length < 8) {
        setError('Enter your registered E-Wallet mobile number.');
        return;
      }
      last4 = digits.slice(-4);
      provider = ewalletProvider;
    } else if (method === 'Cash on delivery' && !config.allowCod) {
      setError('Cash on delivery is currently disabled by Administrator.');
      return;
    }

    const order = placeOrder({
      address,
      promoCode,
      method,
      provider,
      last4,
    });
    if (order) {
      setConfirmedProvider(provider ? `${provider}${last4 ? ` •••• ${last4}` : ''}` : '');
      setConfirmedOrder(order);
    }
  };

  const handleClose = () => {
    setConfirmedOrder(null);
    setError('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Checkout"
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[28px] bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] shadow-2xl p-6">
        {confirmedOrder ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#F5297F]">
                Order Confirmed
              </p>
              <h2 className="text-2xl font-extrabold text-[#071C46] dark:text-white mt-1">
                Order #{confirmedOrder.id} is on the way!
              </h2>
              <p className="text-sm text-[#5D6581] dark:text-[#A1A1AA] mt-1">
                {confirmedOrder.mode} to {confirmedOrder.address}
              </p>
            </div>

            <div className="max-w-md mx-auto rounded-2xl bg-[#FAE3EB]/50 dark:bg-[#262632] p-4 text-left space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#5D6581] dark:text-[#A1A1AA]">Payment Method</span>
                <span className="font-bold text-[#071C46] dark:text-white text-right">
                  {method}
                  {confirmedProvider ? ` (${confirmedProvider})` : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5D6581] dark:text-[#A1A1AA]">Status</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {method === 'Cash on delivery' ? 'Pending Rider Collection' : 'Paid'}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#FABFD7]/50 dark:border-[#2D2D3A]">
                <span className="font-bold text-[#071C46] dark:text-white">Total</span>
                <span className="font-extrabold font-mono text-[#F5297F]">
                  {rm(confirmedOrder.total)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-5 py-2.5 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] text-sm font-bold text-[#071C46] dark:text-white cursor-pointer"
              >
                Continue Browsing
              </button>
              <button
                type="button"
                onClick={() => {
                  const ord = confirmedOrder;
                  handleClose();
                  onOrderConfirmed(ord);
                }}
                className="px-6 py-2.5 rounded-full bg-[#F5297F] text-white text-sm font-bold cursor-pointer"
              >
                Track Your Order
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} className="space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#F5297F]" />
                <h2 className="text-xl font-extrabold text-[#071C46] dark:text-white">
                  Your Cart & Checkout
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close checkout"
                className="p-2 rounded-full hover:bg-[#FAE3EB] dark:hover:bg-[#262632] text-[#5D6581] dark:text-[#A1A1AA] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cart Items */}
            {cartItems.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#5D6581] dark:text-[#A1A1AA]">
                Your cart is empty. Add dishes from the menu first.
              </div>
            ) : (
              <div className="divide-y divide-[#FABFD7]/50 dark:divide-[#2D2D3A] rounded-2xl border border-[#FABFD7]/60 dark:border-[#2D2D3A] px-4">
                {cartItems.map(({ entry, item, unitPrice, addonNames }) => (
                  <div key={item.id} className="py-3 flex items-center gap-3">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-xl object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-[#071C46] dark:text-white truncate">
                        {item.name}
                      </div>
                      {addonNames.length > 0 && (
                        <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA] truncate">
                          + {addonNames.join(', ')}
                        </div>
                      )}
                      <div className="text-xs font-mono font-bold text-[#F5297F]">
                        {rm(unitPrice * entry.qty)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.name} quantity`}
                        onClick={() => setCartQty(item.id, entry.qty - 1)}
                        className="w-7 h-7 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] flex items-center justify-center text-[#071C46] dark:text-white cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-bold tabular-nums">
                        {entry.qty}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase ${item.name} quantity`}
                        onClick={() => setCartQty(item.id, entry.qty + 1)}
                        className="w-7 h-7 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] flex items-center justify-center text-[#071C46] dark:text-white cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => setCartQty(item.id, 0)}
                        className="ml-1 p-1.5 text-[#5D6581] hover:text-[#F5297F] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Order Mode & Address */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-1.5">
                  Fulfillment Mode
                </span>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[#FAE3EB] dark:bg-[#262632]">
                  {(['Delivery', 'Dine In', 'Self Collect'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setOrderMode(m)}
                      className={`py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        orderMode === m
                          ? 'bg-[#071C46] text-white dark:bg-[#F5297F]'
                          : 'text-[#071C46] dark:text-[#A1A1AA]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-1.5">
                  Promo Code (WELCOME10, FOOD15, FREEDELIVERY)
                </label>
                <div className="relative">
                  <Tag className="w-4 h-4 text-[#F5297F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    placeholder="Enter promo code"
                    aria-label="Promo code"
                    className="w-full pl-9 pr-20 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm font-mono uppercase"
                  />
                  {promoObj && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      Applied ✓
                    </span>
                  )}
                </div>
              </div>
            </div>

            {orderMode === 'Delivery' && (
              <div>
                <label className="block text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-1.5">
                  Delivery Address
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street address, building, unit"
                  aria-label="Delivery address"
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
                />
              </div>
            )}

            {/* Payment Method */}
            <div>
              <span className="block text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-2">
                Payment Method
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(
                  [
                    {
                      id: 'Credit / Debit Card',
                      icon: <CreditCard className="w-4 h-4" />,
                      sub: 'Visa · Mastercard · Amex',
                    },
                    {
                      id: 'Online Banking (FPX)',
                      icon: <Building2 className="w-4 h-4" />,
                      sub: 'Maybank2u · CIMB · Public Bank · RHB',
                    },
                    {
                      id: 'E-Wallet (TnG / GrabPay)',
                      icon: <Smartphone className="w-4 h-4" />,
                      sub: 'Instant Wallet Pay',
                    },
                    {
                      id: 'Cash on delivery',
                      icon: <Banknote className="w-4 h-4" />,
                      sub: config.allowCod ? 'Pay rider cash on arrival' : 'Disabled',
                    },
                  ] as const
                ).map((opt) => {
                  const selected = method === opt.id;
                  const disabled = opt.id === 'Cash on delivery' && !config.allowCod;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        setMethod(opt.id);
                        setError('');
                      }}
                      className={`p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#F5297F] bg-[#FAE3EB]/55 dark:bg-[#F5297F]/15'
                          : 'border-[#FABFD7] dark:border-[#2D2D3A] hover:border-[#F5297F]/60'
                      } ${disabled ? 'opacity-45 cursor-not-allowed' : ''}`}
                    >
                      <div className="flex items-center gap-2 text-xs font-bold text-[#071C46] dark:text-white">
                        <span className="text-[#F5297F]">{opt.icon}</span>
                        <span>{opt.id}</span>
                      </div>
                      <div className="text-[11px] text-[#5D6581] dark:text-[#A1A1AA] mt-0.5">
                        {opt.sub}
                      </div>
                    </button>
                  );
                })}
              </div>

              {method === 'Credit / Debit Card' && (() => {
                const brand = detectCardBrand(cardNumber);
                return (
                  <div className="mt-3 p-4 rounded-2xl bg-[#FAE3EB]/35 dark:bg-[#262632] border border-[#FABFD7]/60 dark:border-[#2D2D3A] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#071C46] dark:text-white">
                          Card Details (Luhn Verified)
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#071C46] text-white text-[10px] font-extrabold uppercase tracking-wider">
                          {cardNumber.replace(/\D/g, '').length > 0 ? brand : 'VISA / MC'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setHolderName(me?.name || 'Abdelazim Omar');
                            setCardNumber('4242 4242 4242 4242');
                            setExpiry('12/29');
                            setCvv('842');
                            setError('');
                          }}
                          className="text-xs font-bold text-[#F5297F] hover:underline cursor-pointer"
                        >
                          Use Test Visa (4242)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setHolderName(me?.name || 'Abdelazim Omar');
                            setCardNumber('5555 5555 5555 4444');
                            setExpiry('11/28');
                            setCvv('619');
                            setError('');
                          }}
                          className="text-xs font-bold text-[#071C46] dark:text-[#FB9CBE] hover:underline cursor-pointer"
                        >
                          Use Mastercard
                        </button>
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={holderName}
                        onChange={(e) => setHolderName(e.target.value)}
                        placeholder="Cardholder Name"
                        aria-label="Cardholder Name"
                        className="px-3.5 py-2 rounded-xl border border-[#FABFD7] dark:border-[#3A3A48] bg-white dark:bg-[#121216] text-sm"
                      />
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="Visa (4...) or Mastercard (5...)"
                        aria-label="Card Number"
                        className="px-3.5 py-2 rounded-xl border border-[#FABFD7] dark:border-[#3A3A48] bg-white dark:bg-[#121216] text-sm font-mono"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={expiry}
                        onChange={(e) => setExpiry(e.target.value)}
                        placeholder="Expiry (MM/YY)"
                        aria-label="Expiry"
                        maxLength={5}
                        className="px-3.5 py-2 rounded-xl border border-[#FABFD7] dark:border-[#3A3A48] bg-white dark:bg-[#121216] text-sm font-mono"
                      />
                      <input
                        type="text"
                        value={cvv}
                        onChange={(e) => setCvv(e.target.value)}
                        placeholder="CVV"
                        aria-label="CVV"
                        maxLength={4}
                        className="px-3.5 py-2 rounded-xl border border-[#FABFD7] dark:border-[#3A3A48] bg-white dark:bg-[#121216] text-sm font-mono"
                      />
                    </div>
                  </div>
                );
              })()}

              {method === 'Online Banking (FPX)' && (
                <div className="mt-3 p-4 rounded-2xl bg-[#FAE3EB]/35 dark:bg-[#262632] border border-[#FABFD7]/60 dark:border-[#2D2D3A] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#071C46] dark:text-white">
                      Select Malaysian FPX Online Bank
                    </span>
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      Instant FPX
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {FPX_BANKS.map((bank) => (
                      <button
                        key={bank}
                        type="button"
                        onClick={() => {
                          setFpxBank(bank);
                          setError('');
                        }}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                          fpxBank === bank
                            ? 'bg-[#071C46] text-white dark:bg-[#F5297F]'
                            : 'bg-white dark:bg-[#121216] text-[#071C46] dark:text-[#E2E8F0] border border-[#FABFD7]/60 dark:border-[#3A3A48]'
                        }`}
                      >
                        {bank}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={fpxAccountRef}
                    onChange={(e) => setFpxAccountRef(e.target.value)}
                    placeholder="Account / FPX Reference ID (e.g. 1142508891)"
                    aria-label="FPX Account Reference"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#FABFD7] dark:border-[#3A3A48] bg-white dark:bg-[#121216] text-sm font-mono"
                  />
                </div>
              )}

              {method === 'E-Wallet (TnG / GrabPay)' && (
                <div className="mt-3 p-4 rounded-2xl bg-[#FAE3EB]/35 dark:bg-[#262632] border border-[#FABFD7]/60 dark:border-[#2D2D3A] space-y-2.5">
                  <div className="flex gap-2">
                    {(['Touch n Go', 'GrabPay'] as const).map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setEwalletProvider(w)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                          ewalletProvider === w
                            ? 'bg-[#071C46] text-white dark:bg-[#F5297F]'
                            : 'bg-white dark:bg-[#121216] text-[#071C46] dark:text-[#E2E8F0]'
                        }`}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                  <input
                    type="tel"
                    value={ewalletPhone}
                    onChange={(e) => setEwalletPhone(e.target.value)}
                    placeholder="Registered Wallet Mobile Number"
                    aria-label="Wallet mobile number"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#FABFD7] dark:border-[#3A3A48] bg-white dark:bg-[#121216] text-sm font-mono"
                  />
                </div>
              )}
            </div>

            {/* Order Summary */}
            <div className="p-4 rounded-2xl bg-[#FAE3EB]/45 dark:bg-[#262632] space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#5D6581] dark:text-[#A1A1AA]">Subtotal</span>
                <span className="font-mono font-semibold">{rm(quote.subtotal)}</span>
              </div>
              {quote.promoDiscount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Promo ({promoObj?.code})</span>
                  <span className="font-mono font-semibold">-{rm(quote.promoDiscount)}</span>
                </div>
              )}
              {quote.memberDiscount > 0 && (
                <div className="flex justify-between text-[#F5297F]">
                  <span>GOODFOOD+ Member (5%)</span>
                  <span className="font-mono font-semibold">-{rm(quote.memberDiscount)}</span>
                </div>
              )}
              {quote.studentDiscount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Verified Student (10%)</span>
                  <span className="font-mono font-semibold">-{rm(quote.studentDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#5D6581] dark:text-[#A1A1AA]">
                  Delivery Fee{me?.membershipTier === 'GOODFOOD+' && orderMode === 'Delivery' ? ' (GOODFOOD+)' : ''}
                </span>
                <span className="font-mono font-semibold">
                  {quote.deliveryFee === 0 ? 'Free' : rm(quote.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#FABFD7] dark:border-[#3A3A48] text-base font-extrabold">
                <span className="text-[#071C46] dark:text-white">Total to Pay</span>
                <span className="font-mono text-[#F5297F]">{rm(quote.total)}</span>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-[#F5297F]/10 text-[#F5297F] text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={cartItems.length === 0}
              className="w-full py-3.5 rounded-full bg-[#F5297F] hover:bg-[#d91e6d] disabled:opacity-50 text-white font-extrabold text-sm transition-colors cursor-pointer"
            >
              {method === 'Cash on delivery'
                ? `Place Order · ${rm(quote.total)}`
                : `Pay ${rm(quote.total)} & Place Order`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
