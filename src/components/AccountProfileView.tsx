import React, { useEffect, useState } from 'react';
import { Check, Crown, GraduationCap, LogOut, Palette, Save } from 'lucide-react';
import { useGoodFood } from '../store/GoodFoodContext';
import { DIETARY_LABELS, ROLE_NAMES, type DietaryLabel } from '../store/types';
import { MembershipAndStudentPanel } from './MembershipAndStudentPanel';

const AVATAR_EMOJIS = ['😋', '🍜', '🥟', '🧋', '🎓', '🛵', '🧑‍🍳', '💼', '🛟', '🔐', '🌶️', '🥗'];
const ACCENT_COLORS = ['#F5297F', '#071C46', '#10B981', '#6366F1', '#D97706', '#0EA5E9'];

interface AccountProfileViewProps {
  rightSidebar?: React.ReactNode;
}

export const AccountProfileView: React.FC<AccountProfileViewProps> = ({ rightSidebar }) => {
  const { me, updateProfile, logout } = useGoodFood();

  const [name, setName] = useState(me?.name ?? '');
  const [phone, setPhone] = useState(me?.phone ?? '');
  const [email, setEmail] = useState(me?.email ?? '');
  const [address, setAddress] = useState(me?.address ?? '');
  const [headline, setHeadline] = useState(me?.headline ?? '');
  const [work, setWork] = useState(me?.work ?? '');
  const [skills, setSkills] = useState(me?.skills ?? '');
  const [bioOrAbout, setBioOrAbout] = useState(
    me?.roleId === 1 ? me?.bio || me?.about || '' : me?.about || me?.bio || '',
  );
  const [emoji, setEmoji] = useState(me?.emoji ?? '😋');
  const [color, setColor] = useState(me?.color ?? '#F5297F');
  const [dietaryPref, setDietaryPref] = useState<'All' | DietaryLabel>(me?.dietaryPref ?? 'All');

  useEffect(() => {
    if (!me) return;
    setName(me.name);
    setPhone(me.phone);
    setEmail(me.email);
    setAddress(me.address);
    setHeadline(me.headline);
    setWork(me.work);
    setSkills(me.skills);
    setBioOrAbout(me.roleId === 1 ? me.bio || me.about || '' : me.about || me.bio || '');
    setEmoji(me.emoji);
    setColor(me.color || '#F5297F');
    setDietaryPref(me.dietaryPref ?? 'All');
  }, [me]);

  if (!me) return null;

  const isCustomer = me.roleId === 1;
  const roleLabel = ROLE_NAMES[me.roleId];
  const isMember = me.membershipTier === 'GOODFOOD+';
  const isVerifiedStudent = me.studentVerification?.status === 'Verified';

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(me.id, {
      name: name.trim() || me.name,
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      headline: headline.trim(),
      work: work.trim(),
      skills: skills.trim(),
      bio: isCustomer ? bioOrAbout.trim() : me.bio,
      about: !isCustomer ? bioOrAbout.trim() : me.about,
      emoji,
      color,
      dietaryPref: isCustomer ? dietaryPref : me.dietaryPref,
    });
  };

  return (
    <div className="space-y-6">
      <div className={`grid gap-6 ${rightSidebar ? 'lg:grid-cols-3' : 'grid-cols-1'}`}>
        <form
          onSubmit={handleSave}
          className={`${rightSidebar ? 'lg:col-span-2' : 'max-w-3xl'} p-6 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] space-y-5`}
        >
          {/* Header Identity Card */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#FABFD7]/45 dark:border-[#2D2D3A]">
            <div className="flex items-center gap-4 min-w-0">
              <div
                style={{ borderColor: color }}
                className="w-16 h-16 rounded-full bg-[#FAE3EB] dark:bg-[#262632] flex items-center justify-center text-3xl border-2 shrink-0"
              >
                {emoji}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-extrabold text-[#071C46] dark:text-white truncate">
                    {name || me.name}
                  </h2>
                  {isMember && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#F5297F]">
                      <Crown className="w-3.5 h-3.5" /> GOODFOOD+
                    </span>
                  )}
                  {isVerifiedStudent && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      <GraduationCap className="w-3.5 h-3.5" /> Verified Student
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA] font-mono">
                  {roleLabel} · @{me.username}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] text-xs font-bold hover:border-[#F5297F] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log out</span>
            </button>
          </div>

          {/* Avatar Emoji & Accent Swatch */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-2">
                Profile Avatar Emoji
              </span>
              <div className="flex flex-wrap gap-1.5">
                {AVATAR_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setEmoji(em)}
                    aria-label={`Select avatar ${em}`}
                    className={`w-9 h-9 rounded-full flex items-center justify-center text-lg border transition-transform cursor-pointer ${
                      emoji === em
                        ? 'border-[#F5297F] bg-[#FAE3EB] dark:bg-[#F5297F]/20 scale-105'
                        : 'border-[#FABFD7]/50 dark:border-[#2D2D3A] hover:border-[#F5297F]'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="flex items-center gap-1.5 text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-2">
                <Palette className="w-3.5 h-3.5 text-[#F5297F]" />
                <span>Profile Accent Color</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {ACCENT_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    aria-label={`Accent color ${c}`}
                    style={{ backgroundColor: c }}
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-white cursor-pointer border-2 ${
                      color === c ? 'border-[#071C46] dark:border-white scale-110' : 'border-transparent'
                    }`}
                  >
                    {color === c && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Core Customizable Fields */}
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-1">
                Display Name
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-1">
                Role Headline
              </span>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g. Spicy Sambal Connoisseur"
                className="w-full px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-1">
                Email Address
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-1">
                Mobile Phone
              </span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm font-mono"
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-1">
                {isCustomer ? 'Default Delivery Address' : 'Hub / Base Location'}
              </span>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-1">
                {isCustomer ? 'Campus / Workplace' : 'Team / Kitchen'}
              </span>
              <input
                type="text"
                value={work}
                onChange={(e) => setWork(e.target.value)}
                className="w-full px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
              />
            </label>
          </div>

          <label className="block">
            <span className="block text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-1">
              {isCustomer ? 'Favourite Cuisines & Interests' : 'Role Specialties / Skills'}
            </span>
            <input
              type="text"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              placeholder="Comma-separated interests or skills"
              className="w-full px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
            />
          </label>

          {isCustomer && (
            <div>
              <span className="block text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-1.5">
                Default Dietary Preference
              </span>
              <div className="flex flex-wrap gap-2">
                {(['All', ...DIETARY_LABELS] as const).map((pref) => (
                  <button
                    key={pref}
                    type="button"
                    onClick={() => setDietaryPref(pref)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      dietaryPref === pref
                        ? 'bg-[#071C46] text-white dark:bg-[#F5297F]'
                        : 'bg-[#FAE3EB]/70 dark:bg-[#262632] text-[#071C46] dark:text-[#E2E8F0]'
                    }`}
                  >
                    {pref}
                  </button>
                ))}
              </div>
            </div>
          )}

          <label className="block">
            <span className="block text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] mb-1">
              {isCustomer ? 'Food Bio' : 'About Me'}
            </span>
            <textarea
              rows={3}
              value={bioOrAbout}
              onChange={(e) => setBioOrAbout(e.target.value)}
              placeholder="Share a short note about yourself..."
              className="w-full px-4 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm"
            />
          </label>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F5297F] hover:bg-[#d91e6d] text-white text-xs font-extrabold cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Account Settings</span>
          </button>
        </form>

        {rightSidebar && <div className="space-y-4">{rightSidebar}</div>}
      </div>

      {isCustomer && <MembershipAndStudentPanel />}
    </div>
  );
};
