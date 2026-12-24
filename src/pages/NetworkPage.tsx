import React, { useMemo, useState } from 'react';
import { store } from '../lib/store';
import { UserProfile } from '../types/database';

interface LevelBucket {
  level: 1 | 2 | 3;
  title: string;
  badgeText: string;
  badgeStyle: string;
  icon: string;
  accentGradient: string;
  members: UserProfile[];
  verifiedCount: number;
  unverifiedCount: number;
  verifyRate: number;
}

export const NetworkPage: React.FC = () => {
  const user = store.getCurrentUser();
  const allUsers = store.getAllUsers();
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<'all' | 1 | 2 | 3 | null>(null);
  const [memberFilter, setMemberFilter] = useState<'all' | 'verified' | 'unverified'>('all');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 2200);
  };

  const copyText = (text: string, message: string) => {
    if (!text) return;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => showToast(message)).catch(() => {
        showToast('কপি করা যায়নি, ম্যানুয়ালি কপি করুন।');
      });
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.left = '-999999px';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        showToast(message);
      } catch {
        showToast('কপি করা যায়নি, ম্যানুয়ালি কপি করুন।');
      }
      document.body.removeChild(textarea);
    }
  };

  // Real 3-level referral traversal from store users
  const levelsData = useMemo<LevelBucket[]>(() => {
    if (!user?.referral_code) {
      return [1, 2, 3].map((lvl) => ({
        level: lvl as 1 | 2 | 3,
        title: lvl === 1 ? '১ম লেভেল (সরাসরি)' : lvl === 2 ? '২য় লেভেল' : '৩য় লেভেল (সর্বোচ্চ)',
        badgeText: '0 জন',
        badgeStyle:
          lvl === 1
            ? 'bg-amber-50 text-amber-600 border-amber-200'
            : lvl === 2
            ? 'bg-blue-50 text-blue-700 border-blue-200'
            : 'bg-emerald-50 text-emerald-700 border-emerald-200',
        icon: lvl === 1 ? 'fa-solid fa-crown' : lvl === 2 ? 'fa-solid fa-users-rays' : 'fa-solid fa-user-group',
        accentGradient:
          lvl === 1
            ? 'from-amber-500 to-orange-500'
            : lvl === 2
            ? 'from-[#1d4ed8] to-[#0284c7]'
            : 'from-emerald-500 to-teal-600',
        members: [],
        verifiedCount: 0,
        unverifiedCount: 0,
        verifyRate: 0,
      }));
    }

    const norm = (s?: string) => (s || '').trim().toLowerCase();
    const myCode = norm(user.referral_code);

    const level1 = allUsers.filter((u) => u.id !== user.id && norm(u.referred_by) === myCode);
    const level1Codes = new Set(level1.map((u) => norm(u.referral_code)).filter(Boolean));
    const level1Ids = new Set(level1.map((u) => u.id));

    const level2 = allUsers.filter(
      (u) => u.id !== user.id && !level1Ids.has(u.id) && level1Codes.has(norm(u.referred_by))
    );
    const level2Codes = new Set(level2.map((u) => norm(u.referral_code)).filter(Boolean));
    const level2Ids = new Set(level2.map((u) => u.id));

    const level3 = allUsers.filter(
      (u) =>
        u.id !== user.id &&
        !level1Ids.has(u.id) &&
        !level2Ids.has(u.id) &&
        level2Codes.has(norm(u.referred_by))
    );

    const makeBucket = (lvl: 1 | 2 | 3, members: UserProfile[]): LevelBucket => {
      const verifiedCount = members.filter((m) => m.is_verified === 'verified').length;
      const unverifiedCount = members.length - verifiedCount;
      const verifyRate = members.length > 0 ? Math.round((verifiedCount / members.length) * 100) : 0;

      return {
        level: lvl,
        title: lvl === 1 ? '১ম লেভেল (সরাসরি)' : lvl === 2 ? '২য় লেভেল' : '৩য় লেভেল (সর্বোচ্চ)',
        badgeText: `${members.length} জন`,
        badgeStyle:
          lvl === 1
            ? 'bg-amber-50 text-amber-600 border-amber-200'
            : lvl === 2
            ? 'bg-blue-50 text-blue-700 border-blue-200'
            : 'bg-emerald-50 text-emerald-700 border-emerald-200',
        icon: lvl === 1 ? 'fa-solid fa-crown' : lvl === 2 ? 'fa-solid fa-users-rays' : 'fa-solid fa-user-group',
        accentGradient:
          lvl === 1
            ? 'from-amber-500 to-orange-500'
            : lvl === 2
            ? 'from-[#1d4ed8] to-[#0284c7]'
            : 'from-emerald-500 to-teal-600',
        members,
        verifiedCount,
        unverifiedCount,
        verifyRate,
      };
    };

    return [makeBucket(1, level1), makeBucket(2, level2), makeBucket(3, level3)];
  }, [user, allUsers]);

  const totalMembers = levelsData.reduce((s, l) => s + l.members.length, 0);
  const totalVerified = levelsData.reduce((s, l) => s + l.verifiedCount, 0);
  const totalUnverified = levelsData.reduce((s, l) => s + l.unverifiedCount, 0);

  const referralCode = user?.referral_code || '';
  const referralLink = `${window.location.origin}/register.html?ref=${encodeURIComponent(referralCode)}`;
  const whatsappShareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    `আমার রেফারেল লিংকে Mahim Earning-এ জয়েন করুন: ${referralLink}`
  )}`;

  const modalMembers = useMemo(() => {
    if (selectedLevel === null) return [];
    const base =
      selectedLevel === 'all'
        ? levelsData.flatMap((l) => l.members.map((m) => ({ ...m, level: l.level })))
        : (levelsData.find((l) => l.level === selectedLevel)?.members || []).map((m) => ({
            ...m,
            level: selectedLevel,
          }));
    if (memberFilter === 'verified') return base.filter((m) => m.is_verified === 'verified');
    if (memberFilter === 'unverified') return base.filter((m) => m.is_verified !== 'verified');
    return base;
  }, [selectedLevel, memberFilter, levelsData]);

  return (
    <div className="max-w-4xl mx-auto space-y-4 pb-8">
      {/* Hero Banner */}
      <header className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#0b1f4f] via-[#1e3a8a] to-[#1d4ed8] text-white p-5 sm:p-6 shadow-lg border border-white/10">
        <div className="absolute -top-14 -right-14 w-52 h-52 rounded-full bg-sky-400/20 blur-2xl pointer-events-none" />
        <div className="absolute -bottom-14 -left-14 w-44 h-44 rounded-full bg-blue-300/15 blur-2xl pointer-events-none" />

        <div className="relative z-10 text-center space-y-3">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>টিম নেটওয়ার্ক সামারি</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-blue-100">
              <i className="fa-solid fa-layer-group text-amber-300"></i>
              <span>৩য় লেভেল নেটওয়ার্ক</span>
            </span>
          </div>

          <h1 className="text-xl sm:text-3xl font-black tracking-tight leading-snug">
            মাই টিম রিপোর্ট ও পারফরম্যান্স
          </h1>

          {/* Referral Box */}
          {referralCode && (
            <div className="mt-3 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm p-3.5 sm:p-4">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-300 border border-amber-300/30 flex items-center justify-center text-base shrink-0">
                    <i className="fa-solid fa-id-badge"></i>
                  </div>
                  <div className="text-center sm:text-left">
                    <span className="block text-[11px] font-bold text-blue-200">আপনার রেফারেল কোড</span>
                    <span className="block text-lg font-black font-mono tracking-wider text-white">
                      {referralCode}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyText(referralCode, 'রেফারেল কোড কপি হয়েছে!')}
                    className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95"
                  >
                    <i className="fa-regular fa-copy"></i>
                    <span>কোড কপি</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(referralLink, 'রেফারেল লিংক কপি হয়েছে!')}
                    className="px-3.5 py-2 rounded-xl bg-white text-[#1e3a8a] hover:bg-blue-50 text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-all active:scale-95"
                  >
                    <i className="fa-solid fa-link"></i>
                    <span>লিংক কপি</span>
                  </button>
                  <a
                    href={whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all active:scale-95"
                  >
                    <i className="fa-brands fa-whatsapp text-sm"></i>
                    <span>শেয়ার</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* 3 KPI Summary Cards */}
      <section className="grid grid-cols-3 gap-2.5 sm:gap-3" aria-label="টিম সারাংশ সংখ্যা">
        <article className="relative overflow-hidden bg-white rounded-2xl p-3.5 sm:p-4 border border-slate-200 shadow-2xs text-center">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 to-[#1d4ed8]" />
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-blue-50 text-[#1d4ed8] border border-blue-100 flex items-center justify-center text-base sm:text-lg mx-auto">
            <i className="fa-solid fa-users"></i>
          </div>
          <span className="block text-[11px] font-bold text-slate-500 mt-2">মোট মেম্বার</span>
          <b className="block text-xl sm:text-3xl font-black text-slate-900 font-mono mt-0.5">
            {totalMembers}
          </b>
        </article>

        <article className="relative overflow-hidden bg-white rounded-2xl p-3.5 sm:p-4 border border-slate-200 shadow-2xs text-center">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-emerald-600" />
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center text-base sm:text-lg mx-auto">
            <i className="fa-solid fa-user-check"></i>
          </div>
          <span className="block text-[11px] font-bold text-slate-500 mt-2">ভেরিফাইড</span>
          <b className="block text-xl sm:text-3xl font-black text-emerald-600 font-mono mt-0.5">
            {totalVerified}
          </b>
        </article>

        <article className="relative overflow-hidden bg-white rounded-2xl p-3.5 sm:p-4 border border-slate-200 shadow-2xs text-center">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 to-rose-600" />
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center text-base sm:text-lg mx-auto">
            <i className="fa-solid fa-user-xmark"></i>
          </div>
          <span className="block text-[11px] font-bold text-slate-500 mt-2">আনভেরিফাইড</span>
          <b className="block text-xl sm:text-3xl font-black text-rose-600 font-mono mt-0.5">
            {totalUnverified}
          </b>
        </article>
      </section>

      {/* View All Members CTA */}
      <button
        type="button"
        onClick={() => {
          setSelectedLevel('all');
          setMemberFilter('all');
        }}
        className="w-full flex items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-[#0284c7] to-[#1d4ed8] hover:from-[#0369a1] hover:to-[#1e40af] text-white shadow-md transition-all active:scale-[0.99] text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-base shrink-0">
            <i className="fa-solid fa-address-book"></i>
          </div>
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-black">সকল রেফারেল মেম্বার তালিকা দেখুন</div>
            <div className="text-[11px] text-blue-100 font-medium truncate">
              ১ম থেকে ৩য় লেভেলের সকল ইউজারের ফুল রিপোর্ট ফিল্টার করুন
            </div>
          </div>
        </div>
        <span className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
          <i className="fa-solid fa-arrow-right text-xs"></i>
        </span>
      </button>

      {/* Quick Jump Bar */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar py-0.5">
        {levelsData.map((lvl) => (
          <a
            key={lvl.level}
            href={`#level-card-${lvl.level}`}
            className="shrink-0 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 hover:bg-[#1e3a8a] hover:text-white hover:border-[#1e3a8a] text-slate-700 text-xs font-bold shadow-2xs transition-all flex items-center gap-1.5"
          >
            <span>লেভেল {lvl.level}</span>
            {lvl.members.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-blue-50 text-[#1d4ed8] text-[10px] font-black">
                {lvl.members.length}
              </span>
            )}
          </a>
        ))}
      </div>

      {/* 3 Level Cards */}
      <section className="space-y-3" aria-label="লেভেল অনুযায়ী মেম্বার রিপোর্ট">
        {levelsData.map((lvl) => (
          <article
            key={lvl.level}
            id={`level-card-${lvl.level}`}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 sm:p-5 space-y-3 hover:border-blue-300 transition-all"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl bg-gradient-to-br ${lvl.accentGradient} text-white font-black text-base flex items-center justify-center shadow-sm shrink-0`}
                >
                  {lvl.level}
                </div>
                <h2 className="text-sm sm:text-base font-black text-slate-900 truncate">
                  {lvl.title}
                </h2>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black border shrink-0 ${lvl.badgeStyle}`}
              >
                <i className={lvl.icon}></i>
                <span>{lvl.badgeText}</span>
              </span>
            </div>

            {lvl.members.length > 0 && (
              <div className="pt-2 border-t border-slate-100">
                <div className="flex justify-between items-center text-[11px] font-bold text-slate-600 mb-1">
                  <span>ভেরিফিকেশন রেট</span>
                  <span className="text-emerald-700 font-mono font-black">
                    {lvl.verifyRate}% ভেরিফাইড ({lvl.verifiedCount}/{lvl.members.length})
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 transition-all duration-500"
                    style={{ width: `${lvl.verifyRate}%` }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-slate-50 border border-slate-200/70 py-2 px-2 text-center">
                <span className="block text-[10px] font-bold text-slate-500">ভেরিফাইড</span>
                <strong className="block text-base sm:text-lg font-black font-mono text-emerald-600 mt-0.5">
                  {lvl.verifiedCount}
                </strong>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/70 py-2 px-2 text-center">
                <span className="block text-[10px] font-bold text-slate-500">আনভেরিফাইড</span>
                <strong className="block text-base sm:text-lg font-black font-mono text-rose-600 mt-0.5">
                  {lvl.unverifiedCount}
                </strong>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/70 py-2 px-2 text-center">
                <span className="block text-[10px] font-bold text-slate-500">মোট সদস্য</span>
                <strong className="block text-base sm:text-lg font-black font-mono text-slate-900 mt-0.5">
                  {lvl.members.length}
                </strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedLevel(lvl.level);
                setMemberFilter('all');
              }}
              className={`w-full py-2.5 px-4 rounded-xl bg-gradient-to-r ${lvl.accentGradient} text-white font-bold text-xs sm:text-sm shadow-sm hover:opacity-95 transition-all active:scale-[0.99] flex items-center justify-center gap-2`}
            >
              <span>লেভেল {lvl.level} মেম্বার তালিকা দেখুন</span>
              <i className="fa-solid fa-arrow-up-right-from-square text-xs"></i>
            </button>
          </article>
        ))}
      </section>

      {/* Footer Note */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs text-center">
        <div className="flex items-center justify-center gap-2 text-xs font-bold text-slate-600">
          <i className="fa-solid fa-shield-halved text-emerald-600 text-base"></i>
          <span>সকল লেভেলের মেম্বার ও কমিশন ডাটা রিয়েল-টাইমে সুরক্ষিতভাবে আপডেট হয়।</span>
        </div>
      </div>

      {/* Member List Modal */}
      {selectedLevel !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[82vh]">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  {selectedLevel === 'all' ? 'সকল রেফারেল মেম্বার তালিকা' : `লেভেল ${selectedLevel} মেম্বার তালিকা`}
                </h3>
                <p className="text-[11px] text-slate-500">মোট {modalMembers.length} জন মেম্বার দেখানো হচ্ছে</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLevel(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"
                aria-label="Close"
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            <div className="px-5 pt-3 flex gap-1.5">
              {[
                { id: 'all', label: 'সবাই' },
                { id: 'verified', label: 'ভেরিফাইড' },
                { id: 'unverified', label: 'আনভেরিফাইড' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMemberFilter(tab.id as any)}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
                    memberFilter === tab.id
                      ? 'bg-[#1d4ed8] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-5 overflow-y-auto space-y-2.5 flex-1">
              {modalMembers.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <i className="fa-solid fa-users-slash text-3xl text-slate-300"></i>
                  <p className="text-xs font-bold text-slate-500">এই তালিকায় কোনো মেম্বার নেই।</p>
                </div>
              ) : (
                modalMembers.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-blue-100 text-[#1e3a8a] font-black text-xs flex items-center justify-center shrink-0">
                        {m.full_name?.slice(0, 1).toUpperCase() || 'U'}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-slate-900 truncate flex items-center gap-1.5">
                          <span>{m.full_name}</span>
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-blue-100 text-[#1d4ed8]">
                            L{m.level}
                          </span>
                        </div>
                        <span className="block text-[11px] text-slate-500 truncate">{m.mobile || m.email}</span>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                        m.is_verified === 'verified'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {m.is_verified === 'verified' ? 'ভেরিফাইড' : 'আনভেরিফাইড'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Copy Toast */}
      {toastMsg && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-slate-900 text-white text-xs font-bold shadow-2xl flex items-center gap-2">
          <i className="fa-solid fa-circle-check text-emerald-400"></i>
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
};
