import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  Heart,
  Home,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  MapPin,
  MessageSquare,
  Minus,
  Plus,
  ReceiptText,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  Tag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useGoodFood } from '../store/GoodFoodContext';
import {
  computeFeedbackStats,
  filterMenuByDietary,
  formatProofSummary,
  getUnitsSold,
  isPromoValid,
  rm,
} from '../store/logic';
import { IMG_HERO_FEAST } from '../store/seed';
import {
  DIETARY_LABELS,
  FEEDBACK_CATEGORIES,
  type Delivery,
  type DietaryLabel,
  type FeedbackCategory,
  type FeedbackTarget,
  type MenuItem,
  type Order,
  type OrderStatus,
} from '../store/types';
import { AccountProfileView } from './AccountProfileView';
import { CheckoutModal } from './CheckoutModal';
import { CommunitySpaceView } from './CommunitySpaceView';
import { CustomerSupportAndFeedbackView } from './CustomerSupportAndFeedbackView';
import { DayNightSwitch } from './DayNightSwitch';
import { FoodRecommenderBot } from './FoodRecommenderBot';
import { GoodFoodLogo } from './GoodFoodLogo';
import { MagneticBottomDock, type DockNavItem } from './MagneticDock';
import { MembershipAndStudentPanel } from './MembershipAndStudentPanel';
import { ProofViewerModal } from './ProofOfDeliveryModal';

type CustomerTab = 'home' | 'menu' | 'community' | 'orders' | 'offers' | 'profile' | 'support';

const TRACKING_STEPS: OrderStatus[] = [
  'Pending',
  'Preparing',
  'Out for delivery',
  'Delivered',
];

const DIETARY_TAG_CLASS: Record<DietaryLabel, string> = {
  Halal: 'bg-emerald-600/90 text-white',
  Vegetarian: 'bg-amber-600/90 text-white',
  'Non-Halal': 'bg-rose-700/90 text-white',
};

export const CustomerShell: React.FC = () => {
  const {
    me,
    menu,
    restaurants,
    orders,
    deliveries,
    users,
    promos,
    tickets,
    payments,
    feedback,
    cart,
    cartCount,
    cartSubtotal,
    favourites,
    orderMode,
    setOrderMode,
    setPromoPrefill,
    addToCart,
    toggleFavourite,
    submitFeedback,
    showToast,
  } = useGoodFood();

  const [tab, setTab] = useState<CustomerTab>('home');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All Items');
  const [dietaryFilter, setDietaryFilter] = useState<'All' | DietaryLabel>(me?.dietaryPref ?? 'All');
  const [sortBy, setSortBy] = useState<'popular' | 'low' | 'high'>('popular');
  const [availableOnly, setAvailableOnly] = useState(true);
  const [restFilter, setRestFilter] = useState<number | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showNotices, setShowNotices] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);
  const [dishQty, setDishQty] = useState(1);
  const [dishAddons, setDishAddons] = useState<string[]>([]);
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);
  const [proofDelivery, setProofDelivery] = useState<Delivery | null>(null);
  const [foodBotOpen, setFoodBotOpen] = useState(false);

  // Dish review state (inside dish modal)
  const [dishRating, setDishRating] = useState(5);
  const [dishReviewCategory, setDishReviewCategory] = useState<FeedbackCategory>('Food Quality');
  const [dishReviewComment, setDishReviewComment] = useState('');

  // Order review modal state (from Orders tab)
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [orderRating, setOrderRating] = useState(5);
  const [orderReviewCat, setOrderReviewCat] = useState<FeedbackCategory>('Food Quality');
  const [orderReviewTarget, setOrderReviewTarget] = useState<FeedbackTarget>('Both');
  const [orderReviewComment, setOrderReviewComment] = useState('');

  useEffect(() => {
    setDietaryFilter(me?.dietaryPref ?? 'All');
  }, [me?.id, me?.dietaryPref]);

  const soldMap = useMemo(() => getUnitsSold(orders), [orders]);
  const myFavs = me ? favourites[me.id] ?? [] : [];
  const myOrders = useMemo(
    () => orders.filter((o) => o.customerId === me?.id),
    [orders, me],
  );
  const myTickets = useMemo(
    () => tickets.filter((t) => t.userId === me?.id),
    [tickets, me],
  );

  const categories = useMemo(
    () => ['All Items', ...Array.from(new Set(menu.map((m) => m.category)))],
    [menu],
  );

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    const dietaryMatched = filterMenuByDietary(menu, dietaryFilter);
    const list = dietaryMatched.filter((m) => {
      const restName = restaurants.find((r) => r.id === m.restId)?.name ?? '';
      return (
        (category === 'All Items' || m.category === category) &&
        (!availableOnly || m.available) &&
        (restFilter === null || m.restId === restFilter) &&
        `${m.name} ${m.category} ${m.dietary} ${m.description} ${restName}`.toLowerCase().includes(q)
      );
    });
    list.sort((a, b) => {
      if (sortBy === 'low') return a.price - b.price;
      if (sortBy === 'high') return b.price - a.price;
      return (soldMap[b.id] ?? 0) - (soldMap[a.id] ?? 0) || a.id - b.id;
    });
    return list;
  }, [menu, restaurants, category, dietaryFilter, availableOnly, restFilter, search, sortBy, soldMap]);

  const activeNotices = useMemo(
    () => [
      ...myOrders
        .filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled')
        .map((o) => ({
          id: `o-${o.id}`,
          title: `Order #${o.id} · ${o.status}`,
          detail: `${o.mode} · ${rm(o.total)}`,
          go: () => {
            setShowNotices(false);
            setTab('orders');
          },
        })),
      ...myTickets
        .filter((t) => t.status !== 'Open')
        .map((t) => ({
          id: `t-${t.id}`,
          title: `Ticket #${t.id} · ${t.status}`,
          detail: t.subject,
          go: () => {
            setShowNotices(false);
            setTab('support');
          },
        })),
    ],
    [myOrders, myTickets],
  );

  const openDishModal = (item: MenuItem) => {
    setSelectedDish(item);
    setDishQty(1);
    setDishAddons([]);
    setDishRating(5);
    setDishReviewCategory('Food Quality');
    setDishReviewComment('');
  };

  const handleAddFromModal = () => {
    if (!selectedDish) return;
    addToCart(selectedDish.id, dishQty, dishAddons);
    setSelectedDish(null);
  };

  const dockItems: DockNavItem[] = [
    { id: 'home', label: 'Home', icon: <Home className="w-5 h-5" /> },
    { id: 'menu', label: 'Menu', icon: <LayoutGrid className="w-5 h-5" /> },
    { id: 'community', label: 'Lounge', icon: <MessageSquare className="w-5 h-5" /> },
    {
      id: 'orders',
      label: 'Orders',
      icon: <ReceiptText className="w-5 h-5" />,
      badge: myOrders.filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled').length,
    },
    { id: 'offers', label: 'Offers', icon: <Tag className="w-5 h-5" /> },
    { id: 'profile', label: 'Profile', icon: <UserIcon className="w-5 h-5" /> },
  ];

  const firstName = me?.name.split(' ')[0] ?? 'Foodie';

  return (
    <div className="min-h-screen bg-[#FEFDFD] dark:bg-[#121216] text-[#071C46] dark:text-[#F8FAFC] pb-28">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#FEFDFD]/95 dark:bg-[#121216]/95 border-b border-[#FABFD7]/50 dark:border-[#2D2D3A]">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => setTab('home')}
            className="cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F5297F] rounded-lg shrink-0"
          >
            <GoodFoodLogo size={26} />
          </button>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <DayNightSwitch className="scale-90 sm:scale-100 origin-right" />

            <button
              type="button"
              onClick={() => setTab('support')}
              aria-label="AI Support and Feedback"
              title="AI Support & Feedback"
              className="inline-flex items-center gap-1.5 p-2 sm:px-3 sm:py-2 rounded-2xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/70 dark:border-[#2D2D3A] text-[#071C46] dark:text-[#E2E8F0] hover:border-[#F5297F] cursor-pointer text-xs font-bold"
            >
              <LifeBuoy className="w-4 h-4 text-[#F5297F]" />
              <span className="hidden md:inline">AI Care</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotices((n) => !n)}
                aria-label="Notifications"
                className="relative p-2 sm:p-2.5 rounded-2xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/70 dark:border-[#2D2D3A] text-[#071C46] dark:text-[#E2E8F0] hover:border-[#F5297F] cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {activeNotices.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#F5297F] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {activeNotices.length}
                  </span>
                )}
              </button>

              {showNotices && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] shadow-xl p-3 z-40">
                  <div className="text-xs font-extrabold text-[#071C46] dark:text-white mb-2">
                    Live Updates
                  </div>
                  {activeNotices.length === 0 ? (
                    <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA] py-2">
                      You are all caught up.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {activeNotices.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={n.go}
                          className="w-full text-left p-2 rounded-xl hover:bg-[#FAE3EB]/60 dark:hover:bg-[#262632] cursor-pointer"
                        >
                          <div className="text-xs font-bold text-[#071C46] dark:text-white">
                            {n.title}
                          </div>
                          <div className="text-[11px] text-[#5D6581] dark:text-[#A1A1AA]">
                            {n.detail}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                if (cartCount === 0) {
                  showToast('Your cart is empty. Tap + on any dish to add it.');
                  return;
                }
                setCheckoutOpen(true);
              }}
              aria-label="Open shopping cart"
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 rounded-full bg-[#F5297F] hover:bg-[#d91e6d] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="tabular-nums sm:hidden">{cartCount}</span>
              <span className="tabular-nums hidden sm:inline">
                Cart ({cartCount}){cartCount > 0 ? ` · ${rm(cartSubtotal)}` : ''}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-5 space-y-6">
        {(tab === 'home' || tab === 'menu') && (
          <>
            {tab === 'home' && (
              <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#5D6581] dark:text-[#A1A1AA]">
                    Hi, {firstName} — delivering to {me?.address || 'Kuala Lumpur'}
                  </p>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#071C46] dark:text-white mt-0.5 text-balance">
                    Crispy. Juicy. Always Delicious.
                  </h1>
                </div>

                {/* Fulfillment Mode Picker */}
                <div className="inline-flex p-1 rounded-full bg-[#FAE3EB] dark:bg-[#1C1C24] border border-[#FABFD7]/50 dark:border-[#2D2D3A] self-start">
                  {(['Delivery', 'Dine In', 'Self Collect'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setOrderMode(m)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        orderMode === m
                          ? 'bg-[#071C46] text-white dark:bg-[#F5297F]'
                          : 'text-[#071C46] dark:text-[#A1A1AA]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Search + Filter Row */}
            <div className="flex items-center gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#5D6581] dark:text-[#A1A1AA] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search chicken rice, noodles, sambal, drinks..."
                  aria-label="Search dishes"
                  className="w-full pl-11 pr-10 py-3 rounded-full bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] text-sm focus:outline-none focus:border-[#071C46] dark:focus:border-[#F5297F]"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#5D6581] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowFilters(true)}
                aria-label="Sort and filter"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] text-xs font-bold hover:border-[#F5297F] cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-4 h-4 text-[#F5297F]" />
                <span>Filter</span>
              </button>
            </div>

            {tab === 'home' && (
              /* Hero Promo Banner */
              <section className="relative rounded-[28px] overflow-hidden bg-[#071C46] text-white grid md:grid-cols-2 items-stretch border border-[#FABFD7]/40 dark:border-[#2D2D3A]">
                <div className="p-6 sm:p-8 flex flex-col justify-center gap-3 z-10">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#FB9CBE]">
                    Hot & Fresh Kitchen
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight text-balance">
                    Crave the authentic GOODFOOD taste!
                  </h2>
                  <p className="text-sm text-[#FAE3EB]/85 max-w-md">
                    Use code <span className="font-mono font-bold text-[#FB9CBE]">WELCOME10</span> for
                    10% off or <span className="font-mono font-bold text-[#FB9CBE]">FREEDELIVERY</span>{' '}
                    at checkout.
                  </p>
                  <div className="pt-1 flex flex-wrap items-center gap-2.5 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => setTab('menu')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F5297F] hover:bg-[#d91e6d] text-white text-sm font-bold cursor-pointer"
                    >
                      <span>Order Now</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPromoPrefill('WELCOME10');
                        showToast('Promo code WELCOME10 ready for checkout.');
                      }}
                      className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
                    >
                      Apply WELCOME10
                    </button>
                    <button
                      type="button"
                      onClick={() => setFoodBotOpen(true)}
                      className="px-4 py-2.5 rounded-full bg-[#FB9CBE] text-[#071C46] hover:bg-white text-xs font-extrabold cursor-pointer"
                    >
                      Ask FoodBot AI
                    </button>
                  </div>
                </div>
                <div className="relative min-h-[200px] md:min-h-[250px]">
                  <img
                    src={IMG_HERO_FEAST}
                    alt="Malaysian street food feast spread"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#071C46] via-[#071C46]/30 to-transparent md:block hidden" />
                </div>
              </section>
            )}

            {/* Circular Categories Row */}
            <section aria-label="Categories" className="flex items-center gap-3 overflow-x-auto pb-1">
              {categories.map((cat) => {
                const sample = menu.find((m) => m.category === cat);
                const selected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
                  >
                    <span
                      className={`w-16 h-16 rounded-full p-1 border-2 transition-colors overflow-hidden flex items-center justify-center ${
                        selected
                          ? 'border-[#F5297F] bg-[#FB9CBE]/30'
                          : 'border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#1C1C24]'
                      }`}
                    >
                      {sample ? (
                        <img
                          src={sample.imageUrl}
                          alt={cat}
                          referrerPolicy="no-referrer"
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <LayoutGrid className="w-6 h-6 text-[#F5297F]" />
                      )}
                    </span>
                    <span
                      className={`text-xs font-bold whitespace-nowrap ${
                        selected
                          ? 'text-[#F5297F]'
                          : 'text-[#071C46] dark:text-[#A1A1AA]'
                      }`}
                    >
                      {cat}
                    </span>
                  </button>
                );
              })}
            </section>

            {/* Dietary Classification Filter Strip */}
            <section
              aria-label="Dietary filter"
              className="flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                {(['All', ...DIETARY_LABELS] as const).map((label) => {
                  const selected = dietaryFilter === label;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setDietaryFilter(label)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#071C46] text-white dark:bg-[#F5297F]'
                          : 'bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] text-[#071C46] dark:text-[#E2E8F0] hover:border-[#F5297F]'
                      }`}
                    >
                      {label === 'All' ? 'All Dietary' : label}
                    </button>
                  );
                })}
              </div>
              <span className="text-xs font-semibold text-[#5D6581] dark:text-[#A1A1AA] tabular-nums">
                {filteredMenu.length} {filteredMenu.length === 1 ? 'item' : 'items'}
              </span>
            </section>

            {/* Popular Dishes Grid */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-extrabold text-[#071C46] dark:text-white">
                  {category === 'All Items' ? 'Popular Dishes & Drinks' : category}
                </h2>
                {tab === 'home' && (
                  <button
                    type="button"
                    onClick={() => setTab('menu')}
                    className="text-xs font-bold text-[#F5297F] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>View All</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {filteredMenu.length === 0 ? (
                <div className="p-8 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] text-center space-y-3">
                  <p className="text-sm text-[#5D6581] dark:text-[#A1A1AA]">
                    No dishes or drinks match your search or dietary filters.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setCategory('All Items');
                      setDietaryFilter('All');
                      setRestFilter(null);
                      setAvailableOnly(true);
                    }}
                    className="px-4 py-2 rounded-full border border-[#F5297F] text-xs font-bold text-[#F5297F] cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredMenu.map((item) => {
                    const isFav = myFavs.includes(item.id);
                    const inCartQty = cart[item.id]?.qty ?? 0;
                    const soldCount = soldMap[item.id] ?? 0;
                    const ratingStats = computeFeedbackStats(feedback, item.id);
                    const restName =
                      restaurants.find((r) => r.id === item.restId)?.name ?? 'Pelita Restaurant';

                    return (
                      <article
                        key={item.id}
                        className="rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/70 dark:border-[#2D2D3A] overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5"
                      >
                        <div className="relative h-44 bg-[#FAE3EB]/30 dark:bg-[#262632]">
                          <button
                            type="button"
                            onClick={() => openDishModal(item)}
                            className="w-full h-full block cursor-pointer"
                            aria-label={`Inspect ${item.name}`}
                          >
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </button>
                          <span
                            className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide shadow ${DIETARY_TAG_CLASS[item.dietary]}`}
                          >
                            {item.dietary}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleFavourite(item.id)}
                            aria-label={isFav ? `Remove ${item.name} from favourites` : `Add ${item.name} to favourites`}
                            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/95 dark:bg-[#1C1C24]/95 flex items-center justify-center shadow cursor-pointer"
                          >
                            <Heart
                              className={`w-4 h-4 ${
                                isFav ? 'fill-[#F5297F] text-[#F5297F]' : 'text-[#5D6581]'
                              }`}
                            />
                          </button>
                        </div>

                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                          <div>
                            <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#5D6581] dark:text-[#A1A1AA]">
                              <span className="truncate">
                                {item.category} · {restName}
                              </span>
                              {ratingStats.count > 0 && (
                                <span className="inline-flex items-center gap-0.5 font-bold text-[#071C46] dark:text-white shrink-0">
                                  <Star className="w-3 h-3 text-[#F5297F] fill-[#F5297F]" />
                                  <span className="tabular-nums">{ratingStats.average.toFixed(1)}</span>
                                  <span className="text-[#5D6581] dark:text-[#A1A1AA]">
                                    ({ratingStats.count})
                                  </span>
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => openDishModal(item)}
                              className="text-left text-base font-extrabold text-[#071C46] dark:text-white mt-0.5 hover:text-[#F5297F] cursor-pointer"
                            >
                              {item.name}
                            </button>
                            <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA] line-clamp-2 mt-1">
                              {item.description}
                            </p>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-[#FABFD7]/35 dark:border-[#2D2D3A]">
                            <div>
                              <div className="text-base font-extrabold font-mono text-[#071C46] dark:text-white">
                                {rm(item.price)}
                              </div>
                              <div className="text-[11px] text-[#5D6581] dark:text-[#A1A1AA] flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                <span>{item.prepTime}</span>
                                {soldCount > 0 && (
                                  <>
                                    <span>·</span>
                                    <span>{soldCount} ordered</span>
                                  </>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={!item.available}
                              onClick={() => addToCart(item.id, 1)}
                              aria-label={`Add ${item.name} to cart`}
                              className="relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F5297F] hover:bg-[#d91e6d] disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                            >
                              <Plus className="w-4 h-4" />
                              <span>{inCartQty > 0 ? `Add (${inCartQty})` : 'Add'}</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {/* Community Space Tab */}
        {tab === 'community' && <CommunitySpaceView onSelectDish={openDishModal} />}

        {/* Orders & Live Tracking Tab */}
        {tab === 'orders' && (
          <section className="space-y-4">
            <h1 className="text-2xl font-extrabold text-[#071C46] dark:text-white">
              Your Orders & Live Tracking
            </h1>
            {myOrders.length === 0 ? (
              <div className="p-8 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] text-center">
                <p className="text-sm text-[#5D6581] dark:text-[#A1A1AA]">
                  No orders yet. Add a dish from the menu!
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {myOrders.map((o) => {
                  const pay = payments.find((p) => p.orderId === o.id);
                  const delivery = deliveries.find((d) => d.orderId === o.id);
                  const rider = users.find((u) => u.id === delivery?.riderUserId);
                  const hasProof = Boolean(delivery?.pickupPhotoUrl || delivery?.dropoffPhotoUrl);
                  const stepIdx = TRACKING_STEPS.indexOf(o.status);
                  return (
                    <div
                      key={o.id}
                      className="p-5 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/70 dark:border-[#2D2D3A] space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-base font-extrabold text-[#071C46] dark:text-white">
                            Order #{o.id} · <span className="font-mono text-[#F5297F]">{rm(o.total)}</span>
                          </div>
                          <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA] mt-0.5">
                            {o.date} · {o.time} · {o.mode} · {o.address}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#FAE3EB] dark:bg-[#262632] text-[#071C46] dark:text-[#FB9CBE]">
                            {o.status}
                          </span>
                          {o.status === 'Delivered' && (
                            <button
                              type="button"
                              onClick={() => {
                                setReviewOrder(o);
                                setOrderRating(5);
                                setOrderReviewCat('Food Quality');
                                setOrderReviewTarget('Both');
                                setOrderReviewComment('');
                              }}
                              className="inline-flex items-center gap-1 text-xs font-bold text-[#071C46] dark:text-[#FB9CBE] hover:text-[#F5297F] cursor-pointer"
                            >
                              <Star className="w-3.5 h-3.5 text-[#F5297F]" />
                              <span>Rate & Review</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setTrackingOrder(o)}
                            className="text-xs font-bold text-[#F5297F] hover:underline cursor-pointer"
                          >
                            Details
                          </button>
                        </div>
                      </div>

                      {/* Timeline Progress */}
                      {o.status !== 'Cancelled' && (
                        <div className="grid grid-cols-4 gap-2 pt-1">
                          {TRACKING_STEPS.map((st, idx) => {
                            const done = stepIdx >= idx;
                            return (
                              <div key={st} className="space-y-1.5">
                                <div
                                  className={`h-1.5 rounded-full ${
                                    done
                                      ? 'bg-[#F5297F]'
                                      : 'bg-[#FAE3EB] dark:bg-[#262632]'
                                  }`}
                                />
                                <div
                                  className={`text-[11px] font-semibold truncate ${
                                    done
                                      ? 'text-[#071C46] dark:text-white'
                                      : 'text-[#5D6581] dark:text-[#A1A1AA]'
                                  }`}
                                >
                                  {st}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA] flex flex-wrap gap-x-4 gap-y-1">
                        <span>
                          Items:{' '}
                          {o.lines
                            .map((l) => `${menu.find((m) => m.id === l.itemId)?.name ?? 'Item'} ×${l.qty}`)
                            .join(', ')}
                        </span>
                        {pay && (
                          <span>
                            Payment: {pay.method} ({pay.status}
                            {pay.last4 ? ` •••• ${pay.last4}` : ''})
                          </span>
                        )}
                      </div>

                      {delivery && hasProof && (
                        <div className="pt-3 border-t border-[#FABFD7]/40 dark:border-[#2D2D3A] flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex items-center gap-1.5 shrink-0">
                              {delivery.pickupPhotoUrl && (
                                <img
                                  src={delivery.pickupPhotoUrl}
                                  alt={`Pickup proof for Order #${o.id}`}
                                  referrerPolicy="no-referrer"
                                  className="w-12 h-9 rounded-lg object-cover border border-[#FABFD7]/80 dark:border-[#2D2D3A]"
                                />
                              )}
                              {delivery.dropoffPhotoUrl && (
                                <img
                                  src={delivery.dropoffPhotoUrl}
                                  alt={`Drop-off proof for Order #${o.id}`}
                                  referrerPolicy="no-referrer"
                                  className="w-12 h-9 rounded-lg object-cover border border-emerald-500/50"
                                />
                              )}
                            </div>
                            <div className="min-w-0 text-xs">
                              <div className="font-bold text-[#071C46] dark:text-white flex items-center gap-1">
                                <Camera className="w-3.5 h-3.5 text-[#F5297F] shrink-0" />
                                <span className="truncate">
                                  Proof of Delivery · Rider: {rider?.name ?? 'Assigned'}
                                </span>
                              </div>
                              <div className="text-[#5D6581] dark:text-[#A1A1AA] truncate">
                                {formatProofSummary(delivery)}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => setProofDelivery(delivery)}
                            aria-label={`View proof of delivery for Order #${o.id}`}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] hover:border-[#F5297F] text-xs font-bold cursor-pointer shrink-0"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#F5297F]" />
                            <span>View Proof</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Offers, Membership & Student Perks Tab */}
        {tab === 'offers' && (
          <section className="space-y-6">
            <h1 className="text-2xl font-extrabold text-[#071C46] dark:text-white">
              GOODFOOD+, Student Perks & Promos
            </h1>

            <MembershipAndStudentPanel />

            <div className="space-y-3">
              <h2 className="text-lg font-extrabold text-[#071C46] dark:text-white">
                Active Promo Codes
              </h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {promos
                  .filter((p) => isPromoValid(p))
                  .map((p) => (
                    <div
                      key={p.id}
                      className="p-5 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F5297F]">
                          <Flame className="w-4 h-4" />
                          <span>{p.pct > 0 ? `${p.pct}% Discount` : 'Free Delivery'}</span>
                        </div>
                        <h3 className="text-xl font-extrabold font-mono text-[#071C46] dark:text-white mt-1">
                          {p.code}
                        </h3>
                        <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA] mt-1">
                          Valid until {p.end} across all participating kitchens.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPromoPrefill(p.code);
                          showToast(`Code ${p.code} pre-filled for checkout!`);
                          setTab('menu');
                        }}
                        className="w-full py-2.5 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
                      >
                        Use Code & Browse Menu
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          </section>
        )}

        {/* AI Support, Tickets & Constructive Feedback Tab */}
        {tab === 'support' && <CustomerSupportAndFeedbackView />}

        {/* Customizable Account Profile Tab */}
        {tab === 'profile' && me && (
          <AccountProfileView
            rightSidebar={
              <div className="p-5 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-[#071C46] dark:text-white">
                    Favourite Dishes ({myFavs.length})
                  </h3>
                  <span className="text-xs font-mono text-[#5D6581] dark:text-[#A1A1AA]">
                    {myOrders.length} orders
                  </span>
                </div>
                {myFavs.length === 0 ? (
                  <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
                    Tap the heart on any dish to save it here.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {myFavs.map((fid) => {
                      const dish = menu.find((m) => m.id === fid);
                      if (!dish) return null;
                      return (
                        <button
                          key={fid}
                          type="button"
                          onClick={() => openDishModal(dish)}
                          className="rounded-2xl overflow-hidden border border-[#FABFD7]/60 dark:border-[#2D2D3A] text-left cursor-pointer"
                        >
                          <img
                            src={dish.imageUrl}
                            alt={dish.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-20 object-cover"
                          />
                          <div className="p-1.5 text-[11px] font-bold truncate">{dish.name}</div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            }
          />
        )}
      </main>

      {/* Bottom Magnetic Dock */}
      <MagneticBottomDock
        items={dockItems}
        activeId={tab === 'support' ? 'profile' : tab}
        onSelect={(id) => setTab(id as CustomerTab)}
      />

      {/* Meal Details & Dish Reviews Modal */}
      {selectedDish && (() => {
        const dishStats = computeFeedbackStats(feedback, selectedDish.id);
        const dishReviews = feedback.filter((f) => f.dishId === selectedDish.id);
        const dishRest = restaurants.find((r) => r.id === selectedDish.restId);

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={selectedDish.name}
            className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[28px] bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] shadow-2xl">
              <div className="relative h-52">
                <img
                  src={selectedDish.imageUrl}
                  alt={selectedDish.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <span
                  className={`absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-extrabold shadow ${DIETARY_TAG_CLASS[selectedDish.dietary]}`}
                >
                  {selectedDish.dietary}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedDish(null)}
                  aria-label="Close dish details"
                  className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 dark:bg-[#1C1C24]/90 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#071C46] dark:text-white">
                      {selectedDish.name}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#5D6581] dark:text-[#A1A1AA] mt-0.5">
                      <span className="inline-flex items-center gap-1 font-bold text-[#071C46] dark:text-white">
                        <Star className="w-3.5 h-3.5 text-[#F5297F] fill-[#F5297F]" />
                        {dishStats.count > 0 ? `${dishStats.average.toFixed(1)} (${dishStats.count})` : 'New'}
                      </span>
                      <span>·</span>
                      <span>{dishRest?.name ?? 'GOODFOOD Kitchen'}</span>
                      <span>·</span>
                      <span>{selectedDish.calories} cal</span>
                      <span>·</span>
                      <span>{selectedDish.prepTime}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDishQty((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="w-8 h-8 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center font-bold tabular-nums">{dishQty}</span>
                    <button
                      type="button"
                      onClick={() => setDishQty((q) => q + 1)}
                      aria-label="Increase quantity"
                      className="w-8 h-8 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-[#5D6581] dark:text-[#A1A1AA]">
                  {selectedDish.description}
                </p>

                {selectedDish.addons.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#5D6581] dark:text-[#A1A1AA]">
                      Additional Options
                    </div>
                    <div className="space-y-1.5">
                      {selectedDish.addons.map((a) => {
                        const checked = dishAddons.includes(a.id);
                        return (
                          <label
                            key={a.id}
                            className="flex items-center justify-between p-2.5 rounded-xl border border-[#FABFD7]/50 dark:border-[#2D2D3A] text-sm cursor-pointer"
                          >
                            <span className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setDishAddons((prev) =>
                                    checked ? prev.filter((x) => x !== a.id) : [...prev, a.id],
                                  )
                                }
                                className="accent-[#F5297F]"
                              />
                              <span>{a.name}</span>
                            </span>
                            <span className="font-mono text-xs font-bold text-[#F5297F]">
                              {a.price > 0 ? `+${rm(a.price)}` : 'Free'}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  disabled={!selectedDish.available}
                  onClick={handleAddFromModal}
                  className="w-full py-3 rounded-full bg-[#F5297F] text-white font-bold text-sm cursor-pointer disabled:opacity-45"
                >
                  Add to Cart ·{' '}
                  {rm(
                    (selectedDish.price +
                      dishAddons.reduce(
                        (s, id) => s + (selectedDish.addons.find((a) => a.id === id)?.price ?? 0),
                        0,
                      )) *
                      dishQty,
                  )}
                </button>

                {/* Food Review System Section */}
                <div className="pt-4 border-t border-[#FABFD7]/50 dark:border-[#2D2D3A] space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-[#071C46] dark:text-white">
                      Dish Reviews ({dishReviews.length})
                    </h3>
                    {dishStats.count > 0 && (
                      <span className="text-xs font-bold text-[#F5297F]">
                        Avg {dishStats.average.toFixed(1)} / 5
                      </span>
                    )}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!dishReviewComment.trim()) return;
                      submitFeedback({
                        rating: dishRating,
                        category: dishReviewCategory,
                        comment: dishReviewComment,
                        dishId: selectedDish.id,
                        restId: selectedDish.restId,
                        target: 'Restaurant',
                      });
                      setDishReviewComment('');
                    }}
                    className="p-3.5 rounded-2xl bg-[#FAE3EB]/45 dark:bg-[#262632] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setDishRating(n)}
                            aria-label={`Rate dish ${n} stars`}
                            className="p-0.5 cursor-pointer"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                n <= dishRating
                                  ? 'text-[#F5297F] fill-[#F5297F]'
                                  : 'text-[#FABFD7] dark:text-[#4A4A5A]'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <select
                        aria-label="Review category"
                        value={dishReviewCategory}
                        onChange={(e) => setDishReviewCategory(e.target.value as FeedbackCategory)}
                        className="px-2.5 py-1 rounded-full border border-[#FABFD7] dark:border-[#3A3A48] bg-white dark:bg-[#121216] text-[11px] font-bold"
                      >
                        {FEEDBACK_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={dishReviewComment}
                        onChange={(e) => setDishReviewComment(e.target.value)}
                        placeholder="Write a dish review or constructive note..."
                        aria-label="Dish review comment"
                        className="flex-1 px-3.5 py-2 rounded-full border border-[#FABFD7] dark:border-[#3A3A48] bg-white dark:bg-[#121216] text-xs"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-full bg-[#071C46] dark:bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
                      >
                        Post Review
                      </button>
                    </div>
                  </form>

                  {dishReviews.length === 0 ? (
                    <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
                      No reviews yet — be the first to review {selectedDish.name}.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {dishReviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="p-3 rounded-2xl border border-[#FABFD7]/50 dark:border-[#2D2D3A] text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#071C46] dark:text-white">
                              {rev.userEmoji || '😋'} {rev.userName} · {rev.category}
                            </span>
                            <span className="font-bold text-[#F5297F]">{'★'.repeat(rev.rating)}</span>
                          </div>
                          <p className="text-[#5D6581] dark:text-[#CBD5E1]">{rev.comment}</p>
                          {rev.restaurantReply && (
                            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-800 dark:text-emerald-300">
                              <span className="font-bold">Kitchen Reply:</span> {rev.restaurantReply}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Filter Modal */}
      {showFilters && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Sort and filter"
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold">Sort & Filter</h2>
              <button
                type="button"
                onClick={() => setShowFilters(false)}
                className="text-xs font-bold text-[#F5297F] cursor-pointer"
              >
                Done
              </button>
            </div>
            <div>
              <div className="text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-1.5">
                Sort By
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['popular', 'Popular'],
                    ['low', 'Price: Low to High'],
                    ['high', 'Price: High to Low'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSortBy(id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      sortBy === id
                        ? 'bg-[#F5297F] text-white'
                        : 'bg-[#FAE3EB] dark:bg-[#262632]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between text-sm font-semibold">
              <span>Available now only</span>
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => setAvailableOnly(e.target.checked)}
                className="accent-[#F5297F] w-4 h-4"
              />
            </label>

            <div>
              <div className="text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-1.5">
                Dietary Classification
              </div>
              <div className="flex flex-wrap gap-2">
                {(['All', ...DIETARY_LABELS] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDietaryFilter(d)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      dietaryFilter === d
                        ? 'bg-[#071C46] text-white dark:bg-[#F5297F]'
                        : 'bg-[#FAE3EB] dark:bg-[#262632]'
                    }`}
                  >
                    {d === 'All' ? 'All Dietary' : d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-1.5">
                Restaurant
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setRestFilter(null)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                    restFilter === null
                      ? 'bg-[#071C46] text-white dark:bg-[#F5297F]'
                      : 'bg-[#FAE3EB] dark:bg-[#262632]'
                  }`}
                >
                  All
                </button>
                {restaurants.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRestFilter(r.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      restFilter === r.id
                        ? 'bg-[#071C46] text-white dark:bg-[#F5297F]'
                        : 'bg-[#FAE3EB] dark:bg-[#262632]'
                    }`}
                  >
                    {r.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {trackingOrder && (() => {
        const orderDelivery = deliveries.find((d) => d.orderId === trackingOrder.id);
        const orderRider = users.find((u) => u.id === orderDelivery?.riderUserId);
        const hasProof = Boolean(orderDelivery?.pickupPhotoUrl || orderDelivery?.dropoffPhotoUrl);
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Order #${trackingOrder.id} Details`}
            className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold">Order #{trackingOrder.id}</h2>
                <button
                  type="button"
                  onClick={() => setTrackingOrder(null)}
                  className="text-xs font-bold text-[#F5297F] cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#F5297F]" />
                <span>{trackingOrder.address}</span>
              </div>
              <div className="divide-y divide-[#FABFD7]/40 dark:divide-[#2D2D3A]">
                {trackingOrder.lines.map((l, idx) => (
                  <div key={idx} className="py-2 flex justify-between text-sm">
                    <span>
                      {menu.find((m) => m.id === l.itemId)?.name ?? `Item #${l.itemId}`} × {l.qty}
                    </span>
                    <span className="font-mono font-bold">{rm(l.price * l.qty)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between pt-2 border-t border-[#FABFD7]/60 dark:border-[#2D2D3A] font-extrabold">
                <span>Total</span>
                <span className="font-mono text-[#F5297F]">{rm(trackingOrder.total)}</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Current Status: {trackingOrder.status}</span>
                </span>
                {orderRider && (
                  <span className="text-[#5D6581] dark:text-[#A1A1AA] font-normal">
                    Rider: {orderRider.name}
                  </span>
                )}
              </div>

              {orderDelivery && hasProof && (
                <div className="pt-3 border-t border-[#FABFD7]/40 dark:border-[#2D2D3A] flex items-center justify-between gap-3">
                  <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA] min-w-0">
                    <div className="font-bold text-[#071C46] dark:text-white">
                      Proof of Delivery
                    </div>
                    <div className="truncate">{formatProofSummary(orderDelivery)}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setTrackingOrder(null);
                      setProofDelivery(orderDelivery);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#071C46] dark:bg-[#F5297F] text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Photos</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {proofDelivery && (
        <ProofViewerModal
          delivery={proofDelivery}
          riderName={users.find((u) => u.id === proofDelivery.riderUserId)?.name}
          orderAddress={orders.find((o) => o.id === proofDelivery.orderId)?.address}
          onClose={() => setProofDelivery(null)}
        />
      )}

      {/* Order Rating & Constructive Criticism Modal */}
      {reviewOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Review Order #${reviewOrder.id}`}
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!orderReviewComment.trim()) return;
              submitFeedback({
                rating: orderRating,
                category: orderReviewCat,
                comment: orderReviewComment,
                orderId: reviewOrder.id,
                dishId: reviewOrder.lines[0]?.itemId,
                restId: reviewOrder.restId,
                target: orderReviewTarget,
              });
              setReviewOrder(null);
            }}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">Rate Order #{reviewOrder.id}</h2>
              <button
                type="button"
                onClick={() => setReviewOrder(null)}
                className="text-xs font-bold text-[#F5297F] cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setOrderRating(n)}
                  aria-label={`Rate order ${n} stars`}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`w-5 h-5 ${
                      n <= orderRating
                        ? 'text-[#F5297F] fill-[#F5297F]'
                        : 'text-[#FABFD7] dark:text-[#3A3A48]'
                    }`}
                  />
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Order feedback category"
                value={orderReviewCat}
                onChange={(e) => setOrderReviewCat(e.target.value as FeedbackCategory)}
                className="px-3 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs font-bold"
              >
                {FEEDBACK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                aria-label="Send order review to"
                value={orderReviewTarget}
                onChange={(e) => setOrderReviewTarget(e.target.value as FeedbackTarget)}
                className="px-3 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs font-bold"
              >
                <option value="Restaurant">To Restaurant</option>
                <option value="Support Team">To Support Team</option>
                <option value="Both">To Both Teams</option>
              </select>
            </div>
            <textarea
              rows={3}
              value={orderReviewComment}
              onChange={(e) => setOrderReviewComment(e.target.value)}
              placeholder="Share food quality notes or constructive suggestions..."
              required
              className="w-full px-4 py-2.5 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
            >
              Submit Order Review
            </button>
          </form>
        </div>
      )}

      <FoodRecommenderBot
        onSelectDish={openDishModal}
        externalOpen={foodBotOpen}
        onExternalOpenChange={setFoodBotOpen}
      />

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        onOrderConfirmed={() => setTab('orders')}
      />
    </div>
  );
};
