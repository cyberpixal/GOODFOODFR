import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  LifeBuoy,
  MessageSquarePlus,
  Send,
  Sparkles,
  Star,
} from 'lucide-react';
import { useGoodFood } from '../store/GoodFoodContext';
import { isPromoValid, rm } from '../store/logic';
import {
  FEEDBACK_CATEGORIES,
  type FeedbackCategory,
  type FeedbackTarget,
} from '../store/types';

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

const QUICK_PROMPTS = [
  'Track my latest order status',
  'How do Student 10% & GOODFOOD+ perks work?',
  'Show Halal & Vegetarian options',
];

export const CustomerSupportAndFeedbackView: React.FC = () => {
  const {
    me,
    orders,
    promos,
    tickets,
    feedback,
    menu,
    restaurants,
    createTicket,
    submitFeedback,
  } = useGoodFood();

  // AI Support Chat state
  const [chatHistory, setChatHistory] = useState<ChatTurn[]>([
    {
      role: 'model',
      text: `Hi ${me?.name.split(' ')[0] ?? 'there'}! I am GOODFOOD Care AI. Ask me about your active orders, Halal/Vegetarian menu choices, GOODFOOD+ perks, or student verification.`,
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');

  // Support ticket state
  const [ticketSub, setTicketSub] = useState('');
  const [ticketMsg, setTicketMsg] = useState('');

  // Constructive feedback state
  const [fbTarget, setFbTarget] = useState<FeedbackTarget>('Both');
  const [fbCategory, setFbCategory] = useState<FeedbackCategory>('Constructive Criticism');
  const [fbRating, setFbRating] = useState(4);
  const [fbDishId, setFbDishId] = useState<string>('');
  const [fbRestId, setFbRestId] = useState<string>(String(restaurants[0]?.id ?? 1));
  const [fbComment, setFbComment] = useState('');

  const myOrders = useMemo(
    () => orders.filter((o) => o.customerId === me?.id),
    [orders, me?.id],
  );
  const myTickets = useMemo(
    () => tickets.filter((t) => t.userId === me?.id),
    [tickets, me?.id],
  );
  const myFeedback = useMemo(
    () => feedback.filter((f) => f.userId === me?.id),
    [feedback, me?.id],
  );

  const sendAiMessage = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || chatLoading) return;
    setChatError('');
    const nextHistory: ChatTurn[] = [...chatHistory, { role: 'user', text: clean }];
    setChatHistory(nextHistory);
    setChatInput('');
    setChatLoading(true);

    try {
      const activeOrdersSummary =
        myOrders.length > 0
          ? myOrders
              .slice(0, 3)
              .map((o) => `#${o.id} (${o.status}, ${rm(o.total)}, ${o.mode})`)
              .join('; ')
          : 'No orders placed yet';

      const resp = await fetch('/api/support/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory
            .slice(-8)
            .map((m) => ({ role: m.role === 'model' ? 'assistant' : 'user', text: m.text })),
          customerContext: {
            firstName: me?.name.split(' ')[0] ?? 'Customer',
            activeOrdersSummary,
            availablePromos: promos
              .filter((p) => isPromoValid(p))
              .map((p) => `${p.code}${p.pct > 0 ? ` (${p.pct}% off)` : ' (Free delivery)'}`)
              .join(', '),
            membershipTier: me?.membershipTier ?? 'None',
            studentStatus: me?.studentVerification?.status ?? 'Unverified',
          },
        }),
      });
      const data = (await resp.json()) as { reply?: string; error?: string };
      if (!resp.ok || !data.reply) {
        setChatError(
          data.error || 'AI Support is unavailable right now. Use human ticket escalation below.',
        );
      } else {
        setChatHistory((prev) => [...prev, { role: 'model', text: data.reply! }]);
      }
    } catch {
      setChatError('Unable to reach AI Support server. Please submit a human support ticket below.');
    } finally {
      setChatLoading(false);
    }
  };

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbComment.trim()) return;
    const dishIdNum = fbDishId ? Number(fbDishId) : undefined;
    const restIdNum = fbRestId ? Number(fbRestId) : undefined;
    submitFeedback({
      rating: fbRating,
      category: fbCategory,
      comment: fbComment,
      dishId: dishIdNum,
      restId: restIdNum,
      target: fbTarget,
    });
    setFbComment('');
  };

  return (
    <div className="space-y-6">
      {/* Row 1: AI Support Assistant + Human Ticket Escalation */}
      <section className="grid lg:grid-cols-2 gap-6">
        {/* Live GOODFOOD Care AI Chat */}
        <div className="rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] overflow-hidden flex flex-col">
          <div className="p-4 bg-[#071C46] text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#F5297F] flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="text-sm font-extrabold flex items-center gap-1.5">
                  <span>GOODFOOD Care AI</span>
                  <Sparkles className="w-3.5 h-3.5 text-[#FB9CBE]" />
                </div>
                <div className="text-[11px] text-[#FAE3EB]/80">
                  Instant answers on orders, dietary menus & campus perks
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 space-y-3 flex-1 max-h-[300px] overflow-y-auto">
            {chatHistory.map((turn, idx) => (
              <div
                key={idx}
                className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                    turn.role === 'user'
                      ? 'bg-[#F5297F] text-white'
                      : 'bg-[#FAE3EB]/55 dark:bg-[#262632] text-[#071C46] dark:text-[#F8FAFC]'
                  }`}
                >
                  {turn.text}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA] italic">
                GOODFOOD Care AI is replying...
              </div>
            )}
          </div>

          {chatError && (
            <div className="mx-4 mb-2 p-3 rounded-2xl bg-[#F5297F]/10 border border-[#F5297F]/30 text-xs text-[#F5297F] space-y-2">
              <div className="flex items-start gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{chatError}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const lastUser = [...chatHistory].reverse().find((c) => c.role === 'user');
                  createTicket(
                    `AI Chat Escalation: ${lastUser?.text.slice(0, 40) || 'Customer Help'}`,
                    lastUser?.text || 'Escalated from GOODFOOD Care AI chat.',
                    'AI Chat Escalation',
                  );
                }}
                className="px-3 py-1 rounded-full bg-[#F5297F] text-white text-[11px] font-bold cursor-pointer"
              >
                Escalate to Human Support Ticket
              </button>
            </div>
          )}

          <div className="px-4 pb-2 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void sendAiMessage(q)}
                className="px-2.5 py-1 rounded-full bg-[#FAE3EB]/70 dark:bg-[#262632] text-[11px] font-semibold text-[#071C46] dark:text-[#E2E8F0] hover:bg-[#F5297F] hover:text-white transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendAiMessage(chatInput);
            }}
            className="p-3 border-t border-[#FABFD7]/50 dark:border-[#2D2D3A] flex items-center gap-2"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask GOODFOOD Care AI..."
              aria-label="Ask GOODFOOD Care AI"
              className="flex-1 px-4 py-2 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs"
            />
            <button
              type="submit"
              disabled={chatLoading}
              aria-label="Send AI chat message"
              className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#F5297F] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Ask</span>
            </button>
          </form>
        </div>

        {/* Open a Human Support Ticket */}
        <div className="p-5 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <LifeBuoy className="w-5 h-5 text-[#F5297F]" />
              <h2 className="text-lg font-extrabold text-[#071C46] dark:text-white">
                Human Support Ticket
              </h2>
            </div>
            <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
              Need billing adjustments, delivery follow-up, or rider verification help? Our Support
              team replies directly here.
            </p>
            <input
              type="text"
              value={ticketSub}
              onChange={(e) => setTicketSub(e.target.value)}
              placeholder="Subject (e.g. Gate code or missing sauce)"
              aria-label="Support ticket subject"
              className="w-full px-4 py-2.5 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
            />
            <textarea
              rows={4}
              value={ticketMsg}
              onChange={(e) => setTicketMsg(e.target.value)}
              placeholder="Describe how our support team can help..."
              aria-label="Support ticket message"
              className="w-full px-4 py-2.5 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              if (!ticketSub.trim() || !ticketMsg.trim()) return;
              createTicket(ticketSub, ticketMsg);
              setTicketSub('');
              setTicketMsg('');
            }}
            className="w-full py-2.5 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
          >
            Submit Support Ticket
          </button>
        </div>
      </section>

      {/* Row 2: Constructive Criticism & Feedback for Restaurant & Support Team */}
      <section className="grid lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleFeedbackSubmit}
          className="p-5 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] space-y-3.5"
        >
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="w-5 h-5 text-[#F5297F]" />
            <h2 className="text-lg font-extrabold text-[#071C46] dark:text-white">
              Feedback & Constructive Criticism
            </h2>
          </div>
          <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
            Share honest dish notes, packaging suggestions, or constructive criticism straight to the
            kitchen and support team.
          </p>

          <div>
            <span className="block text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-1.5">
              Send Feedback To
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(['Restaurant', 'Support Team', 'Both'] as const).map((tgt) => (
                <button
                  key={tgt}
                  type="button"
                  onClick={() => setFbTarget(tgt)}
                  className={`py-2 px-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    fbTarget === tgt
                      ? 'bg-[#071C46] text-white border-[#071C46] dark:bg-[#F5297F] dark:border-[#F5297F]'
                      : 'border-[#FABFD7] dark:border-[#2D2D3A]'
                  }`}
                >
                  {tgt}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-2.5">
            <select
              aria-label="Feedback category"
              value={fbCategory}
              onChange={(e) => setFbCategory(e.target.value as FeedbackCategory)}
              className="px-3.5 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs font-bold"
            >
              {FEEDBACK_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <select
              aria-label="Select kitchen"
              value={fbRestId}
              onChange={(e) => setFbRestId(e.target.value)}
              className="px-3.5 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs font-bold"
            >
              {restaurants.map((r) => (
                <option key={r.id} value={r.id}>
                  Kitchen: {r.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              aria-label="Tag dish (optional)"
              value={fbDishId}
              onChange={(e) => setFbDishId(e.target.value)}
              className="flex-1 min-w-[180px] px-3.5 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs font-bold"
            >
              <option value="">General Service / Kitchen Note</option>
              {menu.map((m) => (
                <option key={m.id} value={m.id}>
                  Dish: {m.name}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1" aria-label="Star rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setFbRating(n)}
                  aria-label={`Rate ${n} stars`}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`w-4 h-4 ${
                      n <= fbRating
                        ? 'text-[#F5297F] fill-[#F5297F]'
                        : 'text-[#FABFD7] dark:text-[#3A3A48]'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={3}
            value={fbComment}
            onChange={(e) => setFbComment(e.target.value)}
            placeholder="Write constructive feedback (e.g. 'Separate crispy garnish in a small cup so broth stays crunchy')..."
            required
            className="w-full px-4 py-2.5 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
          />

          <button
            type="submit"
            className="w-full py-2.5 rounded-full bg-[#071C46] dark:bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
          >
            Submit Feedback to {fbTarget}
          </button>
        </form>

        {/* Your Support & Feedback History */}
        <div className="space-y-4">
          <div className="space-y-2.5">
            <h2 className="text-base font-extrabold text-[#071C46] dark:text-white">
              Your Support Tickets ({myTickets.length})
            </h2>
            {myTickets.length === 0 ? (
              <div className="p-4 rounded-2xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/60 dark:border-[#2D2D3A] text-xs text-[#5D6581] dark:text-[#A1A1AA]">
                No support tickets opened yet.
              </div>
            ) : (
              myTickets.map((t) => (
                <div
                  key={t.id}
                  className="p-4 rounded-2xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/70 dark:border-[#2D2D3A] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#071C46] dark:text-white">
                      #{t.id} {t.subject}
                    </span>
                    <span className="text-xs font-bold text-[#F5297F]">{t.status}</span>
                  </div>
                  <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">{t.message}</p>
                  {t.replies.map((r) => (
                    <div
                      key={r.id}
                      className="p-2.5 rounded-xl bg-[#FAE3EB]/50 dark:bg-[#262632] text-xs"
                    >
                      <span className="font-bold">{r.author}:</span> {r.body}
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>

          <div className="space-y-2.5">
            <h2 className="text-base font-extrabold text-[#071C46] dark:text-white">
              Your Feedback & Kitchen Responses ({myFeedback.length})
            </h2>
            {myFeedback.slice(0, 4).map((f) => (
              <div
                key={f.id}
                className="p-4 rounded-2xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/70 dark:border-[#2D2D3A] space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#071C46] dark:text-white">
                    {f.category} · To {f.target ?? 'Restaurant'} · {'★'.repeat(f.rating)}
                  </span>
                  {f.restaurantActioned && (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Actioned
                    </span>
                  )}
                </div>
                <p className="text-[#5D6581] dark:text-[#A1A1AA]">{f.comment}</p>
                {f.restaurantReply && (
                  <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-800 dark:text-emerald-300">
                    <span className="font-bold">Kitchen:</span> {f.restaurantReply}
                  </div>
                )}
                {f.staffReply && (
                  <div className="p-2 rounded-xl bg-[#FAE3EB]/50 dark:bg-[#262632]">
                    <span className="font-bold">Support:</span> {f.staffReply}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
