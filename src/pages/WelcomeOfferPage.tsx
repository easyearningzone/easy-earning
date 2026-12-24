import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { store } from '../lib/store';

interface TutorialVideo {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  durationLabel: string;
  gradient: string;
  icon: string;
  steps: string[];
}

const TUTORIAL_VIDEOS: TutorialVideo[] = [
  {
    id: 'vid-1',
    title: 'মাহিম আর্নিং-এ কিভাবে কাজ করবেন',
    subtitle: 'A to Z সম্পূর্ণ গাইড',
    badge: 'শুরু গাইড',
    durationLabel: '৩:৪৫',
    gradient: 'from-[#0f172a] via-[#1e3a8a] to-[#1d4ed8]',
    icon: 'fa-solid fa-rocket',
    steps: [
      'লগইন করার পর ড্যাশবোর্ড থেকে আপনার পছন্দের আর্নিং প্রজেক্ট নির্বাচন করুন।',
      'কাজ শুরু করার আগে একাউন্ট ভেরিফিকেশন সম্পন্ন করুন (৳১০০ ওয়ান-টাইম ফি)।',
      'প্রতিটি কাজের নির্দেশনা মেনে স্ক্রিনশট বা প্রমাণ জমা দিন, অ্যাপ্রুভ হলে সাথে সাথে ওয়ালেটে টাকা যোগ হবে।',
    ],
  },
  {
    id: 'vid-2',
    title: 'কিভাবে মোবাইল রিচার্জ করবেন',
    subtitle: 'মাত্র ১ মিনিটে ইনস্ট্যান্ট রিচার্জ',
    badge: 'রিচার্জ',
    durationLabel: '২:১০',
    gradient: 'from-[#1e3a8a] via-[#2563eb] to-[#0284c7]',
    icon: 'fa-solid fa-mobile-screen-button',
    steps: [
      'মেনু থেকে "মোবাইল রিচার্জ" পেজে প্রবেশ করুন।',
      'অপারেটর (GP/Robi/BL/Airtel/Teletalk), নাম্বার এবং টাকার পরিমাণ নির্বাচন করুন।',
      'সাবমিট করার সাথে সাথে আপনার মেইন ওয়ালেট থেকে রিচার্জ সম্পন্ন হবে।',
    ],
  },
  {
    id: 'vid-3',
    title: 'রেফার করে প্রতিদিন ইনকাম করার উপায়',
    subtitle: 'টিম তৈরি ও কমিশন গাইড',
    badge: 'রেফারেল',
    durationLabel: '৪:২০',
    gradient: 'from-[#0b1f4f] via-[#1e40af] to-[#3b82f6]',
    icon: 'fa-solid fa-users',
    steps: [
      'রেফারেল পেজ থেকে আপনার ইউনিক রেফারেল লিংক বা কোড কপি করুন।',
      'ফেসবুক, টেলিগ্রাম বা হোয়াটসঅ্যাপে বন্ধুদের সাথে শেয়ার করুন।',
      'আপনার রেফারে ভেরিফাইড মেম্বার জয়েন হলেই বোনাস ও ওয়েলকাম অফার প্রগ্রেস বাড়বে।',
    ],
  },
  {
    id: 'vid-4',
    title: 'একাউন্ট ভেরিফাই করার সম্পূর্ণ নিয়ম',
    subtitle: 'Paymently ও TrxID যাচাই',
    badge: 'ভেরিফাই',
    durationLabel: '২:৫০',
    gradient: 'from-[#172554] via-[#1d4ed8] to-[#0ea5e9]',
    icon: 'fa-solid fa-shield-halved',
    steps: [
      'ড্যাশবোর্ড বা ভেরিফিকেশন পেজ থেকে "এখনই পেমেন্ট করুন" বাটনে ক্লিক করুন।',
      'পেমেন্ট সম্পন্ন করে TrxID ও প্রেরক নাম্বার ফর্মে সাবমিট করুন।',
      'এডমিন যাচাই করে আপনার আইডি ভেরিফাইড করে দেবেন এবং সব টাস্ক আনলক হবে।',
    ],
  },
  {
    id: 'vid-5',
    title: 'কিভাবে বিকাশ, নগদ ও রকেটে উইথড্র করবেন',
    subtitle: 'নিরাপদ ও দ্রুত ক্যাশআউট',
    badge: 'উইথড্র',
    durationLabel: '৩:১৫',
    gradient: 'from-[#0f172a] via-[#1e3a8a] to-[#0d9488]',
    icon: 'fa-solid fa-money-bill-transfer',
    steps: [
      'ওয়ালেটে ন্যূনতম উত্তোলনযোগ্য ব্যালেন্স হলে "টাকা উত্তোলন" পেজে যান।',
      'বিকাশ, নগদ বা রকেট নির্বাচন করে আপনার পার্সোনাল নাম্বার ও পরিমাণ লিখুন।',
      'রিকোয়েস্ট সাবমিট করলে অ্যাডমিন যাচাই করে দ্রুত পেমেন্ট পাঠিয়ে দেবেন।',
    ],
  },
  {
    id: 'vid-6',
    title: 'মাইক্রো জব ও জিমেইল/ফেসবুক সেল গাইড',
    subtitle: 'প্রতিদিন অতিরিক্ত আয় করুন',
    badge: 'মার্কেটিং',
    durationLabel: '৫:০৫',
    gradient: 'from-[#1e3a8a] via-[#3730a3] to-[#2563eb]',
    icon: 'fa-solid fa-briefcase',
    steps: [
      'মাইক্রো জবস পেজে থাকা উপলব্ধ কাজগুলো দেখে "কাজটি দেখুন" বাটনে ক্লিক করুন।',
      'জিমেইল ও ফেসবুক মার্কেটিং পেজে আজকের নির্ধারিত পাসওয়ার্ড ব্যবহার করে সাবমিট করুন।',
      'সঠিক তথ্য দিলে নির্ধারিত সময়ের মধ্যে ওয়ালেটে টাকা যুক্ত হয়ে যাবে।',
    ],
  },
];

const TARGET_REFERRALS = 30;
const BONUS_AMOUNT = 1000;

export const WelcomeOfferPage: React.FC = () => {
  const user = store.getCurrentUser();
  const [activeVideo, setActiveVideo] = useState<TutorialVideo | null>(null);
  const [watchTimer, setWatchTimer] = useState(0);
  const [showHistory, setShowHistory] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  const verifiedRefs = user ? store.getWelcomeVerifiedReferralCount(user.id) : 0;
  const watchedIds = user ? store.getWatchedWelcomeVideos(user.id) : [];
  const watchedCount = watchedIds.length;
  const claims = user ? store.getWelcomeOfferClaims(user.id) : [];
  const alreadyClaimed = claims.length > 0;

  const remainingRefs = Math.max(0, TARGET_REFERRALS - verifiedRefs);
  const remainingVideos = Math.max(0, TUTORIAL_VIDEOS.length - watchedCount);
  const canClaim = !alreadyClaimed && verifiedRefs >= TARGET_REFERRALS && watchedCount >= TUTORIAL_VIDEOS.length;

  // Countdown while tutorial modal is open
  useEffect(() => {
    if (!activeVideo) {
      setWatchTimer(0);
      return;
    }
    if (watchedIds.includes(activeVideo.id)) {
      setWatchTimer(0);
      return;
    }
    setWatchTimer(5);
    const interval = window.setInterval(() => {
      setWatchTimer((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeVideo, watchedIds.length]);

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const progressRatio = Math.min(1, verifiedRefs / TARGET_REFERRALS);
  const dashOffset = circumference * (1 - progressRatio);

  const handleMarkWatched = () => {
    if (!user || !activeVideo) return;
    store.markWelcomeVideoWatched(user.id, activeVideo.id);
    setFeedback({ text: `"${activeVideo.title}" টিউটোরিয়াল সম্পন্ন হয়েছে!`, ok: true });
    setActiveVideo(null);
  };

  const handleClaimBonus = () => {
    if (!user) return;
    const res = store.claimWelcomeOffer(user.id);
    setFeedback({ text: res.message, ok: res.success });
    if (res.success) {
      confetti({ particleCount: 100, spread: 75, origin: { y: 0.6 } });
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-5 pb-8">
      {/* Top Bar: Back pill & History pill */}
      <div className="flex items-center justify-between gap-3">
        <a
          href="/dashboard.html"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-blue-200 text-[#1d4ed8] hover:bg-blue-50 font-bold text-xs sm:text-sm shadow-2xs transition-all active:scale-95"
        >
          <i className="fa-solid fa-arrow-left text-xs"></i>
          <span>ড্যাশবোর্ড</span>
        </a>

        <button
          type="button"
          onClick={() => setShowHistory(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0f172a] hover:bg-[#1e293b] text-white font-bold text-xs sm:text-sm shadow-sm transition-all active:scale-95"
        >
          <i className="fa-solid fa-clock-rotate-left text-xs"></i>
          <span>হিস্ট্রি</span>
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2 ${
            feedback.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <span className="flex items-center gap-2">
            <i className={`fa-solid ${feedback.ok ? 'fa-circle-check' : 'fa-circle-exclamation'}`}></i>
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-current opacity-70 hover:opacity-100"
            aria-label="Close"
          >
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>
      )}

      {/* Main Progress Card (টার্গেট অগ্রগতি) */}
      <section className="bg-white rounded-[28px] p-5 sm:p-6 border border-slate-200/80 shadow-sm text-center space-y-5">
        <h1 className="text-lg sm:text-xl font-black text-slate-900">টার্গেট অগ্রগতি</h1>

        {/* Circular Progress Ring */}
        <div className="relative w-36 h-36 mx-auto flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 140 140" aria-hidden="true">
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="12"
            />
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="#1d4ed8"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-700 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-black text-slate-900 leading-none">{verifiedRefs}</span>
            <span className="text-[11px] font-bold text-slate-500 mt-1">টার্গেট: {TARGET_REFERRALS}</span>
          </div>
        </div>

        {/* 3 Mini Stat Boxes */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 py-3 px-2">
            <span className="block text-[11px] font-bold text-slate-500">ভেরিফাইড</span>
            <span className="block text-base sm:text-lg font-black text-slate-900 mt-0.5">{verifiedRefs}</span>
          </div>
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 py-3 px-2">
            <span className="block text-[11px] font-bold text-slate-500">ভিডিও</span>
            <span className="block text-base sm:text-lg font-black text-slate-900 mt-0.5">
              {watchedCount}/{TUTORIAL_VIDEOS.length}
            </span>
          </div>
          <div className="rounded-2xl bg-blue-50/70 border border-blue-100 py-3 px-2">
            <span className="block text-[11px] font-bold text-slate-500">বোনাস</span>
            <span className="block text-base sm:text-lg font-black text-[#1d4ed8] mt-0.5">
              ৳{BONUS_AMOUNT.toLocaleString('en-US')}
            </span>
          </div>
        </div>

        {/* Status / Claim Button */}
        {alreadyClaimed ? (
          <div className="w-full py-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-extrabold text-sm flex items-center justify-center gap-2">
            <i className="fa-solid fa-circle-check"></i>
            <span>৳{BONUS_AMOUNT.toLocaleString('en-US')} বোনাস ক্লেইম সম্পন্ন হয়েছে</span>
          </div>
        ) : canClaim ? (
          <button
            type="button"
            onClick={handleClaimBonus}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#1e3a8a] to-[#1d4ed8] hover:from-[#172554] hover:to-[#1e40af] text-white font-extrabold text-sm shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <i className="fa-solid fa-gift"></i>
            <span>৳{BONUS_AMOUNT.toLocaleString('en-US')} বোনাস ক্লেইম করুন</span>
          </button>
        ) : (
          <button
            type="button"
            disabled
            className="w-full py-3.5 rounded-2xl bg-slate-100 border border-slate-200 text-slate-500 font-extrabold text-xs sm:text-sm cursor-not-allowed"
          >
            {remainingRefs > 0
              ? `আরও ${remainingRefs} টি ভেরিফাইড রেফারেল প্রয়োজন`
              : `আরও ${remainingVideos} টি ভিডিও সম্পূর্ণ করুন`}
          </button>
        )}
      </section>

      {/* Tutorial Videos Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <i className="fa-brands fa-youtube text-red-600 text-lg"></i>
            <span>টিউটোরিয়াল ভিডিও</span>
          </h2>
          <span className="text-xs font-bold text-slate-500">
            {watchedCount}/{TUTORIAL_VIDEOS.length} সম্পন্ন
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-3.5">
          {TUTORIAL_VIDEOS.map((video) => {
            const isWatched = watchedIds.includes(video.id);
            return (
              <button
                key={video.id}
                type="button"
                onClick={() => setActiveVideo(video)}
                className="text-left bg-white rounded-2xl overflow-hidden border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-blue-300 transition-all active:scale-[0.98] flex flex-col"
              >
                {/* Thumbnail Artwork */}
                <div className={`relative aspect-[16/10] w-full bg-gradient-to-br ${video.gradient} p-3 flex flex-col justify-between text-white overflow-hidden`}>
                  <div className="flex items-center justify-between gap-1 relative z-10">
                    <span className="px-2 py-0.5 rounded-md bg-white/15 backdrop-blur-xs text-[9px] font-bold">
                      {video.badge}
                    </span>
                    {isWatched ? (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500 text-white text-[9px] font-extrabold flex items-center gap-1">
                        <i className="fa-solid fa-check text-[8px]"></i> সম্পন্ন
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded-md bg-black/40 text-white text-[9px] font-bold">
                        {video.durationLabel}
                      </span>
                    )}
                  </div>

                  {/* Subtle background decorative icon */}
                  <i className={`${video.icon} absolute -right-2 -bottom-2 text-6xl text-white/10 pointer-events-none`}></i>

                  <div className="relative z-10">
                    <span className="block text-[10px] font-bold text-blue-200 uppercase tracking-wide">
                      Mahim Earning
                    </span>
                    <span className="block text-[11px] font-extrabold leading-tight line-clamp-2 mt-0.5">
                      {video.subtitle}
                    </span>
                  </div>

                  {/* Center Play Button */}
                  <span className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
                    <span className={`w-10 h-10 rounded-full flex items-center justify-center shadow-lg ${
                      isWatched ? 'bg-emerald-500 text-white' : 'bg-white/95 text-[#1d4ed8]'
                    }`}>
                      <i className={`fa-solid ${isWatched ? 'fa-check' : 'fa-play ml-0.5'} text-sm`}></i>
                    </span>
                  </span>
                </div>

                {/* Title Footer */}
                <div className="p-2.5 sm:p-3 flex-1 flex items-start">
                  <h3 className="text-xs font-extrabold text-slate-800 leading-snug line-clamp-2">
                    {video.title}
                  </h3>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Video Tutorial Modal */}
      {activeVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200">
            <div className={`bg-gradient-to-br ${activeVideo.gradient} p-5 text-white relative`}>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
                aria-label="Close"
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
              <div className="flex items-center gap-3 pr-8">
                <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center text-xl shrink-0">
                  <i className={activeVideo.icon}></i>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-blue-200 uppercase tracking-wider">
                    Mahim Earning টিউটোরিয়াল
                  </span>
                  <h3 className="text-sm font-black leading-snug mt-0.5">{activeVideo.title}</h3>
                </div>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <div className="space-y-2.5">
                {activeVideo.steps.map((step, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700">
                    <span className="w-6 h-6 rounded-lg bg-[#1d4ed8] text-white font-black text-[11px] flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <p className="leading-relaxed font-medium">{step}</p>
                  </div>
                ))}
              </div>

              {watchedIds.includes(activeVideo.id) ? (
                <button
                  type="button"
                  onClick={() => setActiveVideo(null)}
                  className="w-full py-3 rounded-2xl bg-emerald-600 text-white font-extrabold text-xs flex items-center justify-center gap-2"
                >
                  <i className="fa-solid fa-circle-check"></i>
                  <span>ইতিমধ্যেই সম্পন্ন হয়েছে</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={watchTimer > 0}
                  onClick={handleMarkWatched}
                  className="w-full py-3 rounded-2xl bg-[#1d4ed8] hover:bg-[#1e40af] disabled:bg-slate-200 disabled:text-slate-500 text-white font-extrabold text-xs transition-all flex items-center justify-center gap-2"
                >
                  <i className={`fa-solid ${watchTimer > 0 ? 'fa-hourglass-half' : 'fa-check-double'}`}></i>
                  <span>
                    {watchTimer > 0
                      ? `গাইডটি পড়ুন (${watchTimer} সেকেন্ড বাকি...)`
                      : 'ভিডিও দেখা সম্পন্ন করুন'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <i className="fa-solid fa-clock-rotate-left text-[#1d4ed8]"></i>
                <span>ওয়েলকাম অফার হিস্ট্রি</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowHistory(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"
                aria-label="Close"
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            <div className="p-5 space-y-3 max-h-[60vh] overflow-y-auto">
              {claims.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <i className="fa-solid fa-gift text-3xl text-slate-300"></i>
                  <p className="text-xs font-bold text-slate-500">
                    এখনো কোনো ওয়েলকাম অফার বোনাস ক্লেইম করা হয়নি।
                  </p>
                  <p className="text-[11px] text-slate-400">
                    টার্গেট পূরণ হলে আপনার ক্লেইম হিস্ট্রি এখানে দেখা যাবে।
                  </p>
                </div>
              ) : (
                claims.map((c) => (
                  <div
                    key={c.id}
                    className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3"
                  >
                    <div>
                      <span className="block text-xs font-extrabold text-emerald-900">
                        ওয়েলকাম অফার টার্গেট বোনাস
                      </span>
                      <span className="block text-[11px] text-emerald-700 mt-0.5">
                        {c.verified_referrals} ভেরিফাইড রেফার • {c.videos_watched} ভিডিও
                      </span>
                      <span className="block text-[10px] text-slate-500 mt-0.5">
                        {new Date(c.claimed_at).toLocaleString('bn-BD')}
                      </span>
                    </div>
                    <span className="text-sm font-black text-emerald-700 shrink-0">
                      +৳{c.amount.toLocaleString('en-US')}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
