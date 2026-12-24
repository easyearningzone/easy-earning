import React, { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { store } from '../lib/store';

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  reward: number;
  category: string;
}

interface QuizHistoryEntry {
  id: string;
  user_id: string;
  question: string;
  selected: string;
  is_correct: boolean;
  reward: number;
  created_at: string;
}

const KEY_QUIZ_HISTORY = 'easy_earning_bd_quiz_history';
const REQUIRED_REFERRALS = 2;
const DAILY_QUIZ_LIMIT = 5;

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    category: 'ইসলামী জ্ঞান',
    question: 'ইসলামের মূল স্তম্ভ (রুকন) মোট কয়টি?',
    options: ['৩টি', '৪টি', '৫টি', '৬টি'],
    correctIndex: 2,
    reward: 2,
  },
  {
    id: 'q2',
    category: 'ইসলামী জ্ঞান',
    question: 'পবিত্র কুরআন শরীফে মোট সূরার সংখ্যা কতটি?',
    options: ['১১২টি', '১১৪টি', '১২০টি', '১০৪টি'],
    correctIndex: 1,
    reward: 2,
  },
  {
    id: 'q3',
    category: 'ইসলামী জ্ঞান',
    question: 'ইসলামের প্রথম খলিফা কে ছিলেন?',
    options: ['হযরত উমর (রাঃ)', 'হযরত উসমান (রাঃ)', 'হযরত আলী (রাঃ)', 'হযরত আবু বকর (রাঃ)'],
    correctIndex: 3,
    reward: 2,
  },
  {
    id: 'q4',
    category: 'সাধারণ জ্ঞান',
    question: 'বাংলাদেশের রাজধানীর নাম কী?',
    options: ['চট্টগ্রাম', 'ঢাকা', 'সিলেট', 'রাজশাহী'],
    correctIndex: 1,
    reward: 2,
  },
  {
    id: 'q5',
    category: 'ইসলামী জ্ঞান',
    question: 'হিজরি সনের প্রথম মাসের নাম কী?',
    options: ['রমজান', 'মহররম', 'শাওয়াল', 'রবিউল আউয়াল'],
    correctIndex: 1,
    reward: 2,
  },
  {
    id: 'q6',
    category: 'ইসলামী জ্ঞান',
    question: 'নামাজে প্রতিদিন ফরজ রাকাত মোট কতটি?',
    options: ['১৫ রাকাত', '১৭ রাকাত', '২০ রাকাত', '১২ রাকাত'],
    correctIndex: 1,
    reward: 2,
  },
  {
    id: 'q7',
    category: 'সাধারণ জ্ঞান',
    question: 'বাংলাদেশের জাতীয় ফুলের নাম কী?',
    options: ['গোলাপ', 'জবা', 'শাপলা', 'বেলী'],
    correctIndex: 2,
    reward: 2,
  },
  {
    id: 'q8',
    category: 'ইসলামী জ্ঞান',
    question: 'পবিত্র কুরআন কোন মাসে নাযিল হয়েছে?',
    options: ['সফর', 'শাওয়াল', 'রমজান', 'জিলহজ'],
    correctIndex: 2,
    reward: 2,
  },
  {
    id: 'q9',
    category: 'সাধারণ জ্ঞান',
    question: 'বিশ্বের সবচেয়ে বড় মহাসাগর কোনটি?',
    options: ['আটলান্টিক', 'ভারত মহাসাগর', 'প্রশান্ত মহাসাগর', 'আর্কটিক'],
    correctIndex: 2,
    reward: 2,
  },
  {
    id: 'q10',
    category: 'ইসলামী জ্ঞান',
    question: 'কাবা শরীফ কোন শহরে অবস্থিত?',
    options: ['মদিনা', 'মক্কা', 'জেদ্দা', 'তায়েফ'],
    correctIndex: 1,
    reward: 2,
  },
];

function loadQuizHistory(userId?: string): QuizHistoryEntry[] {
  try {
    const raw = localStorage.getItem(KEY_QUIZ_HISTORY);
    const all: QuizHistoryEntry[] = raw ? JSON.parse(raw) : [];
    const list = userId ? all.filter((h) => h.user_id === userId) : all;
    return list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  } catch {
    return [];
  }
}

function saveQuizHistoryEntry(entry: QuizHistoryEntry) {
  const all = loadQuizHistory();
  all.unshift(entry);
  localStorage.setItem(KEY_QUIZ_HISTORY, JSON.stringify(all.slice(0, 200)));
}

export const QuizJobPage: React.FC = () => {
  const user = store.getCurrentUser();
  const allUsers = store.getAllUsers();

  const [showRefs, setShowRefs] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [historyTick, setHistoryTick] = useState(0);

  // Quiz gameplay states (when unlocked)
  const [qIndex, setQIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  const directVerifiedRefs = useMemo(() => {
    if (!user?.referral_code) return [];
    const code = user.referral_code.trim().toLowerCase();
    return allUsers.filter(
      (u) =>
        u.id !== user.id &&
        u.referred_by?.trim().toLowerCase() === code &&
        u.is_verified === 'verified'
    );
  }, [user, allUsers]);

  const refCount = directVerifiedRefs.length;
  const isUnlocked = refCount >= REQUIRED_REFERRALS;
  const progressPct = Math.min(100, Math.round((refCount / REQUIRED_REFERRALS) * 100));

  const history = useMemo(() => loadQuizHistory(user?.id), [user?.id, historyTick]);
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayCount = history.filter((h) => h.created_at.slice(0, 10) === todayStr).length;
  const dailyLeft = Math.max(0, DAILY_QUIZ_LIMIT - todayCount);

  const currentQuestion = QUIZ_QUESTIONS[qIndex % QUIZ_QUESTIONS.length];

  const handleReferFriends = () => {
    if (!user?.referral_code) {
      window.location.href = '/network.html';
      return;
    }
    const link = `${window.location.origin}/register.html?ref=${encodeURIComponent(user.referral_code)}`;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(link).then(() => {
        setToastMsg('রেফারেল লিংক কপি হয়েছে! বন্ধুদের শেয়ার করুন।');
        window.setTimeout(() => setToastMsg(null), 2400);
      }).catch(() => {
        window.location.href = '/network.html';
      });
    } else {
      window.location.href = '/network.html';
    }
  };

  const handleSubmitAnswer = () => {
    if (!user) {
      window.location.href = '/login.html';
      return;
    }
    if (selectedOpt === null) return;
    if (dailyLeft <= 0) {
      setFeedback({ text: 'আজকের কুইজ লিমিট শেষ হয়েছে। আগামীকাল আবার খেলুন!', ok: false });
      return;
    }

    const isCorrect = selectedOpt === currentQuestion.correctIndex;
    const reward = isCorrect ? currentQuestion.reward : 0;

    saveQuizHistoryEntry({
      id: 'qh-' + Date.now(),
      user_id: user.id,
      question: currentQuestion.question,
      selected: currentQuestion.options[selectedOpt],
      is_correct: isCorrect,
      reward,
      created_at: new Date().toISOString(),
    });
    setHistoryTick((t) => t + 1);

    if (isCorrect) {
      store.creditBalance(
        user.id,
        reward,
        'task_reward',
        `কুইজ সঠিক উত্তর রিওয়ার্ড: ৳${reward.toFixed(2)}`
      );
      setFeedback({
        text: `মাশাআল্লাহ! সঠিক উত্তর! আপনার ওয়ালেটে ৳${reward.toFixed(2)} যোগ হয়েছে।`,
        ok: true,
      });
      confetti({ particleCount: 70, spread: 70, origin: { y: 0.6 } });
    } else {
      setFeedback({
        text: `ভুল উত্তর! সঠিক উত্তর ছিল: ${currentQuestion.options[currentQuestion.correctIndex]}।`,
        ok: false,
      });
    }
  };

  const handleNextQuestion = () => {
    setQIndex((prev) => prev + 1);
    setSelectedOpt(null);
    setFeedback(null);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-8">
      {/* Top Action Card: Quiz History */}
      <button
        type="button"
        onClick={() => setShowHistory(true)}
        className="w-full text-left flex items-center justify-between gap-3.5 p-4 rounded-2xl bg-white border border-blue-100 shadow-2xs hover:border-blue-300 hover:shadow-sm transition-all active:scale-[0.99]"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-blue-50 text-[#1d4ed8] flex items-center justify-center text-lg shrink-0">
            <i className="fa-solid fa-clock-rotate-left"></i>
          </div>
          <div className="min-w-0">
            <h2 className="text-[15px] font-black text-slate-900 leading-snug">
              কুইজ হিস্ট্রি দেখুন
            </h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">
              আপনার পূর্বের সফল কাজসমূহ ({history.length}টি)
            </p>
          </div>
        </div>
        <i className="fa-solid fa-chevron-right text-slate-400 text-xs shrink-0 pr-1"></i>
      </button>

      {/* Toast Notification */}
      {toastMsg && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-center gap-2 shadow-2xs">
          <i className="fa-solid fa-circle-check"></i>
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Main Card: Locked Requirement OR Active Quiz */}
      {!isUnlocked ? (
        <section className="bg-white rounded-[26px] p-5 sm:p-7 border border-slate-200/80 shadow-sm text-center space-y-5">
          {/* Lock Icon */}
          <div className="w-16 h-16 rounded-full bg-blue-50 border border-blue-100 text-[#1d4ed8] flex items-center justify-center text-2xl mx-auto shadow-inner">
            <i className="fa-solid fa-lock"></i>
          </div>

          <div className="space-y-1">
            <h1 className="text-lg sm:text-xl font-black text-slate-900">
              কুইজ কাজ আনলক করুন
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              আপনার কুইজ কাজ চালু করতে নিচে উল্লেখিত শর্ত পূরণ করুন।
            </p>
          </div>

          {/* Requirement Box */}
          <div className="rounded-2xl border border-blue-200/90 bg-blue-50/40 p-4 text-left space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-extrabold">
              <span className="flex items-center gap-2 text-slate-800">
                <i className="fa-solid fa-crown text-[#1d4ed8]"></i>
                <span>সরাসরি ভেরিফাইড রেফার</span>
              </span>
              <span className="text-[#1d4ed8] font-mono font-black">
                {refCount}/{REQUIRED_REFERRALS}
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#1e3a8a] to-[#1d4ed8] transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* Expandable Referral List */}
            <div className="border-t border-blue-100 pt-2.5">
              <button
                type="button"
                onClick={() => setShowRefs((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-extrabold text-[#1e3a8a]"
              >
                <span className="flex items-center gap-2">
                  <i className="fa-solid fa-users text-[#1d4ed8]"></i>
                  <span>রেফারেল তালিকা দেখুন ({refCount})</span>
                </span>
                <i
                  className={`fa-solid fa-chevron-down text-[11px] transition-transform ${
                    showRefs ? 'rotate-180' : ''
                  }`}
                ></i>
              </button>

              {showRefs && (
                <div className="mt-2.5 space-y-2">
                  {directVerifiedRefs.length === 0 ? (
                    <p className="text-[11px] text-slate-500 text-center py-2 bg-white rounded-xl border border-slate-200/70">
                      এখনো কোনো সরাসরি ভেরিফাইড রেফার নেই।
                    </p>
                  ) : (
                    directVerifiedRefs.map((ref) => (
                      <div
                        key={ref.id}
                        className="flex items-center justify-between gap-2 p-2.5 bg-white rounded-xl border border-blue-100 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="block font-bold text-slate-900 truncate">{ref.full_name}</span>
                          <span className="block text-[10px] text-slate-500">{ref.mobile || ref.email}</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-extrabold shrink-0">
                          ভেরিফাইড
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Primary CTA Button */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleReferFriends}
              className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-[#1e3a8a] to-[#1d4ed8] hover:from-[#172554] hover:to-[#1e40af] text-white font-black text-sm shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
            >
              <i className="fa-solid fa-share-nodes"></i>
              <span>বন্ধুদের রেফার করুন</span>
            </button>

            <a
              href="/network.html"
              className="inline-block text-xs font-bold text-[#1d4ed8] hover:underline"
            >
              টিম নেটওয়ার্ক পেজ দেখুন →
            </a>
          </div>
        </section>
      ) : (
        /* Unlocked Quiz Gameplay Card */
        <section className="bg-white rounded-[26px] p-5 sm:p-6 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-extrabold">
                <i className="fa-solid fa-unlock"></i> আনলকড ({refCount}/{REQUIRED_REFERRALS} রেফার)
              </span>
              <h1 className="text-base sm:text-lg font-black text-slate-900 mt-1">
                {currentQuestion.category} কুইজ
              </h1>
            </div>
            <div className="text-right">
              <span className="block text-[10px] font-bold text-slate-500">আজকের লিমিট</span>
              <span className="text-sm font-black text-[#1d4ed8]">
                {todayCount}/{DAILY_QUIZ_LIMIT}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-100 space-y-3">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#1e3a8a]">
              <span>প্রশ্ন #{(qIndex % QUIZ_QUESTIONS.length) + 1}</span>
              <span>রিওয়ার্ড: ৳{currentQuestion.reward.toFixed(2)}</span>
            </div>
            <h2 className="text-sm sm:text-base font-black text-slate-900 leading-snug">
              {currentQuestion.question}
            </h2>

            <div className="space-y-2">
              {currentQuestion.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={!!feedback}
                  onClick={() => setSelectedOpt(idx)}
                  className={`w-full p-3 rounded-xl border text-xs sm:text-sm font-bold text-left transition-all ${
                    selectedOpt === idx
                      ? 'bg-[#1d4ed8] text-white border-[#1d4ed8] shadow-xs'
                      : 'bg-white border-slate-200 text-slate-800 hover:border-blue-300 hover:bg-blue-50/40'
                  } disabled:opacity-90`}
                >
                  {idx + 1}. {opt}
                </button>
              ))}
            </div>
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-xl text-xs font-bold text-center border ${
                feedback.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {!feedback ? (
            <button
              type="button"
              disabled={selectedOpt === null || dailyLeft <= 0}
              onClick={handleSubmitAnswer}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#1e3a8a] to-[#1d4ed8] hover:from-[#172554] hover:to-[#1e40af] text-white font-black text-sm shadow-md transition-all active:scale-[0.99] disabled:opacity-50"
            >
              {dailyLeft <= 0 ? 'আজকের লিমিট শেষ হয়েছে' : `উত্তর সাবমিট করুন (৳${currentQuestion.reward} রিওয়ার্ড)`}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNextQuestion}
              className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-md transition-all active:scale-[0.99]"
            >
              পরবর্তী প্রশ্ন দেখুন →
            </button>
          )}
        </section>
      )}

      {/* Bottom Info & Motivation Card */}
      <section className="bg-white rounded-[24px] p-5 border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1e3a8a] to-[#1d4ed8] text-white flex items-center justify-center text-base shadow-sm shrink-0">
            <i className="fa-solid fa-rocket"></i>
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900">কুইজ খেলুন, জ্ঞান বাড়ান, আয় করুন</h3>
            <p className="text-[11px] text-slate-500 font-medium">
              প্রতিটি সঠিক উত্তরই আপনার ওয়ালেটে টাকা যোগ করে
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3">
            <span className="w-8 h-8 rounded-lg bg-amber-400 text-white flex items-center justify-center text-sm shrink-0">
              <i className="fa-solid fa-lightbulb"></i>
            </span>
            <div>
              <h4 className="text-xs font-black text-slate-900">জ্ঞান বাড়ে</h4>
              <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">
                প্রতিদিনের কুইজে ইসলামী জ্ঞান ও চিন্তা উন্নত হয়।
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3">
            <span className="w-8 h-8 rounded-lg bg-rose-500 text-white flex items-center justify-center text-sm shrink-0">
              <i className="fa-solid fa-bullseye"></i>
            </span>
            <div>
              <h4 className="text-xs font-black text-slate-900">মনোযোগ দিন</h4>
              <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">
                প্রশ্ন ভালোভাবে পড়ে উত্তর দিন। সঠিক উত্তরেই ইনকাম।
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3">
            <span className="w-8 h-8 rounded-lg bg-emerald-500 text-white flex items-center justify-center text-sm shrink-0">
              <i className="fa-solid fa-calendar-check"></i>
            </span>
            <div>
              <h4 className="text-xs font-black text-slate-900">নিয়মিত থাকুন</h4>
              <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">
                প্রতিদিন নিজের লিমিট শেষ করার চেষ্টা করুন।
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3">
            <span className="w-8 h-8 rounded-lg bg-indigo-500 text-white flex items-center justify-center text-sm shrink-0">
              <i className="fa-solid fa-users"></i>
            </span>
            <div>
              <h4 className="text-xs font-black text-slate-900">বন্ধুদের জানান</h4>
              <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">
                ১০ দিন পর রেফার করে সাইকেল রিনিউ করুন।
              </p>
            </div>
          </div>
        </div>

        <p className="text-center text-xs font-extrabold text-[#1d4ed8] pt-1">
          “ছোট ছোট সঠিক পদক্ষেপই বড় সাফল্যের পথ।”
        </p>
      </section>

      {/* Quiz History Modal */}
      {showHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <i className="fa-solid fa-clock-rotate-left text-[#1d4ed8]"></i>
                <span>কুইজ হিস্ট্রি</span>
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

            <div className="p-5 space-y-2.5 max-h-[60vh] overflow-y-auto">
              {history.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <i className="fa-solid fa-circle-question text-3xl text-slate-300"></i>
                  <p className="text-xs font-bold text-slate-500">
                    এখনো কোনো কুইজ সম্পন্ন করা হয়নি।
                  </p>
                </div>
              ) : (
                history.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="block text-xs font-extrabold text-slate-900 leading-snug">
                        {item.question}
                      </span>
                      <span className="block text-[11px] text-slate-500 mt-0.5">
                        উত্তর: {item.selected}
                      </span>
                      <span className="block text-[10px] text-slate-400 mt-0.5">
                        {new Date(item.created_at).toLocaleString('bn-BD')}
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                        item.is_correct
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {item.is_correct ? `+৳${item.reward.toFixed(2)}` : 'ভুল'}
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
