import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { AuthGuard } from '../components/layout/AuthGuard';
import { store } from '../lib/store';

export const FbMarketingPage: React.FC = () => {
  const user = store.getCurrentUser();
  const settings = store.getSettings();

  const [fbUid, setFbUid] = useState('');
  const [fbPassword, setFbPassword] = useState('');
  const [fbCookies, setFbCookies] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ success: boolean; message: string } | null>(null);

  const todayPassword = settings.fb_today_password || '@easybd2026';
  const price = settings.fb_sell_price ?? 3.0;
  const limit = settings.fb_daily_limit ?? 200;
  const reportTime = settings.fb_report_time || '২–৩ দিন';

  const handleCopyPassword = () => {
    navigator.clipboard.writeText(todayPassword).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      window.location.href = '/login.html';
      return;
    }

    const cleanUid = fbUid.trim();
    if (!/^\d+$/.test(cleanUid)) {
      setFeedback({ success: false, message: 'FB UID শুধুমাত্র সংখ্যায় দিন।' });
      return;
    }

    if (fbPassword.trim() !== todayPassword.trim()) {
      setFeedback({
        success: false,
        message: 'উপরে দেখানো আজকের password ছাড়া submit হবে না। সঠিক পাসওয়ার্ড দিন।'
      });
      return;
    }

    if (fbCookies.length < 16) {
      setFeedback({
        success: false,
        message: 'FB Cookies কমপক্ষে ১৬ অক্ষরের হতে হবে।'
      });
      return;
    }

    setLoading(true);
    setFeedback(null);

    setTimeout(() => {
      // Pass fbCookies without trimming so spaces are preserved exactly
      const res = store.submitFb(user.id, cleanUid, fbPassword.trim(), fbCookies);
      setLoading(false);
      setFeedback(res);
      if (res.success) {
        setFbUid('');
        setFbPassword('');
        setFbCookies('');
        confetti({ particleCount: 65, spread: 70, origin: { y: 0.6 } });
      }
    }, 400);
  };

  return (
    <AuthGuard>
      <div className="max-w-[920px] mx-auto space-y-4 pb-6">
        {/* Top Action Card: FB Sell History */}
        <a
          href="/fb-history.html"
          className="flex items-center justify-between gap-4 p-4 rounded-[28px] bg-white border border-slate-200 shadow-sm hover:border-blue-300 hover:shadow-md transition-all active:scale-[0.99]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-[52px] h-[52px] rounded-[18px] bg-gradient-to-br from-[#1e3a8a] to-[#1d4ed8] text-white flex items-center justify-center text-xl shrink-0 shadow-md shadow-blue-900/20">
              <i className="fa-solid fa-clock-rotate-left"></i>
            </div>
            <div className="min-w-0">
              <h2 className="text-[16px] font-extrabold text-slate-900 leading-snug">
                ফেসবুক সেল হিস্ট্রি
              </h2>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                পূর্বের সব সাবমিশন দেখুন
              </p>
            </div>
          </div>
          <span className="w-[42px] h-[42px] rounded-full bg-blue-50 text-[#1e3a8a] border border-blue-200/70 flex items-center justify-center shrink-0">
            <i className="fa-solid fa-arrow-right text-sm"></i>
          </span>
        </a>

        {/* Two-column stage on desktop, stacked on mobile */}
        <div className="grid grid-cols-1 md:grid-cols-[1.08fr_0.92fr] gap-4 items-start">
          {/* Main Brand Blue Hero Card */}
          <section className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#1d4ed8] via-[#1e3a8a] to-[#1e40af] p-5 sm:p-6 text-center shadow-[0_18px_40px_rgba(30,58,138,0.28)] space-y-4">
            <div className="pointer-events-none absolute inset-3.5 rounded-[22px] border border-white/15"></div>

            <div className="relative space-y-2.5 px-1 pt-1">
              <h1 className="text-[28px] sm:text-[34px] font-black text-white tracking-tight leading-tight drop-shadow-xs">
                ফেসবুক মার্কেটিং
              </h1>
              <p className="text-[14px] sm:text-[15px] text-blue-50 font-medium leading-relaxed max-w-md mx-auto">
                সঠিক নিয়মে কাজ করুন; ভুল তথ্য সাবমিট করলে আপনার অ্যাকাউন্ট সাসপেন্ড হতে পারে।
              </p>
            </div>

            {/* Report Time Pill */}
            <div className="relative">
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-[18px] bg-white/15 backdrop-blur-xs border border-white/25 text-white text-[13px] font-extrabold shadow-sm">
                <i className="fa-solid fa-hourglass-half"></i>
                <span>রিপোর্ট টাইম: {reportTime}</span>
              </div>
            </div>

            {/* Inner White Split Stats Card */}
            <div className="relative bg-white/95 rounded-[24px] p-4 sm:p-5 grid grid-cols-2 divide-x divide-slate-200 shadow-sm">
              <div className="text-left px-2 sm:px-3">
                <p className="text-xs font-extrabold text-slate-600">আপনার লিমিট</p>
                <div className="mt-1.5 text-[22px] sm:text-[28px] font-black text-[#1e3a8a] tracking-tight leading-none">
                  {limit}
                </div>
              </div>
              <div className="text-right px-2 sm:px-3">
                <p className="text-xs font-extrabold text-slate-600">প্রতি ID এমাউন্ট</p>
                <div className="mt-1.5 text-[22px] sm:text-[28px] font-black text-[#1e3a8a] tracking-tight leading-none">
                  ৳ {price.toFixed(2)}
                </div>
              </div>
            </div>

            {/* Inner White Card: Today's Password */}
            <div className="relative bg-white/95 rounded-[22px] p-3.5 sm:p-4 space-y-2.5 shadow-sm text-left">
              <div className="text-[15px] font-extrabold text-slate-900 text-center">
                আজকের পাসওয়ার্ড
              </div>
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[16px] bg-blue-50/80 border border-dashed border-blue-300">
                <div className="flex-1 min-w-0 text-[16px] font-black text-slate-900 tracking-wide truncate select-all">
                  {todayPassword}
                </div>
                <button
                  type="button"
                  onClick={handleCopyPassword}
                  title={copied ? 'কপি হয়েছে!' : 'কপি করুন'}
                  aria-label="আজকের পাসওয়ার্ড কপি করুন"
                  className="w-9 h-9 rounded-[12px] bg-gradient-to-br from-[#1d4ed8] to-[#1e3a8a] hover:brightness-110 text-white shadow-md flex items-center justify-center shrink-0 transition-all active:scale-95"
                >
                  <i className={`fa-solid ${copied ? 'fa-check text-emerald-300' : 'fa-copy'} text-sm`}></i>
                </button>
              </div>
              {copied && (
                <p className="text-[11px] font-bold text-emerald-600 text-center">
                  কপি হয়েছে!
                </p>
              )}
            </div>
          </section>

          {/* Submission Form Card */}
          <section className="rounded-[32px] bg-white border border-slate-200 p-5 sm:p-6 shadow-[0_18px_40px_rgba(30,58,138,0.08)] space-y-4">
            <div>
              <h2 className="text-[24px] sm:text-[26px] font-black text-slate-900 leading-tight tracking-tight">
                ফেসবুক সাবমিট ফর্ম
              </h2>
              <p className="text-[13px] font-medium text-slate-500 mt-1.5 leading-relaxed">
                নিচের ফর্মটি সঠিক তথ্য দিয়ে ফিলাপ করে সাবমিট করুন
              </p>
            </div>

            {feedback && (
              <div
                className={`p-3 rounded-2xl text-xs font-bold border flex items-start gap-2 ${
                  feedback.success
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
              >
                <i
                  className={`fa-solid ${
                    feedback.success ? 'fa-circle-check text-emerald-600' : 'fa-circle-exclamation text-rose-600'
                  } mt-0.5`}
                ></i>
                <div className="flex-1 leading-relaxed">{feedback.message}</div>
              </div>
            )}

            {user?.is_verified !== 'verified' ? (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-center space-y-3">
                <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center text-xl mx-auto shadow-2xs">
                  <i className="fa-solid fa-lock"></i>
                </div>
                <div>
                  <span className="text-[10px] font-extrabold bg-rose-200 text-rose-900 px-2.5 py-0.5 rounded-full uppercase">
                    ফেসবুক সেল লকড
                  </span>
                  <h4 className="text-sm font-black text-slate-900 mt-1.5">
                    ১০০ টাকা দিয়ে একাউন্ট ভেরিফাই করুন
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    ফেসবুক সেল করে প্রতি আইডিতে ৳{price.toFixed(2)} আয় করতে প্রথমে ১০০ টাকা ফি দিয়ে একাউন্ট ভেরিফাই ও অ্যাক্টিভ করতে হবে।
                  </p>
                </div>
                <a
                  href="/verification.html"
                  className="w-full py-3 bg-gradient-to-r from-[#1e3a8a] to-indigo-900 hover:brightness-110 text-white font-extrabold text-xs rounded-2xl shadow-md flex items-center justify-center gap-2 active:scale-95 transition-transform"
                >
                  <i className="fa-solid fa-unlock"></i>
                  <span>১০০ টাকা দিয়ে ভেরিফাই করুন</span>
                </a>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="flex items-center gap-2 text-[13px] font-extrabold text-slate-800 mb-2">
                    <i className="fa-solid fa-id-card text-[#1d4ed8] w-4 text-center"></i>
                    <span>FB UID</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="\d+"
                    value={fbUid}
                    onChange={(e) => setFbUid(e.target.value)}
                    placeholder="শুধু সংখ্যায় দিন"
                    required
                    className="w-full min-h-[54px] px-4 rounded-[18px] bg-slate-50/70 border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:bg-white focus:border-[#1d4ed8] focus:ring-2 focus:ring-blue-900/15 transition-all"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-2 text-[13px] font-extrabold text-slate-800 mb-2">
                    <i className="fa-solid fa-key text-[#1d4ed8] w-4 text-center"></i>
                    <span>আজকের পাসওয়ার্ড</span>
                  </label>
                  <input
                    type="text"
                    value={fbPassword}
                    onChange={(e) => setFbPassword(e.target.value)}
                    placeholder="আজকের পাসওয়ার্ড লিখুন"
                    required
                    className="w-full min-h-[54px] px-4 rounded-[18px] bg-slate-50/70 border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:bg-white focus:border-[#1d4ed8] focus:ring-2 focus:ring-blue-900/15 transition-all"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-2 text-[13px] font-extrabold text-slate-800 mb-2">
                    <i className="fa-solid fa-cookie-bite text-[#1d4ed8] w-4 text-center"></i>
                    <span>FB Cookies</span>
                  </label>
                  <textarea
                    value={fbCookies}
                    onChange={(e) => setFbCookies(e.target.value)}
                    required
                    minLength={16}
                    inputMode="text"
                    autoComplete="off"
                    rows={1}
                    placeholder="Cookies দিন"
                    className="w-full h-[54px] min-h-[54px] max-h-[54px] px-4 py-[15px] resize-none overflow-auto rounded-[18px] bg-slate-50/70 border border-slate-300 text-sm leading-snug text-slate-900 placeholder:text-slate-400 outline-none focus:bg-white focus:border-[#1d4ed8] focus:ring-2 focus:ring-blue-900/15 transition-all"
                  />
                  <p className="mt-1.5 text-xs text-slate-500">
                    যেভাবে লিখবেন, space সহ সেভাবেই submit হবে।
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[56px] mt-1 rounded-[18px] bg-gradient-to-r from-[#1d4ed8] via-[#1e3a8a] to-indigo-900 hover:brightness-110 text-white font-black text-[15px] shadow-[0_14px_28px_rgba(30,58,138,0.28)] transition-all active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <i className="fa-solid fa-spinner fa-spin"></i>
                      <span>সাবমিট হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-paper-plane"></i>
                      <span>সাবমিট করুন</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </section>
        </div>
      </div>
    </AuthGuard>
  );
};

export const FbHistoryPage: React.FC = () => {
  const user = store.getCurrentUser();
  const submissions = user ? store.getFbSubmissions(user.id) : [];

  return (
    <AuthGuard>
      <div className="max-w-[520px] mx-auto space-y-4 pb-6">
        {/* Back Header Card */}
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-[24px] bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            <a
              href="/fb-marketing.html"
              className="w-10 h-10 rounded-full bg-blue-50 text-[#1e3a8a] border border-blue-200/70 flex items-center justify-center shrink-0 hover:bg-blue-100 transition-colors"
              aria-label="ফিরে যান"
            >
              <i className="fa-solid fa-arrow-left text-sm"></i>
            </a>
            <div className="min-w-0">
              <h2 className="text-[16px] font-extrabold text-slate-900 truncate">
                ফেসবুক সেল হিস্ট্রি
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                মোট সাবমিশন: {submissions.length}টি
              </p>
            </div>
          </div>

          <a
            href="/fb-marketing.html"
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#1e3a8a] to-indigo-800 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 shrink-0 active:scale-95 transition-transform"
          >
            <i className="fa-solid fa-plus text-[10px]"></i>
            <span>নতুন</span>
          </a>
        </div>

        {submissions.length === 0 ? (
          <div className="bg-white rounded-[28px] p-8 border border-slate-200 text-center space-y-3 shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#1e3a8a] flex items-center justify-center mx-auto text-2xl">
              <i className="fa-brands fa-facebook"></i>
            </div>
            <h3 className="text-sm font-extrabold text-slate-900">
              এখনো কোনো ফেসবুক আইডি জমা দেননি
            </h3>
            <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
              ফেসবুক আইডি সেল করে আয় করতে এখনই সঠিক তথ্য দিয়ে সাবমিট করুন।
            </p>
            <a
              href="/fb-marketing.html"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#1e3a8a] to-indigo-800 text-white font-bold text-xs rounded-2xl shadow-md"
            >
              <i className="fa-solid fa-paper-plane"></i>
              <span>ফেসবুক সাবমিট করুন</span>
            </a>
          </div>
        ) : (
          <div className="space-y-3">
            {submissions.map((sub) => {
              const dateStr = new Date(sub.submitted_at).toLocaleDateString('bn-BD', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={sub.id}
                  className="bg-white rounded-[22px] p-4 border border-slate-200 shadow-2xs space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="truncate">
                      <span className="text-sm font-extrabold font-mono text-slate-900 block truncate">
                        UID: {sub.fb_uid}
                      </span>
                      <span className="text-[11px] text-slate-500">{dateStr}</span>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${
                        sub.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : sub.status === 'rejected'
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : 'bg-blue-100 text-blue-800 border border-blue-200'
                      }`}
                    >
                      {sub.status === 'approved'
                        ? 'অনুমোদিত'
                        : sub.status === 'rejected'
                        ? 'বাতিল'
                        : 'পেন্ডিং'}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">পেমেন্ট রেট:</span>
                    <strong className="text-[#1e3a8a] font-extrabold text-sm">
                      ৳ {sub.price_rate.toFixed(2)}
                    </strong>
                  </div>

                  {sub.rejection_reason && (
                    <div className="p-2.5 bg-rose-50 text-rose-700 rounded-xl text-[11px] border border-rose-200">
                      <strong>বাতিলের কারণ: </strong>
                      {sub.rejection_reason}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AuthGuard>
  );
};
