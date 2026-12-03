import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Flame,
  Heart,
  MessageCircleHeart,
  Plus,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useGoodFood } from '../store/GoodFoodContext';
import { getBestsellingMenuItems, rm } from '../store/logic';
import type { MenuItem } from '../store/types';

interface BotTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface FoodRecommenderBotProps {
  onSelectDish: (dish: MenuItem) => void;
  externalOpen?: boolean;
  onExternalOpenChange?: (open: boolean) => void;
}

const QUICK_ASKS = [
  'Recommend top bestsellers right now',
  'Suggest a meal from my favourites + a drink',
  'What Halal comfort food is hot today?',
];

export const FoodRecommenderBot: React.FC<FoodRecommenderBotProps> = ({
  onSelectDish,
  externalOpen,
  onExternalOpenChange,
}) => {
  const { me, menu, orders, favourites, addToCart } = useGoodFood();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = externalOpen !== undefined ? externalOpen : internalOpen;
  const setOpen = (next: boolean) => {
    setInternalOpen(next);
    onExternalOpenChange?.(next);
  };

  const myFavIds = me ? favourites[me.id] ?? [] : [];
  const bestsellers = useMemo(
    () => getBestsellingMenuItems(menu, orders, me?.dietaryPref ?? 'All', 5),
    [menu, orders, me?.dietaryPref],
  );
  const favDishes = useMemo(
    () => menu.filter((m) => m.available && myFavIds.includes(m.id)),
    [menu, myFavIds],
  );

  const [history, setHistory] = useState<BotTurn[]>([
    {
      role: 'assistant',
      text: `Hi ${me?.name.split(' ')[0] ?? 'there'}! I can recommend our top bestselling dishes or pair meals from your saved favourites.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const askBot = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || loading) return;
    setErrorMsg('');
    const nextHistory: BotTurn[] = [...history, { role: 'user', text: clean }];
    setHistory(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const resp = await fetch('/api/recommend/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.slice(-8),
          recommendContext: {
            firstName: me?.name.split(' ')[0] ?? 'Foodie',
            dietaryPref: me?.dietaryPref ?? 'All',
            bestsellers: bestsellers.map((d) => ({
              name: d.name,
              price: d.price,
              dietary: d.dietary,
              category: d.category,
              soldCount: d.soldCount,
            })),
            favorites: favDishes.map((d) => ({
              name: d.name,
              price: d.price,
              dietary: d.dietary,
              category: d.category,
            })),
          },
        }),
      });
      const data = (await resp.json()) as { reply?: string; error?: string };
      if (!resp.ok || !data.reply) {
        setErrorMsg(data.error || 'FoodBot AI is currently unavailable.');
      } else {
        setHistory((prev) => [...prev, { role: 'assistant', text: data.reply! }]);
      }
    } catch {
      setErrorMsg('Unable to connect to FoodBot AI server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Launcher Pill above bottom dock */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open FoodBot AI recommender"
          className="fixed bottom-24 right-4 sm:right-6 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#071C46] dark:bg-[#F5297F] text-white text-xs font-extrabold shadow-xl border border-white/20 hover:scale-[1.03] transition-transform cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-[#FB9CBE] dark:text-white" />
          <span>FoodBot AI</span>
        </button>
      )}

      {/* Floating Chatbot Card */}
      {open && (
        <section
          role="dialog"
          aria-label="FoodBot AI Recommendations"
          className="fixed bottom-24 right-3 sm:right-6 z-50 w-[calc(100vw-24px)] sm:w-[390px] max-h-[74vh] rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-[#071C46] text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#F5297F] flex items-center justify-center shrink-0">
                <MessageCircleHeart className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-extrabold truncate">FoodBot Recommender</div>
                <div className="text-[11px] text-[#FAE3EB]/80 truncate">
                  Bestsellers & your saved favourites
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close FoodBot AI"
              className="p-1.5 rounded-full hover:bg-white/15 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Live Bestsellers & Favourites Strip */}
          <div className="px-3.5 py-2.5 bg-[#FAE3EB]/45 dark:bg-[#262632] border-b border-[#FABFD7]/50 dark:border-[#2D2D3A] space-y-2">
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#F5297F] flex items-center gap-1 mb-1">
                <Flame className="w-3 h-3" />
                <span>Top Bestsellers</span>
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                {bestsellers.slice(0, 4).map((d) => (
                  <div
                    key={d.id}
                    className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#3A3A48] text-[11px]"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectDish(d)}
                      className="font-bold text-[#071C46] dark:text-white hover:text-[#F5297F] cursor-pointer"
                    >
                      {d.name.split(' ').slice(0, 2).join(' ')} · {rm(d.price)}
                    </button>
                    <button
                      type="button"
                      onClick={() => addToCart(d.id, 1)}
                      aria-label={`Quick add bestseller ${d.name}`}
                      className="w-4 h-4 rounded-full bg-[#F5297F] text-white flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-2.5 h-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {favDishes.length > 0 && (
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#071C46] dark:text-[#FB9CBE] flex items-center gap-1 mb-1">
                  <Heart className="w-3 h-3 fill-[#F5297F] text-[#F5297F]" />
                  <span>Your Favourites</span>
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                  {favDishes.slice(0, 4).map((d) => (
                    <div
                      key={d.id}
                      className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#3A3A48] text-[11px]"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectDish(d)}
                        className="font-bold text-[#071C46] dark:text-white hover:text-[#F5297F] cursor-pointer"
                      >
                        {d.name.split(' ').slice(0, 2).join(' ')}
                      </button>
                      <button
                        type="button"
                        onClick={() => addToCart(d.id, 1)}
                        aria-label={`Quick add favourite ${d.name}`}
                        className="w-4 h-4 rounded-full bg-[#071C46] dark:bg-[#F5297F] text-white flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Chat Thread */}
          <div className="p-3.5 space-y-2.5 flex-1 overflow-y-auto min-h-[150px] max-h-[240px]">
            {history.map((turn, i) => (
              <div
                key={i}
                className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] px-3 py-2 rounded-2xl text-xs leading-relaxed ${
                    turn.role === 'user'
                      ? 'bg-[#F5297F] text-white'
                      : 'bg-[#FAE3EB]/55 dark:bg-[#262632] text-[#071C46] dark:text-[#F8FAFC]'
                  }`}
                >
                  {turn.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA] italic">
                FoodBot is picking top dishes for you...
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="mx-3.5 mb-2 p-2.5 rounded-2xl bg-[#F5297F]/10 border border-[#F5297F]/30 text-[11px] font-semibold text-[#F5297F] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Quick Prompts */}
          <div className="px-3.5 pb-2 flex flex-wrap gap-1">
            {QUICK_ASKS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void askBot(q)}
                className="px-2.5 py-1 rounded-full bg-[#FAE3EB]/70 dark:bg-[#262632] text-[10px] font-bold text-[#071C46] dark:text-[#E2E8F0] hover:bg-[#F5297F] hover:text-white cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void askBot(input);
            }}
            className="p-3 border-t border-[#FABFD7]/50 dark:border-[#2D2D3A] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Craving spicy, vegetarian, or drinks?"
              aria-label="Ask FoodBot for food recommendations"
              className="flex-1 px-3.5 py-2 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs"
            />
            <button
              type="submit"
              disabled={loading}
              aria-label="Ask FoodBot"
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#F5297F] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Go</span>
            </button>
          </form>
        </section>
      )}
    </>
  );
};
