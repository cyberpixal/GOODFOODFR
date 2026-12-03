import React, { useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import { useGoodFood } from '../store/GoodFoodContext';
import { distributePostersToColumns, validateStudentVerificationInput } from '../store/logic';
import { POSTER_IMAGES } from '../store/seed';
import { ROLE_NAMES } from '../store/types';
import { DayNightSwitch } from './DayNightSwitch';
import { GoodFoodLogo } from './GoodFoodLogo';

type AuthMethod = 'username' | 'email' | 'phone';

const DEMO_ACCOUNTS = [
  { username: 'omar', pass: '7645', role: 'Customer', name: 'Abdelazim Omar' },
  { username: 'aina', pass: '2026', role: 'Customer · Verified Student + GOODFOOD+', name: 'Aina Sofea' },
  { username: 'saleh', pass: '1467', role: 'Restaurant', name: 'Alawlaqi Saleh' },
  { username: 'basim', pass: '2465', role: 'Delivery Rider', name: 'Syed Basim Ali' },
  { username: 'wasy', pass: '1234', role: 'Manager', name: 'Ibne Wassy' },
  { username: 'hafsa', pass: '2234', role: 'Support Staff', name: 'Hafsa Hossen' },
  { username: 'tavonga', pass: '5543', role: 'Administrator', name: 'Tavonga Murowe' },
];

export const AuthPage: React.FC = () => {
  const { login, loginAsDemo, signUp } = useGoodFood();
  const [signup, setSignup] = useState(false);
  const [method, setMethod] = useState<AuthMethod>('username');
  const [roleId, setRoleId] = useState<1 | 3>(1);
  const [hidePass, setHidePass] = useState(true);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [smsCodeSent, setSmsCodeSent] = useState(false);
  const [smsCode, setSmsCode] = useState('');
  const [accountType, setAccountType] = useState<'Standard' | 'Student'>('Standard');
  const [university, setUniversity] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [error, setError] = useState('');
  const [showDemoModal, setShowDemoModal] = useState(false);

  // Demo OTP state for username sign-up
  const [otpModal, setOtpModal] = useState<{ code: string } | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');

  const generateOtp = () => String(100000 + Math.floor(Math.random() * 900000));

  const checkStudentSignup = (): string | null => {
    if (!(signup && roleId === 1 && accountType === 'Student')) return null;
    const res = validateStudentVerificationInput({
      university,
      studentEmail: studentEmail || (method === 'email' ? email : ''),
      studentId,
    });
    return res.ok ? null : res.error;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (method === 'username') {
      if (!signup) {
        const err = login(username, password);
        if (err) setError(err);
        return;
      }
      if (!name.trim() || !username.trim()) {
        setError('Please fill in your full name and username.');
        return;
      }
      if (phone.trim().length < 7) {
        setError('Please enter a valid phone number for OTP verification.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      const studentErr = checkStudentSignup();
      if (studentErr) {
        setError(studentErr);
        return;
      }
      setOtpInput('');
      setOtpError('');
      setOtpModal({ code: generateOtp() });
      return;
    }

    if (method === 'email') {
      if (!email.includes('@') || password.length < 6) {
        setError('Enter a valid email address and a password of 6+ characters.');
        return;
      }
      if (signup) {
        const studentErr = checkStudentSignup();
        if (studentErr) {
          setError(studentErr);
          return;
        }
        const generatedUname = email.split('@')[0];
        const err = signUp({
          name: name.trim() || generatedUname,
          username: generatedUname,
          phone: phone || '0123456789',
          password,
          roleId,
          email,
          accountType: roleId === 1 ? accountType : 'Standard',
          university,
          studentEmail: studentEmail || email,
          studentId,
        });
        if (err) setError(err);
      } else {
        // Match seeded demo user by email or create external customer session
        const demoMatch = DEMO_ACCOUNTS.find((d) => email.toLowerCase().includes(d.username));
        if (demoMatch) {
          loginAsDemo(demoMatch.username);
        } else {
          const uname = email.split('@')[0];
          const err = signUp({
            name: uname,
            username: uname,
            phone: '0123456789',
            password,
            roleId: 1,
            email,
          });
          if (err) setError(err);
        }
      }
      return;
    }

    // Phone SMS flow
    if (!smsCodeSent) {
      if (phone.trim().length < 8) {
        setError('Enter a valid mobile number (e.g. 012 345 6789).');
        return;
      }
      const studentErr = checkStudentSignup();
      if (studentErr) {
        setError(studentErr);
        return;
      }
      setSmsCodeSent(true);
      return;
    }
    if (smsCode.trim().length < 6) {
      setError('Enter the 6-digit SMS verification code (demo: 123456).');
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    const err = signUp({
      name: name.trim() || `Guest ${cleanPhone.slice(-4)}`,
      username: `sms_${cleanPhone.slice(-6)}`,
      phone,
      password: 'sms_verified_user',
      roleId: signup ? roleId : 1,
      accountType: signup && roleId === 1 ? accountType : 'Standard',
      university,
      studentEmail,
      studentId,
    });
    if (err) setError(err);
  };

  const confirmDemoOtp = () => {
    if (!otpModal) return;
    if (otpInput.trim() !== otpModal.code) {
      setOtpError(`Incorrect OTP code. Enter ${otpModal.code} to verify.`);
      return;
    }
    const err = signUp({
      name,
      username,
      phone,
      password,
      roleId,
      accountType: roleId === 1 ? accountType : 'Standard',
      university,
      studentEmail,
      studentId,
    });
    if (err) {
      setOtpModal(null);
      setError(err);
    } else {
      setOtpModal(null);
    }
  };

  const posterColumns = distributePostersToColumns(POSTER_IMAGES, 4);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#071C46] dark:bg-[#0B0B0F] flex items-center justify-center p-4">
      {/* Opposing Vertical Poster Wall featuring all 33 posters across 4 columns */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 grid grid-cols-2 md:grid-cols-4 gap-3 p-3 opacity-55"
      >
        {posterColumns.map((base, colIdx) => {
          const isUp = colIdx % 2 === 1;
          const imgs = [...base, ...base];
          return (
            <div key={colIdx} className="relative h-full overflow-hidden rounded-2xl">
              <div className={`flex flex-col gap-3 ${isUp ? 'gf-poster-up' : 'gf-poster-down'}`}>
                {imgs.map((src, i) => (
                  <div
                    key={`${colIdx}-${i}`}
                    className="w-full aspect-[3/4] rounded-2xl overflow-hidden bg-[#1C1C24]"
                  >
                    <img
                      src={src}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Uniform Dark Overlay Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#071C46]/78 dark:bg-[#0B0B0F]/84"
      />

      {/* Top-Right Day/Night Switch */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-3 bg-white/90 dark:bg-[#1C1C24]/90 px-3 py-1.5 rounded-full border border-[#FABFD7] dark:border-[#2D2D3A] shadow-md">
        <span className="text-xs font-semibold text-[#071C46] dark:text-[#E2E8F0]">Theme</span>
        <DayNightSwitch />
      </div>

      {/* Clean Login / Sign-up Card */}
      <main className="relative z-10 w-full max-w-[420px] rounded-[28px] bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] shadow-2xl p-6 sm:p-7">
        <div className="flex flex-col items-center text-center mb-5">
          <GoodFoodLogo size={40} />
          <p className="mt-1.5 text-xs font-medium tracking-wide text-[#5D6581] dark:text-[#A1A1AA]">
            Order · Enjoy · Delivered
          </p>
        </div>

        {/* Log in / Sign up Toggle */}
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="grid grid-cols-2 p-1 rounded-full bg-[#FAE3EB] dark:bg-[#262632] mb-4"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!signup}
            onClick={() => {
              setSignup(false);
              setError('');
              setSmsCodeSent(false);
            }}
            className={`py-2 rounded-full text-sm font-bold transition-colors cursor-pointer ${
              !signup
                ? 'bg-[#071C46] text-white dark:bg-[#F5297F]'
                : 'text-[#071C46] dark:text-[#A1A1AA]'
            }`}
          >
            Log in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={signup}
            onClick={() => {
              setSignup(true);
              setError('');
              setSmsCodeSent(false);
            }}
            className={`py-2 rounded-full text-sm font-bold transition-colors cursor-pointer ${
              signup
                ? 'bg-[#071C46] text-white dark:bg-[#F5297F]'
                : 'text-[#071C46] dark:text-[#A1A1AA]'
            }`}
          >
            Sign up
          </button>
        </div>

        {signup && (
          <div className="space-y-2.5 mb-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRoleId(1)}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  roleId === 1
                    ? 'bg-[#F5297F] text-white border-[#F5297F]'
                    : 'border-[#FABFD7] dark:border-[#2D2D3A] text-[#071C46] dark:text-[#E2E8F0]'
                }`}
              >
                Customer
              </button>
              <button
                type="button"
                onClick={() => setRoleId(3)}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  roleId === 3
                    ? 'bg-[#F5297F] text-white border-[#F5297F]'
                    : 'border-[#FABFD7] dark:border-[#2D2D3A] text-[#071C46] dark:text-[#E2E8F0]'
                }`}
              >
                Delivery Rider
              </button>
            </div>

            {roleId === 1 && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAccountType('Standard')}
                  className={`py-1.5 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    accountType === 'Standard'
                      ? 'bg-[#071C46] text-white border-[#071C46] dark:bg-white dark:text-[#071C46]'
                      : 'border-[#FABFD7] dark:border-[#2D2D3A] text-[#5D6581] dark:text-[#A1A1AA]'
                  }`}
                >
                  Standard Account
                </button>
                <button
                  type="button"
                  onClick={() => setAccountType('Student')}
                  className={`py-1.5 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer inline-flex items-center justify-center gap-1 ${
                    accountType === 'Student'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'border-[#FABFD7] dark:border-[#2D2D3A] text-[#5D6581] dark:text-[#A1A1AA]'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Student (10% Off)</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Method Selector */}
        <div className="flex items-center gap-2 mb-4">
          {(
            [
              ['username', 'Username'],
              ['email', 'Email'],
              ['phone', 'Phone SMS'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMethod(id);
                setError('');
                setSmsCodeSent(false);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                method === id
                  ? 'bg-[#F5297F] text-white'
                  : 'bg-[#FAE3EB]/70 dark:bg-[#262632] text-[#071C46] dark:text-[#E2E8F0]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {signup && !(method === 'phone' && smsCodeSent) && (
            <label className="block">
              <span className="sr-only">Full name</span>
              <div className="relative">
                <User className="w-4 h-4 text-[#5D6581] dark:text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm text-[#071C46] dark:text-white focus:outline-none focus:border-[#071C46] dark:focus:border-[#F5297F]"
                />
              </div>
            </label>
          )}

          {method === 'username' && (
            <>
              <label className="block">
                <span className="sr-only">Username</span>
                <div className="relative">
                  <User className="w-4 h-4 text-[#5D6581] dark:text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Username (e.g. omar)"
                    aria-label="Username"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm text-[#071C46] dark:text-white focus:outline-none focus:border-[#071C46] dark:focus:border-[#F5297F]"
                  />
                </div>
              </label>
              {signup && (
                <label className="block">
                  <span className="sr-only">Phone number</span>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#5D6581] dark:text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Phone (for demo OTP)"
                      className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm text-[#071C46] dark:text-white focus:outline-none focus:border-[#071C46] dark:focus:border-[#F5297F]"
                    />
                  </div>
                </label>
              )}
            </>
          )}

          {method === 'email' && (
            <label className="block">
              <span className="sr-only">Email address</span>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#5D6581] dark:text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm text-[#071C46] dark:text-white focus:outline-none focus:border-[#071C46] dark:focus:border-[#F5297F]"
                />
              </div>
            </label>
          )}

          {method !== 'phone' && (
            <label className="block">
              <span className="sr-only">Password</span>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#5D6581] dark:text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={hidePass ? 'password' : 'text'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={signup ? 'Password (6+ characters)' : 'Password'}
                  aria-label="Password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm text-[#071C46] dark:text-white focus:outline-none focus:border-[#071C46] dark:focus:border-[#F5297F]"
                />
                <button
                  type="button"
                  onClick={() => setHidePass((h) => !h)}
                  aria-label={hidePass ? 'Show password' : 'Hide password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5D6581] dark:text-[#A1A1AA] cursor-pointer"
                >
                  {hidePass ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            </label>
          )}

          {method === 'phone' && !smsCodeSent && (
            <label className="block">
              <span className="sr-only">Mobile number</span>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#5D6581] dark:text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Mobile number (e.g. 012 345 6789)"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm text-[#071C46] dark:text-white focus:outline-none focus:border-[#071C46] dark:focus:border-[#F5297F]"
                />
              </div>
            </label>
          )}

          {method === 'phone' && smsCodeSent && (
            <div className="space-y-2">
              <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA]">
                Demo SMS code sent to {phone}. Use <span className="font-mono font-bold text-[#F5297F]">123456</span>.
              </p>
              <input
                type="text"
                value={smsCode}
                onChange={(e) => setSmsCode(e.target.value)}
                placeholder="6-digit SMS code"
                maxLength={6}
                className="w-full px-4 py-2.5 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm text-[#071C46] dark:text-white font-mono"
              />
            </div>
          )}

          {signup && roleId === 1 && accountType === 'Student' && !(method === 'phone' && smsCodeSent) && (
            <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Campus Student Verification</span>
              </div>
              <input
                type="text"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder="University (e.g. Universiti Malaya)"
                aria-label="University name"
                className="w-full px-3.5 py-2 rounded-xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="email"
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  placeholder="Student email (.edu.my)"
                  aria-label="Student email"
                  className="px-3 py-2 rounded-xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs"
                />
                <input
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="Student ID (UM240189)"
                  aria-label="Student ID"
                  className="px-3 py-2 rounded-xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-xs font-mono"
                />
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-[#F5297F]/10 text-[#F5297F] text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 rounded-full bg-[#F5297F] hover:bg-[#d91e6d] text-white font-bold text-sm transition-colors cursor-pointer"
          >
            {method === 'phone'
              ? smsCodeSent
                ? 'Verify & continue'
                : 'Send SMS code'
              : signup
                ? method === 'username'
                  ? 'Send demo OTP & register'
                  : 'Create account'
                : 'Log in'}
          </button>
        </form>

        <div className="mt-4 pt-3 border-t border-[#FABFD7]/50 dark:border-[#2D2D3A] flex items-center justify-between">
          <button
            type="button"
            onClick={() => setShowDemoModal(true)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F5297F] hover:underline cursor-pointer"
          >
            <Users className="w-4 h-4" />
            Demo accounts (All 6 roles)
          </button>
          <button
            type="button"
            onClick={() => loginAsDemo('omar')}
            className="text-xs font-semibold text-[#071C46] dark:text-[#FB9CBE] hover:underline cursor-pointer"
          >
            Quick Customer Login →
          </button>
        </div>
      </main>

      {/* Demo Accounts Modal */}
      {showDemoModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Demo accounts"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-extrabold text-[#071C46] dark:text-white">
                Demo accounts — tap to sign in
              </h2>
              <button
                type="button"
                onClick={() => setShowDemoModal(false)}
                className="text-xs font-bold text-[#5D6581] dark:text-[#A1A1AA] hover:text-[#F5297F] cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="divide-y divide-[#FABFD7]/40 dark:divide-[#2D2D3A]">
              {DEMO_ACCOUNTS.map((acc) => (
                <div key={acc.username} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-[#071C46] dark:text-white">{acc.name}</div>
                    <div className="text-xs text-[#5D6581] dark:text-[#A1A1AA] font-mono">
                      {acc.username} / {acc.pass} · {acc.role}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSignup(false);
                        setMethod('username');
                        setUsername(acc.username);
                        setPassword(acc.pass);
                        setError('');
                        setShowDemoModal(false);
                      }}
                      className="px-2.5 py-1 rounded-full text-xs font-semibold border border-[#FABFD7] dark:border-[#2D2D3A] text-[#071C46] dark:text-[#E2E8F0] cursor-pointer"
                    >
                      Fill
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowDemoModal(false);
                        loginAsDemo(acc.username);
                      }}
                      className="px-3 py-1 rounded-full text-xs font-bold bg-[#F5297F] text-white cursor-pointer"
                    >
                      Enter
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Demo OTP Verification Modal */}
      {otpModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Demo OTP Verification"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#1C1C24] border border-[#FABFD7] dark:border-[#2D2D3A] p-6 shadow-2xl">
            <div className="flex items-center gap-2 mb-2">
              <ShieldCheck className="w-5 h-5 text-[#F5297F]" />
              <h2 className="text-base font-extrabold text-[#071C46] dark:text-white">
                Demo OTP Verification
              </h2>
            </div>
            <p className="text-xs text-[#5D6581] dark:text-[#A1A1AA] mb-3">
              Registering as {ROLE_NAMES[roleId]} for {phone}.
            </p>
            <div className="p-4 rounded-2xl bg-[#071C46] text-white flex items-center justify-between mb-4">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-[#FAE3EB]/80">
                  Demo SMS OTP Code
                </div>
                <div className="text-2xl font-extrabold font-mono tracking-[0.25em] text-[#FB9CBE]">
                  {otpModal.code}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOtpInput(otpModal.code);
                  setOtpError('');
                }}
                title="Auto-fill OTP"
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              maxLength={6}
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value)}
              placeholder="Enter 6-digit OTP"
              className="w-full px-4 py-2.5 rounded-2xl border border-[#FABFD7] dark:border-[#2D2D3A] bg-white dark:bg-[#121216] text-sm font-mono mb-2"
            />
            {otpError && <p className="text-xs font-semibold text-[#F5297F] mb-2">{otpError}</p>}
            <div className="flex items-center justify-end gap-2 mt-3">
              <button
                type="button"
                onClick={() => setOtpModal(null)}
                className="px-3 py-2 text-xs font-semibold text-[#5D6581] dark:text-[#A1A1AA] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDemoOtp}
                className="px-4 py-2 rounded-full bg-[#F5297F] text-white text-xs font-bold cursor-pointer"
              >
                Verify & Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
