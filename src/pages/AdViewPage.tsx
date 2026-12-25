import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { store } from '../lib/store';

interface AdViewHistoryEntry {
  id: string;
  user_id: string;
  ad_url: string;
  reward: number;
  created_at: string;
}

const KEY_AD_VIEW_HISTORY = 'easy_earning_bd_ad_view_history';
const DEFAULT_AD_URL = 'https://asiafilm.org/4/d6c8e6bb0c8c305674f78bf055642031';

function readAllHistory(): AdViewHistoryEntry[] {
  try {
    const raw = localStorage.getItem(KEY_AD_VIEW_HISTORY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveAllHistory(entries: AdViewHistoryEntry[]) {
  try {
    localStorage.setItem(KEY_AD_VIEW_HISTORY, JSON.stringify(entries));
  } catch {}
}

function isSameDay(isoA: string, isoB: string): boolean {
  const a = new Date(isoA);
  const b = new Date(isoB);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export const AdViewPage: React.FC = () => {
  const currentUser = store.getCurrentUser();
  const settings = store.getSettings();

  const adUrl = settings.ad_view_url?.trim() || DEFAULT_AD_URL;
  const rewardPerAd = typeof settings.ad_view_reward === 'number' && settings.ad_view_reward > 0 ? settings.ad_view_reward : 0.2;
  const dailyLimit = typeof settings.ad_view_daily_limit === 'number' && settings.ad_view_daily_limit > 0 ? settings.ad_view_daily_limit : 10;
  const waitSeconds = typeof settings.ad_view_wait_seconds === 'number' && settings.ad_view_wait_seconds >= 5 ? settings.ad_view_wait_seconds : 15;

  const [historyTick, setHistoryTick] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'counting' | 'ready' | 'cancelled'>('idle');
  const [secondsLeft, setSecondsLeft] = useState(waitSeconds);
  const [leftEarlySeconds, setLeftEarlySeconds] = useState<number>(0);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const timerRef = useRef<number | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const leftTabRef = useRef<boolean>(false);

  const userHistory = useMemo(() => {
    if (!currentUser) return [];
    return readAllHistory()
      .filter((item) => item.user_id === currentUser.id)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id, historyTick]);

  const todayIso = new Date().toISOString();
  const todayEntries = useMemo(
    () => userHistory.filter((item) => isSameDay(item.created_at, todayIso)),
    [userHistory, todayIso]
  );

  const todayCount = todayEntries.length;
  const todayEarned = todayEntries.reduce((sum, item) => sum + item.reward, 0);
  const remainingToday = Math.max(0, dailyLimit - todayCount);
  const progressPct = Math.min(100, Math.round((todayCount / dailyLimit) * 100));
  const timerPct = waitSeconds > 0 ? Math.min(100, Math.round(((waitSeconds - secondsLeft) / waitSeconds) * 100)) : 100;

  const stopTimer = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopTimer();
  }, []);

  useEffect(() => {
    if (phase !== 'counting') return;
    stopTimer();

    const checkElapsedOrCancel = () => {
      const startedAt = startedAtRef.current;
      if (!startedAt) return;
      const elapsedMs = Date.now() - startedAt;
      // Ignore instant click-focus flicker before the browser switches tabs
      if (elapsedMs < 350) return;

      const elapsedSec = elapsedMs / 1000;
      if (elapsedSec >= waitSeconds) {
        stopTimer();
        startedAtRef.current = null;
        leftTabRef.current = false;
        setSecondsLeft(0);
        setPhase('ready');
      } else if (leftTabRef.current) {
        // User came back from the ad page before timer finished -> STOP timer, NO reward
        stopTimer();
        startedAtRef.current = null;
        leftTabRef.current = false;
        const stayed = Math.max(0, Math.floor(elapsedSec));
        setLeftEarlySeconds(stayed);
        setSecondsLeft(waitSeconds);
        setPhase('cancelled');
        setFeedback({
          type: 'error',
          text: `আপনি মাত্র ${stayed} সেকেন্ড পরেই ফিরে এসেছেন! সময় শেষ না হওয়ায় টাইমার বন্ধ হয়ে গেছে এবং কোনো টাকা যোগ হয়নি।`,
        });
      }
    };

    const handleLeaveTab = () => {
      if (startedAtRef.current && Date.now() - startedAtRef.current >= 0) {
        leftTabRef.current = true;
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        handleLeaveTab();
      } else {
        checkElapsedOrCancel();
      }
    };

    const handleWindowBlur = () => handleLeaveTab();
    const handleWindowFocus = () => checkElapsedOrCancel();

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);

    timerRef.current = window.setInterval(() => {
      const startedAt = startedAtRef.current;
      if (!startedAt) return;
      const elapsedSec = Math.floor((Date.now() - startedAt) / 1000);
      const remaining = Math.max(0, waitSeconds - elapsedSec);
      setSecondsLeft(remaining);

      if (remaining <= 0) {
        stopTimer();
        startedAtRef.current = null;
        leftTabRef.current = false;
        setPhase('ready');
      }
    }, 500);

    return () => {
      stopTimer();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [phase, waitSeconds]);

  const handleStartAdView = () => {
    if (remainingToday <= 0) return;
    setFeedback(null);
    setLeftEarlySeconds(0);
    startedAtRef.current = Date.now();
    leftTabRef.current = false;
    setSecondsLeft(waitSeconds);
    setPhase('counting');
  };

  const handleClaimReward = () => {
    if (!currentUser) {
      setFeedback({ type: 'error', text: 'রিওয়ার্ড নিতে অনুগ্রহ করে লগইন করুন।' });
      return;
    }
    if (remainingToday <= 0) {
      setFeedback({ type: 'error', text: 'আজকের এড ভিউ লিমিট শেষ হয়ে গেছে।' });
      setPhase('idle');
      return;
    }
    if (phase !== 'ready') return;

    const ok = store.creditBalance(
      currentUser.id,
      rewardPerAd,
      'task_reward',
      `এড ভিউ ইনকাম রিওয়ার্ড (#${todayCount + 1})`,
      'ad-view-' + Date.now()
    );

    if (!ok) {
      setFeedback({ type: 'error', text: 'ওয়ালেটে ব্যালেন্স যোগ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।' });
      return;
    }

    const all = readAllHistory();
    all.unshift({
      id: 'av-' + Date.now(),
      user_id: currentUser.id,
      ad_url: adUrl,
      reward: rewardPerAd,
      created_at: new Date().toISOString(),
    });
    saveAllHistory(all);
    setHistoryTick((t) => t + 1);
    setPhase('idle');
    setSecondsLeft(waitSeconds);
    setFeedback({
      type: 'success',
      text: `অভিনন্দন! আপনার মেইন ওয়ালেটে ৳${rewardPerAd.toFixed(2)} যোগ হয়েছে।`,
    });

    try {
      confetti({
        particleCount: 45,
        spread: 60,
        origin: { y: 0.65 },
      });
    } catch {}
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <a
          href="/dashboard.html"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold shadow-2xs transition-all"
        >
          <i className="fa-solid fa-arrow-left text-blue-700"></i>
          <span>ড্যাশবোর্ড</span>
        </a>

        <button
          type="button"
          onClick={() => setShowHistoryModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-2xs transition-all"
        >
          <i className="fa-solid fa-clock-rotate-left"></i>
          <span>হিস্ট্রি ({userHistory.length})</span>
        </button>
      </div>

      {/* Hero Stats Card */}
      <div className="bg-gradient-to-br from-[#1e3a8a] via-[#1d4ed8] to-[#2563eb] rounded-3xl p-5 text-white shadow-lg relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-36 h-36 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative z-10 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-[10px] font-bold tracking-wide uppercase mb-2">
                <i className="fa-solid fa-rectangle-ad text-amber-300"></i>
                Ad View Income
              </span>
              <h1 className="text-xl font-extrabold tracking-tight">বিজ্ঞাপন দেখে আয় করুন</h1>
              <p className="text-xs text-blue-100 mt-1">
                প্রতিটি বিজ্ঞাপনে {waitSeconds} সেকেন্ড থাকলেই পাবেন ৳{rewardPerAd.toFixed(2)} সরাসরি ওয়ালেটে!
              </p>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center text-2xl shrink-0">
              <i className="fa-solid fa-play text-amber-300"></i>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-blue-100">আজকের অগ্রগতি</span>
              <span className="text-amber-300">
                {todayCount} / {dailyLimit} টি সম্পন্ন
              </span>
            </div>
            <div className="w-full h-2.5 bg-white/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-300 to-emerald-400 rounded-full transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* 3 Mini KPIs */}
          <div className="grid grid-cols-3 gap-2.5 pt-1">
            <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-3 text-center">
              <span className="text-[10px] text-blue-100 block font-semibold">প্রতি এডে</span>
              <span className="text-sm font-extrabold text-amber-300">৳{rewardPerAd.toFixed(2)}</span>
            </div>
            <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-3 text-center">
              <span className="text-[10px] text-blue-100 block font-semibold">আজকের আয়</span>
              <span className="text-sm font-extrabold text-emerald-300">৳{todayEarned.toFixed(2)}</span>
            </div>
            <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-3 text-center">
              <span className="text-[10px] text-blue-100 block font-semibold">বাকি আছে</span>
              <span className="text-sm font-extrabold text-white">{remainingToday} টি</span>
            </div>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <span className="flex items-center gap-2">
            <i
              className={`fa-solid ${
                feedback.type === 'success' ? 'fa-circle-check text-emerald-600' : 'fa-circle-exclamation text-rose-600'
              }`}
            ></i>
            {feedback.text}
          </span>
          <button type="button" onClick={() => setFeedback(null)} className="opacity-60 hover:opacity-100">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>
      )}

      {/* Main Ad View Card */}
      <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center text-lg shrink-0">
              <i className="fa-solid fa-eye"></i>
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                বিজ্ঞাপন #{Math.min(todayCount + 1, dailyLimit)}
              </h2>
              <p className="text-[11px] text-slate-500 font-medium">
                স্পন্সরড ডাইরেক্ট লিংক ভিজিট করুন ও আয় করুন
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-extrabold">
            +৳{rewardPerAd.toFixed(2)}
          </span>
        </div>

        {/* Daily Limit Reached */}
        {remainingToday <= 0 ? (
          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-2xl">
              <i className="fa-solid fa-circle-check"></i>
            </div>
            <h3 className="text-base font-extrabold text-slate-900">আজকের লিমিট সম্পন্ন হয়েছে!</h3>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              আপনি আজকের {dailyLimit}টি বিজ্ঞাপনই দেখে ফেলেছেন এবং মোট ৳{todayEarned.toFixed(2)} আয় করেছেন। আগামীকাল আবার নতুন বিজ্ঞাপন পাবেন।
            </p>
            <a
              href="/micro-jobs.html"
              className="inline-flex items-center gap-1.5 mt-2 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold transition-all"
            >
              <i className="fa-solid fa-briefcase"></i>
              <span>অন্যান্য মাইক্রো জবস করুন</span>
            </a>
          </div>
        ) : phase === 'idle' ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-100 space-y-2">
              <h3 className="text-xs font-extrabold text-blue-900 flex items-center gap-1.5">
                <i className="fa-solid fa-circle-info"></i>
                কিভাবে কাজ করবেন:
              </h3>
              <ol className="text-[11px] text-slate-700 space-y-1.5 list-decimal list-inside font-medium">
                <li>নিচের <strong>বিজ্ঞাপন দেখুন</strong> বাটনে ক্লিক করে নতুন ট্যাবে পেজটি ওপেন করুন।</li>
                <li>বিজ্ঞাপন পেজটি খোলা রেখে কমপক্ষে <strong>{waitSeconds} সেকেন্ড</strong> অপেক্ষা করুন।</li>
                <li>টাইমার শেষ হওয়ার আগে ফিরে এলে <strong>টাইমার বন্ধ হয়ে যাবে এবং টাকা পাবেন না</strong>।</li>
              </ol>
            </div>

            <a
              href={adUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleStartAdView}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#1e3a8a] to-[#2563eb] hover:from-blue-900 hover:to-blue-700 active:scale-[0.99] text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-2 transition-all"
            >
              <i className="fa-solid fa-up-right-from-square"></i>
              <span>বিজ্ঞাপন দেখুন ও আয় করুন</span>
            </a>
          </div>
        ) : phase === 'cancelled' ? (
          <div className="space-y-4 text-center py-2">
            <div className="w-16 h-16 mx-auto rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-3xl">
              <i className="fa-solid fa-ban"></i>
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-rose-700">টাইমার বন্ধ হয়ে গেছে!</h3>
              <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed">
                আপনি মাত্র <strong>{leftEarlySeconds} সেকেন্ড</strong> পরেই বিজ্ঞাপন পেজ থেকে ফিরে এসেছেন। সম্পূর্ণ <strong>{waitSeconds} সেকেন্ড</strong> না থাকায় কোনো টাকা যোগ হয়নি।
              </p>
            </div>
            <a
              href={adUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleStartAdView}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#1e3a8a] to-[#2563eb] hover:from-blue-900 hover:to-blue-700 active:scale-[0.99] text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-2 transition-all"
            >
              <i className="fa-solid fa-rotate-right"></i>
              <span>আবার বিজ্ঞাপন দেখুন ({waitSeconds} সেকেন্ড)</span>
            </a>
          </div>
        ) : phase === 'counting' ? (
          <div className="space-y-4 text-center py-2">
            <div className="w-20 h-20 mx-auto rounded-full bg-blue-50 border-4 border-blue-600 flex flex-col items-center justify-center shadow-inner">
              <span className="text-2xl font-black text-blue-900 leading-none">{secondsLeft}</span>
              <span className="text-[9px] font-bold text-blue-600 mt-0.5">সেকেন্ড</span>
            </div>

            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                অনুগ্রহ করে অপেক্ষা করুন...
              </h3>
              <p className="text-xs text-rose-600 font-semibold mt-0.5">
                সময় শেষ হওয়ার আগে এই পেজে ফিরে এলে টাইমার বন্ধ হয়ে যাবে এবং টাকা পাবেন না!
              </p>
            </div>

            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 rounded-full transition-all duration-500"
                style={{ width: `${timerPct}%` }}
              />
            </div>

            <a
              href={adUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleStartAdView}
              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700 hover:underline"
            >
              <i className="fa-solid fa-rotate-right"></i>
              <span>বিজ্ঞাপন বন্ধ হয়ে গেলে নতুন করে শুরু করুন</span>
            </a>
          </div>
        ) : (
          <div className="space-y-4 text-center py-2">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-3xl animate-bounce">
              <i className="fa-solid fa-gift"></i>
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">সময় সম্পন্ন হয়েছে!</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                নিচের বাটনে ক্লিক করে <strong>৳{rewardPerAd.toFixed(2)}</strong> আপনার মেইন ওয়ালেটে নিয়ে নিন।
              </p>
            </div>
            <button
              type="button"
              onClick={handleClaimReward}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 active:scale-[0.99] text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-2 transition-all"
            >
              <i className="fa-solid fa-hand-holding-dollar"></i>
              <span>রিওয়ার্ড গ্রহণ করুন (+৳{rewardPerAd.toFixed(2)})</span>
            </button>
          </div>
        )}
      </div>

      {/* Rules Grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-2xs space-y-1">
          <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center text-sm mb-1.5">
            <i className="fa-solid fa-bolt"></i>
          </span>
          <h4 className="text-xs font-extrabold text-slate-900">ইনস্ট্যান্ট পেমেন্ট</h4>
          <p className="text-[11px] text-slate-500 leading-snug">
            প্রতিটি এড সম্পন্ন করলেই সাথে সাথে মেইন ওয়ালেটে টাকা যোগ হয়।
          </p>
        </div>

        <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-2xs space-y-1">
          <span className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center text-sm mb-1.5">
            <i className="fa-solid fa-shield-halved"></i>
          </span>
          <h4 className="text-xs font-extrabold text-slate-900">সঠিক নিয়ম মেনে চলুন</h4>
          <p className="text-[11px] text-slate-500 leading-snug">
            দৈনিক নির্ধারিত লিমিটের মধ্যে স্বাভাবিকভাবে বিজ্ঞাপন দেখুন।
          </p>
        </div>
      </div>

      {/* Recent History Preview */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
            <i className="fa-solid fa-clock-rotate-left text-blue-700"></i>
            <span>সাম্প্রতিক এড ভিউ হিস্ট্রি</span>
          </h3>
          {userHistory.length > 5 && (
            <button
              type="button"
              onClick={() => setShowHistoryModal(true)}
              className="text-[11px] font-bold text-blue-700 hover:underline"
            >
              সব দেখুন
            </button>
          )}
        </div>

        {userHistory.length === 0 ? (
          <div className="py-6 text-center text-slate-400">
            <i className="fa-solid fa-film text-2xl mb-1.5 opacity-60"></i>
            <p className="text-xs font-semibold">আপনি এখনো কোনো বিজ্ঞাপন দেখেননি।</p>
          </div>
        ) : (
          <div className="space-y-2">
            {userHistory.slice(0, 5).map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center text-xs shrink-0">
                    <i className="fa-solid fa-check"></i>
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">বিজ্ঞাপন দেখা সম্পন্ন</p>
                    <p className="text-[10px] text-slate-400">
                      {new Date(entry.created_at).toLocaleString('bn-BD')}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-extrabold text-emerald-600 shrink-0">
                  +৳{entry.reward.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Full History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[80vh]">
            <div className="p-4 bg-[#1e3a8a] text-white flex items-center justify-between">
              <h3 className="text-sm font-extrabold flex items-center gap-2">
                <i className="fa-solid fa-clock-rotate-left"></i>
                এড ভিউ সম্পূর্ণ হিস্ট্রি ({userHistory.length})
              </h3>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-sm"
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-2">
              {userHistory.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">কোনো হিস্ট্রি পাওয়া যায়নি।</p>
              ) : (
                userHistory.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        #{userHistory.length - idx} • স্পন্সরড এড ভিউ
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {new Date(entry.created_at).toLocaleString('bn-BD')}
                      </p>
                    </div>
                    <span className="text-xs font-extrabold text-emerald-600">
                      +৳{entry.reward.toFixed(2)}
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
