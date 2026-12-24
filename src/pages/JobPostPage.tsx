import React, { useState } from 'react';
import { store } from '../lib/store';

export const JobPostPage: React.FC = () => {
  const user = store.getCurrentUser();
  const [title, setTitle] = useState('');
  const [link, setLink] = useState('');
  const [limit, setLimit] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [photoName, setPhotoName] = useState<string>('');
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const parsedLimit = Math.max(0, Math.floor(Number(limit) || 0));
  const parsedAmount = Math.max(0, Number(amount) || 0);
  const subtotal = parsedLimit * parsedAmount;
  const serviceCharge = subtotal * 0.1;
  const totalCost = subtotal + serviceCharge;

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setFeedback({ text: 'ছবির সাইজ ২ MB এর কম হতে হবে।', ok: false });
      return;
    }
    setPhotoName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      window.location.href = '/login.html';
      return;
    }
    if (!photoUrl) {
      setFeedback({ text: 'অনুগ্রহ করে একটি কাজের ছবি নির্বাচন করুন।', ok: false });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    const res = store.submitJobPost(user.id, {
      title,
      link,
      limit: parsedLimit,
      amount: parsedAmount,
      photo_url: photoUrl,
      description,
    });

    setSubmitting(false);
    setFeedback({ text: res.message, ok: res.success });
    if (res.success) {
      setTitle('');
      setLink('');
      setLimit('');
      setAmount('');
      setDescription('');
      setPhotoUrl('');
      setPhotoName('');
    }
  };

  return (
    <div className="max-w-5xl mx-auto pb-8">
      <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] gap-5 items-start">
        {/* Left Workspace Card */}
        <aside className="relative overflow-hidden rounded-2xl p-5 sm:p-6 text-white bg-gradient-to-br from-[#0f2966] via-[#1e3a8a] to-[#1d4ed8] shadow-lg border border-white/10">
          {/* Subtle grid texture */}
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(90deg, rgba(255,255,255,0.18) 1px, transparent 1px), linear-gradient(rgba(255,255,255,0.14) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />

          <div className="relative z-10 space-y-4">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/15 border border-white/15 text-[11px] font-extrabold">
              <i className="fa-solid fa-bullseye"></i>
              <span>Micro Task Workspace</span>
            </span>

            <div>
              <h1 className="text-2xl sm:text-[28px] font-black leading-tight">
                নতুন কাজ পোস্ট করুন
              </h1>
              <p className="text-xs text-blue-100 leading-relaxed mt-2">
                আপনার অফার যুক্ত করুন, তারপর অ্যাডমিন রিভিউ শেষে কাজটি লাইভ হবে।
              </p>
            </div>

            <div className="p-4 rounded-xl bg-white/12 border border-white/15">
              <span className="block text-[10px] font-extrabold tracking-wider uppercase text-blue-200">
                Review Flow
              </span>
              <span className="block text-sm font-black leading-snug mt-1.5">
                সাবমিটের পর পোস্টটি pending review-এ যাবে।
              </span>
            </div>

            <a
              href="/job-post-history.html"
              className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 transition-all active:scale-[0.99]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-11 h-11 rounded-xl bg-white text-[#1e3a8a] flex items-center justify-center text-base shadow-sm shrink-0">
                  <i className="fa-solid fa-clock-rotate-left"></i>
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-black text-white truncate">জব ইতিহাস দেখুন</h2>
                  <p className="text-[11px] text-blue-100 truncate">পোস্ট করা সকল কাজ</p>
                </div>
              </div>
              <span className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <i className="fa-solid fa-arrow-right text-xs"></i>
              </span>
            </a>
          </div>
        </aside>

        {/* Right Submission Form Section */}
        <section className="space-y-4">
          {/* Feedback Alert */}
          {feedback && (
            <div
              className={`rounded-xl p-4 bg-white border border-slate-200 shadow-xs border-l-4 text-xs sm:text-sm font-bold flex items-center justify-between gap-3 ${
                feedback.ok ? 'border-l-emerald-600 text-emerald-800' : 'border-l-rose-600 text-rose-700'
              }`}
            >
              <span className="flex items-center gap-2">
                <i className={`fa-solid ${feedback.ok ? 'fa-circle-check' : 'fa-circle-exclamation'}`}></i>
                {feedback.text}
              </span>
              {feedback.ok && (
                <a
                  href="/job-post-history.html"
                  className="text-xs font-extrabold text-[#1d4ed8] underline shrink-0"
                >
                  ইতিহাস দেখুন
                </a>
              )}
            </div>
          )}

          {/* Form Sheet */}
          <div className="relative overflow-hidden bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
            {/* Top accent bar */}
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#1e3a8a] via-[#1d4ed8] to-[#3b82f6]" />

            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900">জব সাবমিশন ফর্ম</h2>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  শিরোনাম, লিংক, পরিমাণ, মূল্য, ছবি এবং বিবরণ পূরণ করে পোস্ট সাবমিট করুন।
                </p>
              </div>
              <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-gradient-to-br from-[#1e3a8a] to-[#1d4ed8] text-white flex items-center justify-center text-lg shadow-md shrink-0">
                <i className="fa-solid fa-briefcase"></i>
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-5">
              {/* Title */}
              <div className="space-y-1.5">
                <label htmlFor="jp-title" className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-slate-900">
                  <i className="fa-solid fa-heading text-[#1d4ed8]"></i>
                  <span>কাজের শিরোনাম</span>
                </label>
                <input
                  id="jp-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  placeholder="যেমন: ইউটিউব চ্যানেল সাবস্ক্রাইব করুন"
                  className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#1d4ed8] focus:ring-4 focus:ring-blue-100 outline-none text-sm text-slate-900 transition-all"
                />
              </div>

              {/* Link */}
              <div className="space-y-1.5">
                <label htmlFor="jp-link" className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-slate-900">
                  <i className="fa-solid fa-link text-[#1d4ed8]"></i>
                  <span>কাজের লিংক</span>
                </label>
                <input
                  id="jp-link"
                  type="url"
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  required
                  placeholder="https://..."
                  className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#1d4ed8] focus:ring-4 focus:ring-blue-100 outline-none text-sm text-slate-900 transition-all"
                />
              </div>

              {/* Limit & Amount */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="jp-limit" className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-slate-900">
                    <i className="fa-solid fa-layer-group text-[#1d4ed8]"></i>
                    <span>কাজের পরিমাণ</span>
                  </label>
                  <input
                    id="jp-limit"
                    type="number"
                    min="1"
                    value={limit}
                    onChange={(e) => setLimit(e.target.value)}
                    required
                    placeholder="সংখ্যা লিখুন"
                    className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#1d4ed8] focus:ring-4 focus:ring-blue-100 outline-none text-sm text-slate-900 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="jp-amount" className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-slate-900">
                    <i className="fa-solid fa-sack-dollar text-[#1d4ed8]"></i>
                    <span>প্রতি কাজের মূল্য</span>
                  </label>
                  <input
                    id="jp-amount"
                    type="number"
                    step="0.01"
                    min="0.5"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                    placeholder="৳"
                    className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#1d4ed8] focus:ring-4 focus:ring-blue-100 outline-none text-sm text-slate-900 transition-all"
                  />
                  <p className="text-[11px] font-bold text-[#1d4ed8] flex items-center gap-1">
                    <i className="fa-solid fa-circle-info"></i>
                    <span>সার্ভিস চার্জ প্রযোজ্য (১০%)।</span>
                  </p>
                </div>
              </div>

              {/* Live Cost Estimate */}
              {subtotal > 0 && (
                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-600 font-semibold">
                    মূল খরচ: <strong className="text-slate-900">৳{subtotal.toFixed(2)}</strong> • সার্ভিস চার্জ (১০%):{' '}
                    <strong className="text-slate-900">৳{serviceCharge.toFixed(2)}</strong>
                  </span>
                  <span className="text-sm font-black text-[#1e3a8a]">
                    মোট: ৳{totalCost.toFixed(2)}
                  </span>
                </div>
              )}

              {/* Photo Upload */}
              <div className="space-y-1.5">
                <label htmlFor="jp-photo" className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-slate-900">
                  <i className="fa-solid fa-image text-[#1d4ed8]"></i>
                  <span>ছবি নির্বাচন করুন</span>
                </label>
                <div className="rounded-xl p-4 border border-dashed border-blue-300 bg-blue-50/50 space-y-2.5">
                  <input
                    id="jp-photo"
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    required={!photoUrl}
                    className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-extrabold file:bg-[#1d4ed8] file:text-white hover:file:bg-[#1e40af] file:cursor-pointer"
                  />
                  {photoUrl ? (
                    <div className="flex items-center gap-3 pt-1">
                      <img
                        src={photoUrl}
                        alt="Preview"
                        className="w-20 h-14 object-cover rounded-lg border border-blue-200 shadow-xs"
                      />
                      <div className="text-xs min-w-0">
                        <span className="block font-bold text-slate-800 truncate">{photoName || 'নির্বাচিত ছবি'}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setPhotoUrl('');
                            setPhotoName('');
                          }}
                          className="text-rose-600 font-bold text-[11px] hover:underline mt-0.5"
                        >
                          ছবি সরিয়ে ফেলুন
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] font-semibold text-slate-500">
                      সর্বোচ্চ স্পষ্ট রেজোলিউশনের ছবি দিন (সর্বোচ্চ ২ MB)।
                    </p>
                  )}
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label htmlFor="jp-desc" className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-slate-900">
                  <i className="fa-solid fa-file-lines text-[#1d4ed8]"></i>
                  <span>কাজের বিবরণ</span>
                </label>
                <textarea
                  id="jp-desc"
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  placeholder="কাজটি কিভাবে সম্পন্ন করতে হবে এবং কী প্রমাণ জমা দিতে হবে তা স্পষ্টভাবে লিখুন..."
                  className="w-full p-4 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#1d4ed8] focus:ring-4 focus:ring-blue-100 outline-none text-sm text-slate-900 leading-relaxed resize-y transition-all"
                />
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-13 rounded-xl bg-gradient-to-r from-[#1e3a8a] to-[#1d4ed8] hover:from-[#172554] hover:to-[#1e40af] text-white font-black text-sm shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-60"
                >
                  <i className="fa-solid fa-paper-plane"></i>
                  <span>{submitting ? 'জমা হচ্ছে...' : 'জমা দিন'}</span>
                </button>
                <p className="text-center text-xs text-slate-500 mt-2.5">
                  সাবমিটের পর রিভিউ শেষ হলে আপনার পোস্ট লাইভ হবে।
                </p>
              </div>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
};

export const JobPostHistoryPage: React.FC = () => {
  const user = store.getCurrentUser();
  const posts = user ? store.getJobPosts(user.id) : [];

  const pendingCount = posts.filter((p) => p.status === 'pending').length;
  const approvedCount = posts.filter((p) => p.status === 'approved').length;
  const rejectedCount = posts.filter((p) => p.status === 'rejected').length;

  return (
    <div className="max-w-3xl mx-auto space-y-4 pb-8">
      <div className="flex items-center justify-between gap-3">
        <a
          href="/job-post.html"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-blue-200 text-[#1d4ed8] hover:bg-blue-50 font-bold text-xs sm:text-sm shadow-2xs transition-all"
        >
          <i className="fa-solid fa-arrow-left text-xs"></i>
          <span>নতুন কাজ পোস্ট</span>
        </a>
        <h1 className="text-base font-black text-slate-900">জব পোস্ট ইতিহাস</h1>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-white rounded-2xl p-3 border border-slate-200 text-center">
          <span className="block text-[11px] font-bold text-amber-700">পেন্ডিং</span>
          <span className="block text-lg font-black text-slate-900">{pendingCount}</span>
        </div>
        <div className="bg-white rounded-2xl p-3 border border-slate-200 text-center">
          <span className="block text-[11px] font-bold text-emerald-700">লাইভ / অনুমোদিত</span>
          <span className="block text-lg font-black text-slate-900">{approvedCount}</span>
        </div>
        <div className="bg-white rounded-2xl p-3 border border-slate-200 text-center">
          <span className="block text-[11px] font-bold text-rose-700">বাতিল</span>
          <span className="block text-lg font-black text-slate-900">{rejectedCount}</span>
        </div>
      </div>

      {/* List */}
      {posts.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 border border-slate-200 text-center space-y-2 shadow-2xs">
          <i className="fa-solid fa-briefcase text-3xl text-slate-300"></i>
          <p className="text-xs font-bold text-slate-500">আপনি এখনো কোনো কাজ পোস্ট করেননি।</p>
          <a
            href="/job-post.html"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1d4ed8] text-white font-bold text-xs mt-2"
          >
            <i className="fa-solid fa-plus"></i>
            <span>প্রথম কাজ পোস্ট করুন</span>
          </a>
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <div
              key={post.id}
              className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex flex-col sm:flex-row gap-3.5"
            >
              {post.photo_url ? (
                <img
                  src={post.photo_url}
                  alt={post.title}
                  className="w-full sm:w-28 h-28 sm:h-24 object-cover rounded-xl border border-slate-200 shrink-0"
                />
              ) : (
                <div className="w-full sm:w-28 h-24 rounded-xl bg-blue-50 text-[#1d4ed8] flex items-center justify-center text-2xl shrink-0">
                  <i className="fa-solid fa-briefcase"></i>
                </div>
              )}

              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-black text-slate-900 leading-snug">{post.title}</h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                      post.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : post.status === 'rejected'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {post.status === 'approved'
                      ? 'লাইভ / অনুমোদিত'
                      : post.status === 'rejected'
                      ? 'বাতিল'
                      : 'পেন্ডিং রিভিউ'}
                  </span>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2">{post.description}</p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-bold text-slate-700 pt-1">
                  <span>পরিমাণ: {post.limit}টি</span>
                  <span>প্রতি কাজ: ৳{post.amount.toFixed(2)}</span>
                  <span className="text-[#1d4ed8]">মোট: ৳{post.total_cost.toFixed(2)}</span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                  <span>{new Date(post.created_at).toLocaleString('bn-BD')}</span>
                  <a
                    href={post.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#1d4ed8] font-bold hover:underline truncate max-w-[200px]"
                  >
                    {post.link}
                  </a>
                </div>

                {post.rejection_reason && (
                  <p className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5 mt-1">
                    কারণ: {post.rejection_reason}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
