import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useGoodFood } from '../store/GoodFoodContext';
import { getMembershipPrice, rm } from '../store/logic';
import type { MembershipPlan } from '../store/types';

export const MembershipAndStudentPanel: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const {
    me,
    subscribeMembership,
    cancelMembership,
    requestStudentVerification,
    confirmStudentVerificationCode,
  } = useGoodFood();

  const [planChoice, setPlanChoice] = useState<MembershipPlan>(me?.membershipPlan ?? 'Monthly');
  const [university, setUniversity] = useState(me?.studentVerification?.university ?? '');
  const [studentEmail, setStudentEmail] = useState(me?.studentVerification?.studentEmail ?? '');
  const [studentId, setStudentId] = useState(me?.studentVerification?.studentId ?? '');
  const [cardProofName, setCardProofName] = useState(me?.studentVerification?.cardProofName ?? '');
  const [codeInput, setCodeInput] = useState('');
  const [studentError, setStudentError] = useState('');

  if (!me || me.roleId !== 1) return null;

  const isMember = me.membershipTier === 'GOODFOOD+';
  const svStatus = me.studentVerification?.status ?? 'Unverified';
  const isVerifiedStudent = svStatus === 'Verified';
  const monthlyPrice = getMembershipPrice('Monthly', isVerifiedStudent);
  const annualPrice = getMembershipPrice('Annual', isVerifiedStudent);

  const handleRequestStudent = (e: React.FormEvent) => {
    e.preventDefault();
    setStudentError('');
    const res = requestStudentVerification({
      university,
      studentEmail,
      studentId,
      cardProofName,
    });
    if (!res.ok) {
      setStudentError(res.error);
      return;
    }
    setCodeInput('');
  };

  const handleConfirmCode = (e: React.FormEvent) => {
    e.preventDefault();
    setStudentError('');
    const res = confirmStudentVerificationCode(codeInput);
    if (!res.ok) {
      setStudentError(res.error);
      return;
    }
    setCodeInput('');
  };

  return (
    <div className={`grid gap-4 ${compact ? 'grid-cols-1' : 'lg:grid-cols-2'}`}>
      {/* GOODFOOD+ Membership Card */}
      <section className="p-5 sm:p-6 rounded-3xl bg-[#071C46] text-white border border-[#FABFD7]/30 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#FB9CBE]">
              <Crown className="w-4 h-4" />
              <span>GOODFOOD+ Membership</span>
            </span>
            {isMember && (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                Active · {me.membershipPlan}
              </span>
            )}
          </div>
          <h3 className="text-xl font-extrabold leading-tight">
            {isMember
              ? 'Free Delivery & 5% Member Savings Active'
              : 'Unlimited Free Delivery + 5% Off Every Dish'}
          </h3>
          <p className="text-xs text-[#FAE3EB]/85">
            {isVerifiedStudent
              ? 'Verified Student Rate unlocked: save 50% on your GOODFOOD+ plan!'
              : 'Verify your student status to unlock half-price GOODFOOD+ rates plus 10% off every order.'}
          </p>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            {(['Monthly', 'Annual'] as const).map((p) => {
              const price = p === 'Monthly' ? monthlyPrice : annualPrice;
              const selected = planChoice === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlanChoice(p)}
                  className={`p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#F5297F] bg-[#F5297F]/20'
                      : 'border-white/15 bg-white/5 hover:border-white/35'
                  }`}
                >
                  <div className="text-xs font-bold text-[#FAE3EB]">{p}</div>
                  <div className="text-lg font-extrabold font-mono text-white mt-0.5">
                    {rm(price)}
                    <span className="text-[11px] font-normal text-[#FAE3EB]/75">
                      {p === 'Monthly' ? '/mo' : '/yr'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/15">
          {isMember ? (
            <>
              <span className="text-xs text-[#FAE3EB]/80 font-mono">
                Renews {me.membershipExpiresAt || 'next cycle'}
              </span>
              <div className="flex items-center gap-2">
                {me.membershipPlan !== planChoice && (
                  <button
                    type="button"
                    onClick={() => subscribeMembership(planChoice)}
                    className="px-4 py-2 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
                  >
                    Switch to {planChoice}
                  </button>
                )}
                <button
                  type="button"
                  onClick={cancelMembership}
                  className="px-3.5 py-2 rounded-full border border-white/25 text-xs font-semibold text-[#FAE3EB] hover:bg-white/10 cursor-pointer"
                >
                  Cancel Plan
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => subscribeMembership(planChoice)}
              className="w-full py-2.5 rounded-full bg-[#F5297F] hover:bg-[#d91e6d] text-white text-xs font-extrabold cursor-pointer"
            >
              Join GOODFOOD+ ({planChoice} · {rm(planChoice === 'Monthly' ? monthlyPrice : annualPrice)})
            </button>
          )}
        </div>
      </section>

      {/* Student Account & Verification Card */}
      <section className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7]/80 dark:border-[#2D2D3A] space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#F5297F]">
              <GraduationCap className="w-4 h-4" />
              <span>Student Verification</span>
            </span>
            <h3 className="text-lg font-extrabold text-[#071C46] dark:text-white mt-0.5">
              Campus 10% Discount + Half-Price GOODFOOD+
            </h3>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
              svStatus === 'Verified'
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                : svStatus === 'Pending'
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'bg-[#FAE3EB] dark:bg-[#262632] text-[#071C46] dark:text-[#A1A1AA]'
            }`}
          >
            {svStatus}
          </span>
        </div>

        {svStatus === 'Verified' && me.studentVerification && (
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-1.5 text-xs">
            <div className="flex items-center gap-1.5 font-extrabold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              <span>Verified Student Account Active</span>
            </div>
            <div className="text-[#071C46] dark:text-[#E2E8F0] font-semibold">
              {me.studentVerification.university}
            </div>
            <div className="text-[#5D6581] dark:text-[#A1A1AA] font-mono">
              ID: {me.studentVerification.studentId} · {me.studentVerification.studentEmail}
            </div>
            {me.studentVerification.verifiedAt && (
              <div className="text-[11px] text-[#5D6581] dark:text-[#A1A1AA]">
                Verified on {me.studentVerification.verifiedAt} · 10% Student Discount auto-applied at checkout.
              </div>
            )}
          </div>
        )}

        {svStatus === 'Pending' && me.studentVerification && (
          <form onSubmit={handleConfirmCode} className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-[#FAE3EB]/50 dark:bg-[#262632] text-xs space-y-1">
              <div className="font-bold text-[#071C46] dark:text-white">
                {me.studentVerification.university} · ID {me.studentVerification.studentId}
              </div>
              <div className="text-[#5D6581] dark:text-[#A1A1AA] font-mono">
                Verification code dispatched to {me.studentVerification.studentEmail}
              </div>
              {me.studentVerification.pendingCode && (
                <div className="flex items-center justify-between pt-1.5">
                  <span className="text-[11px] font-bold text-[#F5297F]">
                    Campus Inbox Code:{' '}
                    <span className="font-mono text-sm">{me.studentVerification.pendingCode}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCodeInput(me.studentVerification?.pendingCode ?? '');
                      setStudentError('');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#071C46] dark:text-[#FB9CBE] hover:underline cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Fill Code</span>
                  </button>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="Enter 6-digit campus code"
                aria-label="Campus verification code"
                className="flex-1 px-3.5 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm font-mono"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Verify Student</span>
              </button>
            </div>
            {studentError && (
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F5297F]">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{studentError}</span>
              </div>
            )}
          </form>
        )}

        {svStatus === 'Unverified' && (
          <form onSubmit={handleRequestStudent} className="space-y-2.5">
            <input
              type="text"
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              placeholder="University / College Name (e.g. Universiti Malaya)"
              aria-label="University name"
              className="w-full px-3.5 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs"
            />
            <div className="grid sm:grid-cols-2 gap-2">
              <input
                type="email"
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                placeholder="Campus Email (.edu / .edu.my)"
                aria-label="Campus student email"
                className="px-3.5 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs"
              />
              <input
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="Student Matrix ID (e.g. UM240189)"
                aria-label="Student Matrix ID"
                className="px-3.5 py-2 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs font-mono"
              />
            </div>

            <label className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-2xl border border-dashed border-[#FABFD7] dark:border-[#3A3A48] text-xs cursor-pointer hover:border-[#F5297F]">
              <span className="flex items-center gap-2 text-[#5D6581] dark:text-[#A1A1AA] truncate">
                <Upload className="w-3.5 h-3.5 text-[#F5297F] shrink-0" />
                <span className="truncate">
                  {cardProofName ? `Matrix Card: ${cardProofName}` : 'Attach Student ID Card (optional)'}
                </span>
              </span>
              <input
                type="file"
                accept="image/*,.pdf"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setCardProofName(f.name);
                }}
              />
              <span className="text-[11px] font-bold text-[#F5297F] shrink-0">Choose File</span>
            </label>

            {studentError && (
              <div className="flex items-start gap-1.5 text-xs font-semibold text-[#F5297F]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{studentError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 rounded-full bg-[#071C46] dark:bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
            >
              Send Campus Verification Code
            </button>
          </form>
        )}
      </section>
    </div>
  );
};
