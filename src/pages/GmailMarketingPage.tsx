import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { AuthGuard } from '../components/layout/AuthGuard';
import { store } from '../lib/store';

export const GmailMarketingPage: React.FC = () => {
  const [, setTick] = useState(0);
  React.useEffect(() => store.subscribe(() => setTick((t) => t + 1)), []);

  const user = store.getCurrentUser();
  const settings = store.getSettings();

  const [gmailAddress, setGmailAddress] = useState('');
  const [password, setPassword] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ success: boolean; message: string } | null>(null);

  const todayPassword = settings.gmail_today_password || '@first212';
  const price = settings.gmail_sell_price || 14.0;
  const limit = settings.gmail_daily_limit || 1000;
  const reportTime = settings.gmail_report_time || '২-৩ দিন';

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

    const cleanMail = gmailAddress.trim().toLowerCase();
    if (!cleanMail.endsWith('@gmail.com')) {
      setFeedback({ success: false, message: 'দয়া করে একটি সঠিক @gmail.com অ্যাড্রেস লিখুন।' });
      return;
    }

    if (password.trim() !== todayPassword.trim()) {
      setFeedback({
        success: false,
        message: 'উপরে দেখানো আজকের password ছাড়া submit হবে না। সঠিক পাসওয়ার্ড দিন।'
      });
      return;
    }

    setLoading(true);
    setFeedback(null);

    setTimeout(() => {
      const res = store.submitGmail(user.id, cleanMail, password.trim());
      setLoading(false);
      setFeedback(res);
      if (res.success) {
        setGmailAddress('');
        setPassword('');
        confetti({ particleCount: 65, spread: 70, origin: { y: 0.6 } });
      }
    }, 450);
  };

  return (
    <AuthGuard>
      <div className="max-w-[460px] mx-auto space-y-4 pb-4">
        {/* Top Action Card: Gmail Sell History */}
        <a
          href="/gmail-history.html"
          className="flex items-center gap-3.5 p-3.5 rounded-[24px] bg-white border border-slate-200 shadow-sm hover:border-blue-300 hover:shadow-md transition-all active:scale-[0.99]"
        >
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-900 to-indigo-800 text-white flex items-center justify-center text-xl shrink-0 shadow-md shadow-blue-900/20">
            <i className="fa-solid fa-clock-rotate-left"></i>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-[16px] font-extrabold text-slate-900 leading-snug">
              জিমেইল সেল হিস্ট্রি
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              পূর্বের সব সাবমিশন দেখুন
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-900 border border-blue-200/70 flex items-center justify-center shrink-0">
            <i className="fa-solid fa-arrow-right text-sm"></i>
          </div>
        </a>

        {/* Main Brand Blue Hero Card */}
        <div className="rounded-[28px] bg-gradient-to-b from-[#1e3a8a] via-[#1d4ed8] to-[#1e40af] p-5 sm:p-6 text-center shadow-[0_14px_32px_rgba(30,58,138,0.28)] space-y-4">
          <div className="space-y-2.5 px-1">
            <h2 className="text-[26px] font-extrabold text-white tracking-tight leading-tight drop-shadow-xs">
              জিমেইল মার্কেটিং
            </h2>
            <p className="text-[14px] text-blue-50 font-medium leading-relaxed max-w-xs mx-auto">
              সঠিক নিয়মে কাজ করুন; ভুল Gmail/পাসওয়ার্ড সাবমিট করলে অ্যাকাউন্ট সাসপেন্ড হতে পারে।
            </p>
          </div>

          {/* Report Time Pill */}
          <div>
            <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white/15 backdrop-blur-xs border border-white/25 text-white text-xs font-bold shadow-xs">
              <i className="fa-solid fa-stopwatch text-sm"></i>
              <span>রিপোর্ট টাইম: {reportTime}</span>
            </div>
          </div>

          {/* Inner White Card 1: Limit & Price */}
          <div className="bg-white rounded-[24px] px-4 py-4 sm:py-5 grid grid-cols-2 divide-x divide-slate-200 shadow-sm">
            <div className="pr-3">
              <span className="block text-sm font-extrabold text-slate-700">লিমিট</span>
              <strong className="block text-[24px] sm:text-[26px] font-extrabold text-[#1e3a8a] mt-1 tracking-tight leading-none">
                {limit}
              </strong>
            </div>
            <div className="pl-3">
              <span className="block text-sm font-extrabold text-slate-700">প্রাইস</span>
              <strong className="block text-[24px] sm:text-[26px] font-extrabold text-[#1e3a8a] mt-1 tracking-tight leading-none">
                ৳ {price.toFixed(2)}
              </strong>
            </div>
          </div>

          {/* Inner White Card 2: Today's Password */}
          <div className="bg-white rounded-[24px] p-4 sm:p-5 space-y-3 shadow-sm">
            <h4 className="text-[16px] font-extrabold text-slate-800">
              আজকের পাসওয়ার্ড
            </h4>

            <div className="relative bg-blue-50/80 border border-dashed border-blue-300 rounded-2xl px-4 py-3.5 flex items-center justify-center min-h-[58px]">
              <strong className="text-[17px] sm:text-lg font-extrabold text-slate-900 tracking-wide select-all pr-10">
                {todayPassword}
              </strong>
              <button
                type="button"
                onClick={handleCopyPassword}
                aria-label="পাসওয়ার্ড কপি করুন"
                title={copied ? 'কপি হয়েছে!' : 'পাসওয়ার্ড কপি করুন'}
                className="absolute right-3 w-10 h-10 rounded-full bg-white hover:bg-blue-100 text-[#1e3a8a] border border-blue-200 shadow-sm flex items-center justify-center transition-all active:scale-95"
              >
                <i className={`fa-solid ${copied ? 'fa-check text-emerald-600' : 'fa-copy'} text-base`}></i>
              </button>
            </div>
            {copied && (
              <p className="text-[11px] font-bold text-emerald-600">
                পাসওয়ার্ড কপি হয়েছে!
              </p>
            )}
          </div>
        </div>

        {/* Bottom Submission Form Card */}
        <div className="bg-slate-200/60 p-2 sm:p-2.5 rounded-[30px] border border-slate-200 shadow-sm">
          <div className="bg-white rounded-[24px] p-5 border border-slate-100 space-y-4">
            <div>
              <h3 className="text-[22px] font-extrabold text-slate-900 leading-snug">
                জিমেইল সাবমিট ফর্ম
              </h3>
              <p className="text-xs font-medium text-slate-500 mt-1">
                নিচের ফর্মটি সঠিক তথ্য দিয়ে পূরণ করুন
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
                    জিমেইল সেল লকড
                  </span>
                  <h4 className="text-sm font-black text-slate-900 mt-1.5">
                    ১০০ টাকা দিয়ে একাউন্ট ভেরিফাই করুন
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    জিমেইল সেল করে প্রতি মেইলে ৳{price.toFixed(2)} আয় করতে প্রথমে ১০০ টাকা ফি দিয়ে একাউন্ট ভেরিফাই ও অ্যাক্টিভ করতে হবে।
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
                  <label className="flex items-center gap-2 text-sm font-extrabold text-slate-800 mb-2">
                    <i className="fa-solid fa-envelope-open-text text-[#1e3a8a] text-sm"></i>
                    <span>জিমেইল লিখুন</span>
                  </label>
                  <input
                    type="email"
                    value={gmailAddress}
                    onChange={(e) => setGmailAddress(e.target.value)}
                    placeholder="example@gmail.com"
                    className="w-full px-4 py-3.5 rounded-2xl bg-slate-50/70 border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs outline-none focus:bg-white focus:border-[#1e3a8a] focus:ring-2 focus:ring-blue-900/15 transition-all"
                    required
                  />
                </div>

                <div>
                  <label className="flex items-center gap-2 text-sm font-extrabold text-slate-800 mb-2">
                    <i className="fa-solid fa-lock text-[#1e3a8a] text-sm"></i>
                    <span>এডমিন সেট করা পাসওয়ার্ড লিখুন</span>
                  </label>
                  <input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Gmail পাসওয়ার্ড"
                    className="w-full px-4 py-3.5 rounded-2xl bg-slate-50/70 border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs outline-none focus:bg-white focus:border-[#1e3a8a] focus:ring-2 focus:ring-blue-900/15 transition-all"
                    required
                  />
                </div>

                <p className="text-[11px] font-bold text-slate-500 leading-relaxed px-0.5">
                  উপরে দেখানো আজকের password ছাড়া submit হবে না।
                </p>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#1e3a8a] via-[#1d4ed8] to-indigo-900 hover:brightness-110 text-white font-extrabold text-[15px] shadow-[0_10px_22px_rgba(30,58,138,0.28)] transition-all active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2.5"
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
          </div>
        </div>
      </div>
    </AuthGuard>
  );
};

export const GmailHistoryPage: React.FC = () => {
  const user = store.getCurrentUser();
  const submissions = user ? store.getGmailSubmissions(user.id) : [];

  return (
    <AuthGuard>
      <div className="max-w-[460px] mx-auto space-y-4 pb-4">
        {/* Back Header Card */}
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-[24px] bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            <a
              href="/gmail-marketing.html"
              className="w-10 h-10 rounded-full bg-blue-50 text-[#1e3a8a] border border-blue-200/70 flex items-center justify-center shrink-0 hover:bg-blue-100 transition-colors"
              aria-label="ফিরে যান"
            >
              <i className="fa-solid fa-arrow-left text-sm"></i>
            </a>
            <div className="min-w-0">
              <h2 className="text-[16px] font-extrabold text-slate-900 truncate">
                জিমেইল সেল হিস্ট্রি
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                মোট সাবমিশন: {submissions.length}টি
              </p>
            </div>
          </div>

          <a
            href="/gmail-marketing.html"
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#1e3a8a] to-indigo-800 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 shrink-0 active:scale-95 transition-transform"
          >
            <i className="fa-solid fa-plus text-[10px]"></i>
            <span>নতুন</span>
          </a>
        </div>

        {submissions.length === 0 ? (
          <div className="bg-white rounded-[28px] p-8 border border-slate-200 text-center space-y-3 shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#1e3a8a] flex items-center justify-center mx-auto text-2xl">
              <i className="fa-solid fa-envelope-open-text"></i>
            </div>
            <h3 className="text-sm font-extrabold text-slate-900">
              এখনো কোনো জিমেইল জমা দেননি
            </h3>
            <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
              প্রতি জিমেইল সেল করে আয় করতে এখনই জিমেইল তৈরি করে সাবমিট করুন।
            </p>
            <a
              href="/gmail-marketing.html"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#1e3a8a] to-indigo-800 text-white font-bold text-xs rounded-2xl shadow-md"
            >
              <i className="fa-solid fa-paper-plane"></i>
              <span>জিমেইল সাবমিট করুন</span>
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
                      <span className="text-sm font-extrabold text-slate-900 block truncate">
                        {sub.gmail_address}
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
