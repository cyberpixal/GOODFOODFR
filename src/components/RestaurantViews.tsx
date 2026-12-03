import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChefHat,
  Clock,
  Edit3,
  MessageSquare,
  Plus,
  Search,
  Send,
  Star,
  Store,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { useGoodFood } from '../store/GoodFoodContext';
import { computeFeedbackStats, rm } from '../store/logic';
import {
  IMG_BACON_BURGER,
  IMG_CHICKEN_RICE,
  IMG_CHOCO_SHAKE,
  IMG_FRIED_NOODLES,
  IMG_MANGO_JUICE,
  IMG_NASI_LEMAK,
  IMG_PEACH_SODA,
  IMG_TEH_TARIK,
  IMG_VEG_BOWL,
} from '../store/seed';
import {
  DIETARY_LABELS,
  ORDER_STATUSES,
  type DietaryLabel,
  type MenuItem,
  type OrderStatus,
} from '../store/types';

export const RestaurantOrdersView: React.FC = () => {
  const { orders, users, menu, setOrderStatus } = useGoodFood();

  const counts = {
    pending: orders.filter((o) => o.status === 'Pending').length,
    preparing: orders.filter((o) => o.status === 'Preparing').length,
    activeDishes: menu.filter((m) => m.available).length,
    sales: orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0),
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'New Orders', value: String(counts.pending) },
          { label: 'Preparing', value: String(counts.preparing) },
          { label: 'Dishes On Sale', value: String(counts.activeDishes) },
          { label: 'Kitchen Sales', value: rm(counts.sales) },
        ].map((stat) => (
          <div
            key={stat.label}
            className="p-4 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A]"
          >
            <div className="text-2xl font-extrabold font-mono text-[#071C46] dark:text-white">
              {stat.value}
            </div>
            <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA] mt-0.5">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-extrabold text-[#071C46] dark:text-white">
          Incoming Kitchen Queue
        </h2>
        {orders.map((o) => {
          const customer = users.find((u) => u.id === o.customerId);
          return (
            <div
              key={o.id}
              className="p-5 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-base font-extrabold text-[#071C46] dark:text-white">
                    Order #{o.id}
                  </span>
                  <span className="font-mono text-sm font-bold text-[#F5297F]">{rm(o.total)}</span>
                  <span className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
                    · {o.mode} · {o.time}
                  </span>
                </div>
                <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
                  Customer: {customer?.name ?? 'Guest'} · {o.address}
                </div>
                <div className="text-xs font-semibold text-[#071C46] dark:text-[#E2E8F0]">
                  {o.lines
                    .map((l) => `${menu.find((m) => m.id === l.itemId)?.name ?? 'Item'} ×${l.qty}`)
                    .join(' · ')}
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {o.status === 'Pending' && (
                  <button
                    type="button"
                    onClick={() => setOrderStatus(o.id, 'Preparing')}
                    className="px-4 py-2 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
                  >
                    Accept & Cook
                  </button>
                )}
                {o.status === 'Preparing' && (
                  <button
                    type="button"
                    onClick={() => setOrderStatus(o.id, 'Out for delivery')}
                    className="px-4 py-2 rounded-full bg-[#071C46] dark:bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
                  >
                    Ready for Pickup
                  </button>
                )}
                <select
                  aria-label={`Order #${o.id} status`}
                  value={o.status}
                  onChange={(e) => setOrderStatus(o.id, e.target.value as OrderStatus)}
                  className="px-3 py-2 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs font-bold"
                >
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const MenuManagementView: React.FC = () => {
  const { menu, restaurants, addMenuItem, updateMenuItem, deleteMenuItem } = useGoodFood();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [creating, setCreating] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Rice Bowls');
  const [dietary, setDietary] = useState<DietaryLabel>('Halal');
  const [desc, setDesc] = useState('');
  const [price, setPrice] = useState('12.50');
  const [imageUrl, setImageUrl] = useState(IMG_CHICKEN_RICE);

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
    setName('');
    setCategory('Rice Bowls');
    setDietary('Halal');
    setDesc('');
    setPrice('12.50');
    setImageUrl(IMG_NASI_LEMAK);
  };

  const openEdit = (m: MenuItem) => {
    setCreating(false);
    setEditing(m);
    setName(m.name);
    setCategory(m.category);
    setDietary(m.dietary);
    setDesc(m.description);
    setPrice(m.price.toFixed(2));
    setImageUrl(m.imageUrl);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const numPrice = Number.parseFloat(price);
    if (!name.trim() || Number.isNaN(numPrice) || numPrice < 0) return;
    if (editing) {
      updateMenuItem(editing.id, {
        name: name.trim(),
        category: category.trim() || 'Mains',
        dietary,
        description: desc.trim(),
        price: numPrice,
        imageUrl,
      });
      setEditing(null);
    } else {
      addMenuItem({
        restId: restaurants[0]?.id ?? 1,
        name: name.trim(),
        category: category.trim() || 'Mains',
        dietary,
        description: desc.trim(),
        price: numPrice,
        available: true,
        imageUrl,
        calories: category.toLowerCase() === 'drinks' ? 160 : 580,
        prepTime: category.toLowerCase() === 'drinks' ? '5 min' : '15 min',
        addons: [],
      });
      setCreating(false);
    }
  };

  const filtered = menu.filter((m) =>
    `${m.name} ${m.category} ${m.description}`.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#5D6581] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search menu items..."
            className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] text-sm"
          />
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Dish</span>
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {filtered.map((m) => (
          <div
            key={m.id}
            className="p-4 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/70 dark:border-[#2D2D3A] flex items-center gap-3.5"
          >
            <img
              src={m.imageUrl}
              alt={m.name}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl object-cover shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-extrabold text-[#071C46] dark:text-white truncate">
                {m.name}
              </div>
              <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
                {m.category} · <span className="font-bold">{m.dietary}</span> ·{' '}
                <span className="font-mono font-bold text-[#F5297F]">{rm(m.price)}</span>
              </div>
              <div className="text-[11px] text-[#5D6581] dark:text-[#A1A1AA] truncate">
                {m.description}
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <button
                type="button"
                onClick={() => updateMenuItem(m.id, { available: !m.available })}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                  m.available
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                    : 'bg-[#F5297F]/15 text-[#F5297F]'
                }`}
              >
                {m.available ? 'Available' : 'Sold out'}
              </button>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(m)}
                  aria-label={`Edit ${m.name}`}
                  className="p-1.5 rounded-lg hover:bg-[#FAE3EB] dark:hover:bg-[#262632] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteMenuItem(m.id)}
                  aria-label={`Delete ${m.name}`}
                  className="p-1.5 rounded-lg hover:bg-[#F5297F]/15 text-[#F5297F] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {(creating || editing) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editing ? 'Edit Menu Item' : 'Add Menu Item'}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] p-6 space-y-3"
          >
            <h2 className="text-lg font-extrabold">{editing ? 'Edit Dish' : 'Add New Dish'}</h2>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Dish name"
              required
              className="w-full px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Category"
                className="px-3 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
              />
              <select
                aria-label="Dietary label"
                value={dietary}
                onChange={(e) => setDietary(e.target.value as DietaryLabel)}
                className="px-3 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm font-bold"
              >
                {DIETARY_LABELS.map((dl) => (
                  <option key={dl} value={dl}>
                    {dl}
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.10"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Price (RM)"
                required
                className="px-3 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm font-mono"
              />
            </div>
            <textarea
              rows={3}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Description"
              className="w-full px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
            />
            <select
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              aria-label="Dish photo preset"
              className="w-full px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
            >
              <option value={IMG_CHICKEN_RICE}>Photo: Chicken Rice (Halal)</option>
              <option value={IMG_FRIED_NOODLES}>Photo: Fried Noodles (Halal)</option>
              <option value={IMG_NASI_LEMAK}>Photo: Nasi Lemak (Halal)</option>
              <option value={IMG_VEG_BOWL}>Photo: Paneer Veg Bowl (Vegetarian)</option>
              <option value={IMG_BACON_BURGER}>Photo: Bacon Cheeseburger (Non-Halal)</option>
              <option value={IMG_TEH_TARIK}>Photo: Teh Tarik (Drink)</option>
              <option value={IMG_MANGO_JUICE}>Photo: Mango Juice (Drink)</option>
              <option value={IMG_PEACH_SODA}>Photo: White Peach Soda (Drink)</option>
              <option value={IMG_CHOCO_SHAKE}>Photo: Choco Milkshake (Drink)</option>
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setEditing(null);
                }}
                className="px-4 py-2 text-xs font-bold text-[#5D6581] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
              >
                Save Dish
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const ChefRecipesView: React.FC = () => {
  const { recipes, addRecipe, deleteRecipe, me } = useGoodFood();
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Main');
  const [prepMinutes, setPrepMinutes] = useState('25');
  const [servings, setServings] = useState('6');
  const [ingredientsText, setIngredientsText] = useState('');
  const [stepsText, setStepsText] = useState('');

  const filtered = recipes.filter((r) =>
    `${r.title} ${r.category} ${r.ingredients.join(' ')}`.toLowerCase().includes(search.toLowerCase()),
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addRecipe({
      title: title.trim(),
      category: category.trim() || 'Main',
      prepMinutes: Number(prepMinutes) || 20,
      servings: Number(servings) || 4,
      author: `Chef ${me?.name ?? 'Kitchen'}`,
      ingredients: ingredientsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      steps: stepsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setAdding(false);
    setTitle('');
    setIngredientsText('');
    setStepsText('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#5D6581] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search recipes or ingredients..."
            className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] text-sm"
          />
        </div>
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Recipe</span>
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((r) => (
          <article
            key={r.id}
            className="p-5 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#F5297F] font-bold">
                  <ChefHat className="w-4 h-4" />
                  <span>{r.category}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {r.prepMinutes} min
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-[#071C46] dark:text-white mt-0.5">
                  {r.title}
                </h3>
                <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
                  {r.author} · {r.servings} servings
                </p>
              </div>
              <button
                type="button"
                onClick={() => deleteRecipe(r.id)}
                aria-label={`Delete recipe ${r.title}`}
                className="p-1.5 rounded-lg text-[#5D6581] hover:text-[#F5297F] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div>
              <div className="text-xs font-bold text-[#071C46] dark:text-[#FB9CBE] mb-1">
                Ingredients
              </div>
              <ul className="list-disc pl-4 space-y-0.5 text-xs text-[#5D6581] dark:text-[#A1A1AA]">
                {r.ingredients.map((ing, idx) => (
                  <li key={idx}>{ing}</li>
                ))}
              </ul>
            </div>

            <div>
              <div className="text-xs font-bold text-[#071C46] dark:text-[#FB9CBE] mb-1 flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5" /> Cooking Steps
              </div>
              <ol className="list-decimal pl-4 space-y-1 text-xs text-[#071C46] dark:text-[#E2E8F0]">
                {r.steps.map((st, idx) => (
                  <li key={idx}>{st}</li>
                ))}
              </ol>
            </div>
          </article>
        ))}
      </div>

      {adding && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add Chef Recipe"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleAdd}
            className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] p-6 space-y-3"
          >
            <h2 className="text-lg font-extrabold">Add Kitchen Recipe</h2>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Recipe Title"
              required
              className="w-full px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Category"
                className="px-3 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
              />
              <input
                type="number"
                value={prepMinutes}
                onChange={(e) => setPrepMinutes(e.target.value)}
                placeholder="Prep mins"
                className="px-3 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm font-mono"
              />
              <input
                type="number"
                value={servings}
                onChange={(e) => setServings(e.target.value)}
                placeholder="Servings"
                className="px-3 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm font-mono"
              />
            </div>
            <textarea
              rows={3}
              value={ingredientsText}
              onChange={(e) => setIngredientsText(e.target.value)}
              placeholder="Ingredients (one per line)"
              className="w-full px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
            />
            <textarea
              rows={3}
              value={stepsText}
              onChange={(e) => setStepsText(e.target.value)}
              placeholder="Cooking steps (one per line)"
              className="w-full px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="px-4 py-2 text-xs font-bold text-[#5D6581] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
              >
                Save Recipe
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const RestaurantsView: React.FC<{ onGoMenu: () => void }> = ({ onGoMenu }) => {
  const { restaurants, updateRestaurant } = useGoodFood();
  return (
    <div className="space-y-4">
      {restaurants.map((r) => (
        <div
          key={r.id}
          className="p-5 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#FAE3EB] dark:bg-[#262632] flex items-center justify-center text-[#F5297F]">
              <Store className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#071C46] dark:text-white">{r.name}</h3>
              <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
                {r.cuisine} · {r.address}, {r.area} · {r.prepMinutes}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                updateRestaurant(r.id, { status: r.status === 'Active' ? 'Closed' : 'Active' })
              }
              className={`px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer ${
                r.status === 'Active'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                  : 'bg-[#F5297F]/15 text-[#F5297F]'
              }`}
            >
              {r.status}
            </button>
            <button
              type="button"
              onClick={onGoMenu}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#071C46] dark:bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
            >
              <UtensilsCrossed className="w-3.5 h-3.5" />
              <span>Menu</span>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export const RestaurantFeedbackView: React.FC = () => {
  const { feedback, menu, replyFeedback } = useGoodFood();
  const [filter, setFilter] = useState<'All' | 'Constructive' | 'Needs Reply' | 'Actioned'>('All');
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

  const kitchenFeedback = feedback.filter(
    (f) => f.target === 'Restaurant' || f.target === 'Both' || Boolean(f.dishId),
  );
  const stats = computeFeedbackStats(kitchenFeedback);
  const constructiveCount = kitchenFeedback.filter(
    (f) => f.category === 'Constructive Criticism',
  ).length;
  const actionedCount = kitchenFeedback.filter((f) => f.restaurantActioned).length;

  const visible = kitchenFeedback.filter((f) => {
    if (filter === 'Constructive') return f.category === 'Constructive Criticism';
    if (filter === 'Needs Reply') return !f.restaurantReply;
    if (filter === 'Actioned') return Boolean(f.restaurantActioned);
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Kitchen Rating', value: `${stats.average.toFixed(1)} / 5` },
          { label: 'Total Dish Reviews', value: String(stats.count) },
          { label: 'Constructive Criticism', value: String(constructiveCount) },
          { label: 'Actioned In Kitchen', value: String(actionedCount) },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="p-4 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A]"
          >
            <div className="text-2xl font-extrabold font-mono text-[#071C46] dark:text-white">
              {kpi.value}
            </div>
            <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">{kpi.label}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {(['All', 'Constructive', 'Needs Reply', 'Actioned'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
              filter === tab
                ? 'bg-[#071C46] text-white dark:bg-[#F5297F]'
                : 'bg-[#FAE3EB]/70 dark:bg-[#1C1C24] border border-[#FABFD7]/50 dark:border-[#2D2D3A]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {visible.length === 0 ? (
          <div className="p-8 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] text-center text-sm text-[#5D6581] dark:text-[#A1A1AA]">
            No customer feedback in this filter.
          </div>
        ) : (
          visible.map((f) => {
            const dish = f.dishId ? menu.find((m) => m.id === f.dishId) : undefined;
            return (
              <article
                key={f.id}
                className="p-5 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                      <span className="text-[#F5297F]">{f.category}</span>
                      <span>·</span>
                      <span className="text-[#071C46] dark:text-white">
                        {dish ? `Dish: ${dish.name}` : 'Kitchen Feedback'}
                      </span>
                      {f.orderId && (
                        <>
                          <span>·</span>
                          <span className="font-mono">Order #{f.orderId}</span>
                        </>
                      )}
                    </div>
                    <div className="text-sm font-extrabold text-[#071C46] dark:text-white mt-0.5">
                      {f.userEmoji || '😋'} {f.userName}
                      <span className="text-xs font-normal text-[#5D6581] dark:text-[#A1A1AA] ml-2">
                        {f.date}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#F5297F]">
                      <Star className="w-3.5 h-3.5 fill-[#F5297F]" />
                      {f.rating}/5
                    </span>
                    {f.restaurantActioned && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold">
                        <CheckCircle2 className="w-3 h-3" /> Actioned
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-sm text-[#071C46] dark:text-[#E2E8F0]">{f.comment}</p>

                {f.restaurantReply && (
                  <div className="p-3 rounded-2xl bg-emerald-500/10 text-xs text-emerald-800 dark:text-emerald-300">
                    <span className="font-bold">Kitchen Response:</span> {f.restaurantReply}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={replyDrafts[f.id] ?? ''}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [f.id]: e.target.value }))
                    }
                    placeholder="Reply to customer & log kitchen improvement..."
                    aria-label={`Kitchen reply for feedback #${f.id}`}
                    className="flex-1 min-w-[200px] px-4 py-2 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const text = replyDrafts[f.id] ?? '';
                      if (!text.trim()) return;
                      replyFeedback(f.id, text, true);
                      setReplyDrafts((prev) => ({ ...prev, [f.id]: '' }));
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Reply & Mark Actioned</span>
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
