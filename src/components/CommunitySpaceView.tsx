import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ChefHat,
  Clock,
  Crown,
  GraduationCap,
  Heart,
  MapPin,
  MessageCircle,
  MessagesSquare,
  Plus,
  Send,
  UtensilsCrossed,
} from 'lucide-react';
import { useGoodFood } from '../store/GoodFoodContext';
import { rm } from '../store/logic';
import {
  COMMUNITY_TOPICS,
  KL_LOCATIONS,
  type CommunityTopic,
  type MenuItem,
} from '../store/types';

interface CommunitySpaceViewProps {
  onSelectDish?: (dish: MenuItem) => void;
}

export const CommunitySpaceView: React.FC<CommunitySpaceViewProps> = ({ onSelectDish }) => {
  const {
    me,
    menu,
    communityPosts,
    customerChatMessages,
    createCommunityPost,
    toggleLikePost,
    replyCommunityPost,
    sendCustomerChatMessage,
    addToCart,
    showToast,
  } = useGoodFood();

  const [spaceMode, setSpaceMode] = useState<'feed' | 'chat'>('chat');
  const [topicFilter, setTopicFilter] = useState<'All' | CommunityTopic>('All');
  const [locationFilter, setLocationFilter] = useState<string>('All Areas');
  const [showComposer, setShowComposer] = useState(false);

  // Feed post composer state
  const [newTopic, setNewTopic] = useState<CommunityTopic>('Recipe Share');
  const [newLocation, setNewLocation] = useState<string>(KL_LOCATIONS[0]);
  const [newDishId, setNewDishId] = useState<string>('');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [includeRecipe, setIncludeRecipe] = useState(true);
  const [prepMinutes, setPrepMinutes] = useState('15');
  const [servings, setServings] = useState('2');
  const [ingredientsText, setIngredientsText] = useState('');
  const [stepsText, setStepsText] = useState('');

  // Reply drafts on community posts
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

  // Live Customer Lounge Chat state
  const [chatText, setChatText] = useState('');
  const [chatDishId, setChatDishId] = useState('');
  const [showQuickRecipe, setShowQuickRecipe] = useState(false);
  const [chatRecipeTitle, setChatRecipeTitle] = useState('');
  const [chatRecipeNote, setChatRecipeNote] = useState('');

  const filteredPosts = useMemo(
    () =>
      communityPosts.filter((p) => {
        const matchTopic = topicFilter === 'All' || p.topic === topicFilter;
        const matchLocation = locationFilter === 'All Areas' || p.locationArea === locationFilter;
        return matchTopic && matchLocation;
      }),
    [communityPosts, topicFilter, locationFilter],
  );

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) {
      showToast('Enter a title and message for your community post.');
      return;
    }

    const ingredients = ingredientsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const steps = stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const hasRecipe =
      (includeRecipe || newTopic === 'Recipe Share') && ingredients.length > 0 && steps.length > 0;

    createCommunityPost({
      topic: newTopic,
      locationArea: newLocation,
      dishId: newDishId ? Number(newDishId) : undefined,
      title: newTitle,
      body: newBody,
      recipe: hasRecipe
        ? {
            prepMinutes: Math.max(1, Number(prepMinutes) || 15),
            servings: Math.max(1, Number(servings) || 2),
            ingredients,
            steps,
          }
        : undefined,
    });

    setNewTitle('');
    setNewBody('');
    setNewDishId('');
    setIngredientsText('');
    setStepsText('');
    setShowComposer(false);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    sendCustomerChatMessage({
      text: chatText,
      recommendedDishId: chatDishId ? Number(chatDishId) : undefined,
      recipeTitle: showQuickRecipe ? chatRecipeTitle : undefined,
      recipeNote: showQuickRecipe ? chatRecipeNote : undefined,
    });
    setChatText('');
    setChatDishId('');
    setChatRecipeTitle('');
    setChatRecipeNote('');
    setShowQuickRecipe(false);
  };

  return (
    <div className="space-y-5">
      {/* Header & Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#071C46] dark:text-white">
            Food Community, Recipes & Customer Chat
          </h1>
          <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
            Chat live with fellow foodies, recommend favourite dishes, and swap homemade recipes.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-full bg-[#FAE3EB] dark:bg-[#1C1C24] border border-[#FABFD7]/60 dark:border-[#2D2D3A]">
          <button
            type="button"
            onClick={() => setSpaceMode('chat')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold cursor-pointer transition-colors ${
              spaceMode === 'chat'
                ? 'bg-[#071C46] text-white dark:bg-[#F5297F]'
                : 'text-[#071C46] dark:text-[#A1A1AA]'
            }`}
          >
            <MessagesSquare className="w-3.5 h-3.5" />
            <span>Customer Chat ({customerChatMessages.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSpaceMode('feed')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold cursor-pointer transition-colors ${
              spaceMode === 'feed'
                ? 'bg-[#071C46] text-white dark:bg-[#F5297F]'
                : 'text-[#071C46] dark:text-[#A1A1AA]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Recipes & Spots ({communityPosts.length})</span>
          </button>
        </div>
      </div>

      {/* LIVE CUSTOMER LOUNGE CHAT */}
      {spaceMode === 'chat' && (
        <section className="rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 bg-[#071C46] text-white flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <MessagesSquare className="w-5 h-5 text-[#FB9CBE]" />
              <div>
                <div className="text-sm font-extrabold">KL Foodie Lounge</div>
                <div className="text-[11px] text-[#FAE3EB]/80">
                  Recommend dishes, tag cravings, and swap quick kitchen recipes
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSpaceMode('feed');
                setNewTopic('Recipe Share');
                setIncludeRecipe(true);
                setShowComposer(true);
              }}
              className="px-3.5 py-1.5 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
            >
              + Post Full Recipe
            </button>
          </div>

          <div className="p-4 sm:p-5 space-y-3.5 max-h-[420px] overflow-y-auto">
            {customerChatMessages.map((msg) => {
              const isMine = msg.authorId === me?.id;
              const recDish = msg.recommendedDishId
                ? menu.find((m) => m.id === msg.recommendedDishId)
                : undefined;

              return (
                <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[90%] sm:max-w-[75%] rounded-3xl p-4 space-y-2 border ${
                      isMine
                        ? 'bg-[#FAE3EB]/55 dark:bg-[#262632] border-[#F5297F]/40'
                        : 'bg-[#FEFDFD] dark:bg-[#121216] border-[#FABFD7]/60 dark:border-[#2D2D3A]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span>{msg.authorEmoji}</span>
                      <span className="font-extrabold text-[#071C46] dark:text-white">
                        {msg.authorName}
                      </span>
                      {msg.authorMember && (
                        <span title="GOODFOOD+ Member" className="inline-flex">
                          <Crown className="w-3.5 h-3.5 text-[#F5297F]" />
                        </span>
                      )}
                      {msg.authorVerifiedStudent && (
                        <span title="Verified Student" className="inline-flex">
                          <GraduationCap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        </span>
                      )}
                      <span className="text-[11px] text-[#5D6581] dark:text-[#A1A1AA]">
                        · {msg.createdAt}
                      </span>
                    </div>

                    <p className="text-sm text-[#071C46] dark:text-[#E2E8F0]">{msg.text}</p>

                    {recDish && (
                      <div className="p-2.5 rounded-2xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/70 dark:border-[#3A3A48] flex items-center gap-3">
                        <img
                          src={recDish.imageUrl}
                          alt={recDish.name}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-xl object-cover shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <button
                            type="button"
                            onClick={() => onSelectDish?.(recDish)}
                            className="text-xs font-extrabold text-[#071C46] dark:text-white hover:text-[#F5297F] truncate block text-left cursor-pointer"
                          >
                            Recommended: {recDish.name}
                          </button>
                          <div className="text-[11px] text-[#5D6581] dark:text-[#A1A1AA]">
                            {recDish.dietary} · {rm(recDish.price)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => addToCart(recDish.id, 1)}
                          className="px-3 py-1 rounded-full bg-[#F5297F] text-white text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          + Order
                        </button>
                      </div>
                    )}

                    {msg.recipeTitle && (
                      <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-1">
                        <div className="text-xs font-extrabold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                          <ChefHat className="w-3.5 h-3.5" />
                          <span>Quick Recipe: {msg.recipeTitle}</span>
                        </div>
                        {msg.recipeNote && (
                          <p className="text-xs text-[#071C46] dark:text-[#E2E8F0]">
                            {msg.recipeNote}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleSendChat}
            className="p-4 border-t border-[#FABFD7]/50 dark:border-[#2D2D3A] bg-[#FEFDFD] dark:bg-[#121216] space-y-2.5"
          >
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Recommend a dish in chat"
                value={chatDishId}
                onChange={(e) => setChatDishId(e.target.value)}
                className="px-3 py-1.5 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#1C1C24] text-xs font-bold"
              >
                <option value="">Recommend a dish (optional)</option>
                {menu.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} · {rm(m.price)} ({m.dietary})
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setShowQuickRecipe((s) => !s)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                  showQuickRecipe
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'border-[#FABFD7] dark:border-[#2D2D3A] text-[#071C46] dark:text-[#E2E8F0]'
                }`}
              >
                <ChefHat className="w-3.5 h-3.5" />
                <span>{showQuickRecipe ? 'Remove Recipe Card' : 'Attach Quick Recipe'}</span>
              </button>
            </div>

            {showQuickRecipe && (
              <div className="grid sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={chatRecipeTitle}
                  onChange={(e) => setChatRecipeTitle(e.target.value)}
                  placeholder="Recipe title (e.g. Spicy Peanut Sauce)"
                  aria-label="Quick recipe title"
                  className="px-3.5 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#1C1C24] text-xs"
                />
                <input
                  type="text"
                  value={chatRecipeNote}
                  onChange={(e) => setChatRecipeNote(e.target.value)}
                  placeholder="Ingredients / quick method..."
                  aria-label="Quick recipe ingredients and method"
                  className="px-3.5 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#1C1C24] text-xs"
                />
              </div>
            )}

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Chat with other customers, recommend dishes, or share recipe tips..."
                aria-label="Customer lounge chat message"
                className="flex-1 px-4 py-2.5 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#1C1C24] text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F5297F] hover:bg-[#d91e6d] text-white text-xs font-extrabold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* RECIPES, FOOD & LOCATION WALL */}
      {spaceMode === 'feed' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(['All', ...COMMUNITY_TOPICS] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTopicFilter(t)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                    topicFilter === t
                      ? 'bg-[#071C46] text-white dark:bg-[#F5297F]'
                      : 'bg-[#FAE3EB]/70 dark:bg-[#1C1C24] border border-[#FABFD7]/50 dark:border-[#2D2D3A]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Filter by location area"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="px-3.5 py-1.5 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#1C1C24] text-xs font-bold"
              >
                <option value="All Areas">All KL Areas</option>
                {KL_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setShowComposer((s) => !s)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F5297F] hover:bg-[#d91e6d] text-white text-xs font-extrabold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{showComposer ? 'Close Composer' : 'Share Recipe / Post'}</span>
              </button>
            </div>
          </div>

          {showComposer && (
            <form
              onSubmit={handleCreatePost}
              className="p-5 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#F5297F]/60 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-extrabold text-[#071C46] dark:text-white">
                  Share a Recipe, Dish Recommendation, or Location Spot
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeRecipe || newTopic === 'Recipe Share'}
                    onChange={(e) => setIncludeRecipe(e.target.checked)}
                    className="accent-[#F5297F]"
                  />
                  <span>Include Recipe Steps</span>
                </label>
              </div>

              <div className="grid sm:grid-cols-3 gap-2.5">
                <select
                  aria-label="Discussion topic"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value as CommunityTopic)}
                  className="px-3 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs font-bold"
                >
                  {COMMUNITY_TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Location area"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  className="px-3 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs font-bold"
                >
                  {KL_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Tag a dish (optional)"
                  value={newDishId}
                  onChange={(e) => setNewDishId(e.target.value)}
                  className="px-3 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs font-bold"
                >
                  <option value="">Recommend a dish (optional)</option>
                  {menu.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.dietary})
                    </option>
                  ))}
                </select>
              </div>

              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Headline (e.g. Homemade Garlic Chili Crunch or Best supper in KLCC)"
                required
                className="w-full px-4 py-2.5 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
              />
              <textarea
                rows={2}
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                placeholder="Share what makes it great, pairings, or location notes..."
                required
                className="w-full px-4 py-2.5 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
              />

              {(includeRecipe || newTopic === 'Recipe Share') && (
                <div className="p-4 rounded-2xl bg-[#FAE3EB]/35 dark:bg-[#262632] space-y-2.5">
                  <div className="text-xs font-extrabold text-[#071C46] dark:text-[#FB9CBE] flex items-center gap-1.5">
                    <ChefHat className="w-4 h-4 text-[#F5297F]" />
                    <span>Recipe Details</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="number"
                      min={1}
                      value={prepMinutes}
                      onChange={(e) => setPrepMinutes(e.target.value)}
                      placeholder="Prep minutes"
                      aria-label="Prep time in minutes"
                      className="px-3 py-2 rounded-xl border border-[#FABFD7] dark:border-[#3A3A48] bg-white dark:bg-[#121216] text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      value={servings}
                      onChange={(e) => setServings(e.target.value)}
                      placeholder="Servings"
                      aria-label="Number of servings"
                      className="px-3 py-2 rounded-xl border border-[#FABFD7] dark:border-[#3A3A48] bg-white dark:bg-[#121216] text-xs"
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={ingredientsText}
                    onChange={(e) => setIngredientsText(e.target.value)}
                    placeholder="Ingredients (one per line)&#10;e.g. 2 tbsp chilli flakes&#10;3 cloves crispy garlic"
                    aria-label="Recipe ingredients one per line"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#FABFD7] dark:border-[#3A3A48] bg-white dark:bg-[#121216] text-xs"
                  />
                  <textarea
                    rows={3}
                    value={stepsText}
                    onChange={(e) => setStepsText(e.target.value)}
                    placeholder="Preparation steps (one per line)&#10;e.g. Toast garlic in warm oil until golden.&#10;Pour over chili flakes & season with salt."
                    aria-label="Recipe steps one per line"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#FABFD7] dark:border-[#3A3A48] bg-white dark:bg-[#121216] text-xs"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowComposer(false)}
                  className="px-4 py-2 text-xs font-bold text-[#5D6581] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
                >
                  Post to Community
                </button>
              </div>
            </form>
          )}

          {/* Posts Feed */}
          <div className="space-y-4">
            {filteredPosts.length === 0 ? (
              <div className="p-8 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] text-center text-sm text-[#5D6581] dark:text-[#A1A1AA]">
                No discussions match this filter yet. Start the conversation!
              </div>
            ) : (
              filteredPosts.map((post) => {
                const liked = me ? post.likedByUserIds.includes(me.id) : false;
                const taggedDish = post.dishId ? menu.find((m) => m.id === post.dishId) : undefined;
                return (
                  <article
                    key={post.id}
                    className="p-5 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] space-y-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#FAE3EB] dark:bg-[#262632] flex items-center justify-center text-lg shrink-0">
                          {post.authorEmoji}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 text-sm font-extrabold text-[#071C46] dark:text-white">
                            <span>{post.authorName}</span>
                            {post.authorMember && (
                              <span title="GOODFOOD+ Member" className="inline-flex">
                                <Crown className="w-3.5 h-3.5 text-[#F5297F]" />
                              </span>
                            )}
                            {post.authorVerifiedStudent && (
                              <span title="Verified Student" className="inline-flex">
                                <GraduationCap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#5D6581] dark:text-[#A1A1AA]">
                            {post.authorRole} · {post.createdAt}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs font-bold">
                        <span className="inline-flex items-center gap-1 text-[#5D6581] dark:text-[#A1A1AA]">
                          <MapPin className="w-3.5 h-3.5 text-[#F5297F]" />
                          <span>{post.locationArea}</span>
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FAE3EB] dark:bg-[#262632] text-[#071C46] dark:text-[#FB9CBE]">
                          {post.topic}
                        </span>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-base font-extrabold text-[#071C46] dark:text-white">
                        {post.title}
                      </h3>
                      <p className="text-sm text-[#5D6581] dark:text-[#CBD5E1] mt-1">{post.body}</p>
                    </div>

                    {post.recipe && (
                      <div className="p-4 rounded-2xl bg-[#FAE3EB]/35 dark:bg-[#262632] border border-[#FABFD7]/50 dark:border-[#3A3A48] space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-[#071C46] dark:text-[#FB9CBE]">
                          <span className="inline-flex items-center gap-1.5">
                            <ChefHat className="w-4 h-4 text-[#F5297F]" />
                            <span>Customer Recipe</span>
                          </span>
                          <span className="inline-flex items-center gap-2 text-[#5D6581] dark:text-[#A1A1AA]">
                            <Clock className="w-3.5 h-3.5" />
                            <span>
                              {post.recipe.prepMinutes} min · {post.recipe.servings} servings
                            </span>
                          </span>
                        </div>
                        <div className="grid sm:grid-cols-2 gap-3 text-xs">
                          <div>
                            <div className="font-bold uppercase tracking-wider text-[10px] text-[#F5297F] mb-1">
                              Ingredients
                            </div>
                            <ul className="space-y-1 list-disc list-inside text-[#071C46] dark:text-[#E2E8F0]">
                              {post.recipe.ingredients.map((ing, idx) => (
                                <li key={idx}>{ing}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <div className="font-bold uppercase tracking-wider text-[10px] text-[#F5297F] mb-1">
                              Steps
                            </div>
                            <ol className="space-y-1 list-decimal list-inside text-[#071C46] dark:text-[#E2E8F0]">
                              {post.recipe.steps.map((st, idx) => (
                                <li key={idx}>{st}</li>
                              ))}
                            </ol>
                          </div>
                        </div>
                      </div>
                    )}

                    {taggedDish && (
                      <div className="p-2.5 rounded-2xl bg-[#FAE3EB]/45 dark:bg-[#262632] border border-[#FABFD7]/50 dark:border-[#3A3A48] flex items-center gap-3">
                        <img
                          src={taggedDish.imageUrl}
                          alt={taggedDish.name}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-xl object-cover shrink-0"
                        />
                        <button
                          type="button"
                          onClick={() => onSelectDish?.(taggedDish)}
                          className="flex-1 min-w-0 text-left cursor-pointer"
                        >
                          <div className="text-xs font-extrabold text-[#071C46] dark:text-white truncate flex items-center gap-1.5">
                            <UtensilsCrossed className="w-3.5 h-3.5 text-[#F5297F]" />
                            <span>{taggedDish.name}</span>
                          </div>
                          <div className="text-[11px] text-[#5D6581] dark:text-[#A1A1AA]">
                            {taggedDish.dietary} · {taggedDish.category} · {rm(taggedDish.price)}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => addToCart(taggedDish.id, 1)}
                          className="px-3 py-1.5 rounded-full bg-[#F5297F] text-white text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          + Order
                        </button>
                      </div>
                    )}

                    <div className="flex items-center gap-4 pt-1 border-t border-[#FABFD7]/40 dark:border-[#2D2D3A] text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => toggleLikePost(post.id)}
                        className={`inline-flex items-center gap-1.5 cursor-pointer ${
                          liked
                            ? 'text-[#F5297F]'
                            : 'text-[#5D6581] dark:text-[#A1A1AA] hover:text-[#F5297F]'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${liked ? 'fill-[#F5297F]' : ''}`} />
                        <span className="tabular-nums">{post.likedByUserIds.length} Helpful</span>
                      </button>
                      <span className="inline-flex items-center gap-1.5 text-[#5D6581] dark:text-[#A1A1AA]">
                        <MessageCircle className="w-4 h-4" />
                        <span className="tabular-nums">{post.replies.length} Replies</span>
                      </span>
                    </div>

                    {post.replies.length > 0 && (
                      <div className="space-y-2 pt-1">
                        {post.replies.map((r) => (
                          <div
                            key={r.id}
                            className="p-3 rounded-2xl bg-[#FAE3EB]/35 dark:bg-[#262632] text-xs space-y-0.5"
                          >
                            <div className="font-bold text-[#071C46] dark:text-[#FB9CBE]">
                              {r.authorEmoji} {r.authorName} · {r.authorRole} · {r.createdAt}
                            </div>
                            <p className="text-[#071C46] dark:text-[#E2E8F0]">{r.body}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={replyDrafts[post.id] ?? ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                        placeholder="Add a comment, recipe twist, or location tip..."
                        aria-label={`Reply to ${post.title}`}
                        className="flex-1 px-4 py-2 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const body = replyDrafts[post.id] ?? '';
                          if (!body.trim()) return;
                          replyCommunityPost(post.id, body);
                          setReplyDrafts((prev) => ({ ...prev, [post.id]: '' }));
                        }}
                        aria-label="Send comment"
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#071C46] dark:bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Reply</span>
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
};
