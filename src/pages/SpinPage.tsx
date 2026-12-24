import React, { useState, useRef } from 'react';
import confetti from 'canvas-confetti';
import { AuthGuard } from '../components/layout/AuthGuard';
import { store } from '../lib/store';
import { SPIN_PACKAGES } from '../lib/initialData';
import { SpinPackage } from '../types/database';

const WHEEL_SEGMENTS = [
  { label: '৫ টাকা', prize: 5, color: '#e11d48', text: '#ffffff' },
  { label: '১০ টাকা', prize: 10, color: '#7e22ce', text: '#ffffff' },
  { label: '৪০ টাকা', prize: 40, color: '#f97316', text: '#ffffff' },
  { label: '১০০ টাকা', prize: 100, color: '#1d4ed8', text: '#ffffff' },
  { label: '৩০০ টাকা', prize: 300, color: '#16a34a', text: '#ffffff' },
  { label: '০ টাকা', prize: 0, color: '#db2777', text: '#ffffff' },
  { label: '৪০০ টাকা', prize: 400, color: '#0284c7', text: '#ffffff' },
  { label: '৩০ টাকা', prize: 30, color: '#1e40af', text: '#ffffff' },
  { label: '৭৫ টাকা', prize: 75, color: '#0369a1', text: '#ffffff' },
  { label: '২০ টাকা', prize: 20, color: '#0ea5e9', text: '#ffffff' },
  { label: '৫০০ টাকা', prize: 500, color: '#047857', text: '#ffffff' },
  { label: '৫৫ টাকা', prize: 55, color: '#6366f1', text: '#ffffff' },
];

const SEGMENT_COUNT = WHEEL_SEGMENTS.length;
const SLICE_DEG = 360 / SEGMENT_COUNT;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export const SpinPage: React.FC = () => {
  const user = store.getCurrentUser();
  const settings = store.getSettings();
  const wallet = user ? store.getWallet(user.id) : null;

  const availableSpins = user ? store.getAvailableSpins(user.id) : 0;
  const history = user ? store.getSpinHistory(user.id) : [];
  const pendingRequests = user
    ? store.getSpinPurchaseRequests(user.id).filter((r) => r.status === 'pending')
    : [];

  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [showNoSpinModal, setShowNoSpinModal] = useState(false);
  const [showPackagesModal, setShowPackagesModal] = useState(false);
  const [selectedPkg, setSelectedPkg] = useState<SpinPackage | null>(null);
  const [payMode, setPayMode] = useState<'wallet' | 'manual'>('wallet');
  const [manualMethod, setManualMethod] = useState<'bkash' | 'nagad' | 'rocket'>('bkash');
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [pkgFeedback, setPkgFeedback] = useState<{ success: boolean; message: string } | null>(null);
  const [resultModal, setResultModal] = useState<{ prize: number; message: string } | null>(null);

  const currentRotRef = useRef(0);

  const handleSpinClick = () => {
    if (!user || spinning) return;
    if (availableSpins <= 0) {
      setShowNoSpinModal(true);
      return;
    }

    const res = store.performPaidSpin(user.id);
    if (!res.success || res.segmentIndex === undefined) {
      setShowNoSpinModal(true);
      return;
    }

    setSpinning(true);
    const targetCenterAngle = res.segmentIndex * SLICE_DEG + SLICE_DEG / 2;
    const currentNormalized = ((currentRotRef.current % 360) + 360) % 360;
    const desiredMod = (360 - targetCenterAngle) % 360;
    const delta = (desiredMod - currentNormalized + 360) % 360;
    const nextRotation = currentRotRef.current + 360 * 6 + delta;

    currentRotRef.current = nextRotation;
    setRotation(nextRotation);

    setTimeout(() => {
      setSpinning(false);
      setResultModal({
        prize: res.prize || 0,
        message: res.message,
      });
      if ((res.prize || 0) > 0) {
        confetti({
          particleCount: 95,
          spread: 80,
          origin: { y: 0.55 },
        });
      }
    }, 4600);
  };

  const openPackages = () => {
    setShowNoSpinModal(false);
    setSelectedPkg(null);
    setPkgFeedback(null);
    setShowPackagesModal(true);
  };

  const handleSelectPackage = (pkg: SpinPackage) => {
    setSelectedPkg(pkg);
    setPkgFeedback(null);
    setSenderNumber('');
    setTrxId('');
    setPayMode((wallet?.available_balance || 0) >= pkg.price ? 'wallet' : 'manual');
  };

  const handleCopyNumber = (num: string, key: string) => {
    const clean = num.split(' ')[0];
    navigator.clipboard.writeText(clean).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    });
  };

  const handleConfirmWalletBuy = () => {
    if (!user || !selectedPkg) return;
    const res = store.buySpinPackageFromWallet(user.id, selectedPkg.id);
    setPkgFeedback(res);
    if (res.success) {
      confetti({ particleCount: 55, spread: 60, origin: { y: 0.6 } });
      setTimeout(() => {
        setShowPackagesModal(false);
        setSelectedPkg(null);
      }, 1200);
    }
  };

  const handleSubmitManualBuy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedPkg) return;
    const res = store.submitSpinPurchaseRequest(
      user.id,
      selectedPkg.id,
      manualMethod,
      senderNumber,
      trxId
    );
    setPkgFeedback(res);
    if (res.success) {
      setSenderNumber('');
      setTrxId('');
    }
  };

  const rimBulbs = Array.from({ length: 36 }, (_, i) => {
    const p = polarToCartesian(160, 160, 147, (i * 360) / 36);
    return { x: p.x, y: p.y, i };
  });

  return (
    <AuthGuard>
      <div className="max-w-2xl mx-auto space-y-4 pb-8">
        {/* Back Header */}
        <div className="flex items-center gap-3 px-1">
          <a
            href="/dashboard.html"
            className="w-10 h-10 rounded-full bg-white border border-slate-200 shadow-2xs text-slate-800 hover:bg-blue-50 hover:text-[#1d4ed8] flex items-center justify-center transition-colors"
            aria-label="ফিরে যান"
          >
            <i className="fa-solid fa-arrow-left text-sm"></i>
          </a>
          <h1 className="text-base sm:text-lg font-extrabold text-slate-900">Spin &amp; Earn</h1>
        </div>

        {/* Rules Card */}
        <div className="bg-white rounded-[24px] p-5 border border-slate-200 border-l-4 border-l-[#1d4ed8] shadow-sm text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-[#1d4ed8] flex items-center justify-center text-xl mx-auto">
            <i className="fa-solid fa-gift"></i>
          </div>
          <h2 className="text-base font-extrabold text-slate-900">স্পিন নিয়মাবলী</h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            স্পিন ঘুরিয়ে আপনি <strong className="text-[#1d4ed8]">5 টাকা থেকে 500 টাকা</strong> পর্যন্ত জিততে পারেন।
            <br />
            জেতা টাকা সাথে সাথে আপনার <strong className="text-emerald-700">Main Wallet</strong>-এ যোগ হয়ে যাবে!
          </p>
        </div>

        {/* Wheel Card */}
        <div className="bg-white rounded-[28px] p-5 sm:p-7 border border-slate-200 shadow-sm flex flex-col items-center gap-6">
          <div className="relative w-[285px] h-[285px] sm:w-[330px] sm:h-[330px] flex items-center justify-center">
            {/* Top Pointer */}
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 drop-shadow-md">
              <svg width="38" height="36" viewBox="0 0 38 36">
                <polygon
                  points="19,35 2,3 36,3"
                  fill="#facc15"
                  stroke="#92400e"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* Spinning SVG Wheel */}
            <div
              className="w-full h-full rounded-full drop-shadow-[0_14px_26px_rgba(30,58,138,0.28)]"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? 'transform 4.5s cubic-bezier(0.14, 0.85, 0.16, 1)' : 'none',
              }}
            >
              <svg viewBox="0 0 320 320" className="w-full h-full">
                <defs>
                  <radialGradient id="spinRimGrad" cx="50%" cy="50%" r="50%">
                    <stop offset="88%" stopColor="#0f172a" />
                    <stop offset="94%" stopColor="#fbbf24" />
                    <stop offset="100%" stopColor="#f59e0b" />
                  </radialGradient>
                  <radialGradient id="spinHubGrad" cx="35%" cy="35%" r="65%">
                    <stop offset="0%" stopColor="#fef08a" />
                    <stop offset="55%" stopColor="#facc15" />
                    <stop offset="100%" stopColor="#ca8a04" />
                  </radialGradient>
                </defs>

                {/* Outer Rim */}
                <circle cx="160" cy="160" r="158" fill="#0f172a" stroke="#f59e0b" strokeWidth="5" />
                <circle cx="160" cy="160" r="138" fill="#1e293b" stroke="#facc15" strokeWidth="3" />

                {/* Bulb lights */}
                {rimBulbs.map((b) => (
                  <circle
                    key={b.i}
                    cx={b.x}
                    cy={b.y}
                    r={b.i % 2 === 0 ? 3.5 : 2.6}
                    fill={b.i % 2 === 0 ? '#ffffff' : '#fef08a'}
                    opacity={spinning ? 1 : 0.92}
                  />
                ))}

                {/* 12 Colored Slices */}
                {WHEEL_SEGMENTS.map((seg, i) => {
                  const start = i * SLICE_DEG;
                  const end = start + SLICE_DEG;
                  const mid = start + SLICE_DEG / 2;
                  const labelPos = polarToCartesian(160, 160, 92, mid);
                  const coinPos = polarToCartesian(160, 160, 48, mid);

                  return (
                    <g key={i}>
                      <path
                        d={describeSlice(160, 160, 134, start, end)}
                        fill={seg.color}
                        stroke="#facc15"
                        strokeWidth="2.2"
                      />
                      {/* Text label aligned radially */}
                      <text
                        x={labelPos.x}
                        y={labelPos.y}
                        fill={seg.text}
                        fontSize="12"
                        fontWeight="800"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${mid - 90}, ${labelPos.x}, ${labelPos.y})`}
                        style={{ textShadow: '0 1px 2px rgba(0,0,0,0.45)' }}
                      >
                        {seg.label}
                      </text>
                      {/* Small inner gold coin icon */}
                      <circle
                        cx={coinPos.x}
                        cy={coinPos.y}
                        r="11"
                        fill="#fbbf24"
                        stroke="#78350f"
                        strokeWidth="1.5"
                      />
                      <text
                        x={coinPos.x}
                        y={coinPos.y + 0.5}
                        fill="#78350f"
                        fontSize="10"
                        fontWeight="900"
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        ৳
                      </text>
                    </g>
                  );
                })}

                {/* Center Gold Hub */}
                <circle cx="160" cy="160" r="30" fill="#fef3c7" stroke="#b45309" strokeWidth="3" />
                <circle cx="160" cy="160" r="23" fill="url(#spinHubGrad)" stroke="#ca8a04" strokeWidth="2" />
              </svg>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSpinClick}
            disabled={spinning}
            className="w-full max-w-md py-3.5 px-6 rounded-full bg-gradient-to-r from-[#1d4ed8] via-[#1e3a8a] to-indigo-900 hover:brightness-110 text-white font-black text-sm sm:text-base tracking-wide shadow-[0_12px_26px_rgba(30,58,138,0.3)] transition-all active:scale-95 disabled:opacity-60 flex items-center justify-center gap-2.5"
          >
            <i className={`fa-solid ${spinning ? 'fa-spinner fa-spin' : 'fa-circle-play'}`}></i>
            <span>{spinning ? 'স্পিন ঘুরছে...' : 'SPIN & WIN'}</span>
          </button>
        </div>

        {/* Available Spins Card */}
        <div className="bg-white rounded-[24px] p-6 border border-slate-200 shadow-sm text-center space-y-4">
          <h3 className="text-sm font-extrabold text-slate-800">আপনার এভেইলেবল স্পিন</h3>

          <div className="w-24 h-24 rounded-2xl bg-slate-50 border border-slate-200 shadow-inner mx-auto flex items-center justify-center">
            <span className="text-5xl font-black text-[#1d4ed8] leading-none">{availableSpins}</span>
          </div>

          <button
            type="button"
            onClick={openPackages}
            className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs sm:text-sm shadow-md transition-all active:scale-95"
          >
            <i className="fa-solid fa-cart-shopping"></i>
            <span>আরও স্পিন কিনুন</span>
          </button>
        </div>

        {/* Pending Spin Purchase Requests (if any) */}
        {pendingRequests.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
            <div className="text-xs font-extrabold text-amber-900 flex items-center gap-2">
              <i className="fa-solid fa-hourglass-half text-amber-600"></i>
              <span>আপনার পেন্ডিং স্পিন প্যাকেজ রিকোয়েস্ট ({pendingRequests.length})</span>
            </div>
            {pendingRequests.map((req) => (
              <div
                key={req.id}
                className="flex items-center justify-between text-xs bg-white/80 rounded-xl px-3 py-2 border border-amber-100"
              >
                <div>
                  <strong className="text-slate-900">{req.package_name}</strong>
                  <span className="text-slate-500 ml-1.5">({req.spins}টি স্পিন • ৳{req.price})</span>
                </div>
                <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                  পেন্ডিং
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Spin History Section */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center gap-2 px-1">
            <i className="fa-solid fa-clock-rotate-left text-[#1d4ed8]"></i>
            <h3 className="text-sm font-extrabold text-slate-900">আপনার স্পিন হিস্ট্রি</h3>
          </div>

          {history.length === 0 ? (
            <div className="bg-white rounded-[24px] p-10 border border-slate-200 shadow-2xs text-center space-y-2.5">
              <i className="fa-solid fa-box-open text-4xl text-slate-300"></i>
              <p className="text-xs sm:text-sm font-medium text-slate-500">
                আপনি এখনো কোনো স্পিন করেননি।
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-[24px] border border-slate-200 shadow-2xs divide-y divide-slate-100 overflow-hidden">
              {history.map((item) => {
                const dateStr = new Date(item.created_at).toLocaleDateString('bn-BD', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <div key={item.id} className="px-4 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm ${
                          item.prize_amount > 0
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        <i className={`fa-solid ${item.prize_amount > 0 ? 'fa-trophy' : 'fa-rotate'}`}></i>
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">{item.label}</div>
                        <div className="text-[11px] text-slate-400">{dateStr}</div>
                      </div>
                    </div>
                    <span
                      className={`text-sm font-extrabold ${
                        item.prize_amount > 0 ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                    >
                      +৳{item.prize_amount.toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* MODAL 1: No Spins Warning Modal (Screenshot 3) */}
        {showNoSpinModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="bg-white rounded-[28px] max-w-sm w-full p-6 text-center shadow-2xl border border-slate-200 space-y-4">
              <div className="w-16 h-16 rounded-full bg-amber-50 border border-amber-200 text-amber-500 flex items-center justify-center text-2xl mx-auto">
                <i className="fa-solid fa-triangle-exclamation"></i>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-xl font-black text-slate-900">স্পিন নেই!</h3>
                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                  আপনার কোনো স্পিন বাকি নেই। স্পিন করতে দয়া করে প্যাকেজ কিনে স্পিন নিন।
                </p>
              </div>
              <div className="flex items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={openPackages}
                  className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#1d4ed8] to-[#1e3a8a] hover:brightness-110 text-white font-bold text-xs shadow-md flex items-center gap-2 active:scale-95 transition-transform"
                >
                  <i className="fa-solid fa-cart-shopping"></i>
                  <span>স্পিন প্যাকেজ কিনুন</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowNoSpinModal(false)}
                  className="px-5 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
                >
                  বাতিল
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL 2: Spin Packages Modal (Screenshot 4) */}
        {showPackagesModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/65 backdrop-blur-xs">
            <div className="bg-white rounded-[28px] max-w-4xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-5 relative">
              <button
                type="button"
                onClick={() => {
                  setShowPackagesModal(false);
                  setSelectedPkg(null);
                }}
                aria-label="বন্ধ করুন"
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"
              >
                <i className="fa-solid fa-xmark"></i>
              </button>

              <div className="text-center pr-6">
                <h3 className="text-base sm:text-lg font-black text-slate-900 inline-flex items-center gap-2">
                  <i className="fa-solid fa-cart-shopping text-[#1d4ed8]"></i>
                  <span>{selectedPkg ? `${selectedPkg.name} – পেমেন্ট` : 'স্পিন প্যাকেজ সিলেক্ট করুন'}</span>
                </h3>
              </div>

              {!selectedPkg ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                  {SPIN_PACKAGES.map((pkg) => (
                    <div
                      key={pkg.id}
                      className="relative bg-white rounded-2xl border border-slate-200 hover:border-blue-300 shadow-2xs p-5 text-center flex flex-col justify-between gap-3 transition-all"
                    >
                      <span className="absolute -top-2.5 right-3 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#1d4ed8] to-[#1e3a8a] text-white text-[10px] font-extrabold shadow-sm">
                        {pkg.badge}
                      </span>

                      <div className="space-y-1.5 pt-1">
                        <div className="text-xs font-extrabold text-slate-700">{pkg.name}</div>
                        <div className="text-sm font-bold text-slate-800">
                          <span className="text-2xl font-black text-[#1d4ed8] mr-1">{pkg.spins}</span>
                          টি স্পিন
                        </div>
                        <div className="text-lg font-black text-slate-900">
                          ৳{pkg.price} <span className="text-xs font-bold text-slate-500">BDT</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSelectPackage(pkg)}
                        className="w-full py-2.5 px-4 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 transition-all active:scale-95"
                      >
                        <i className="fa-solid fa-credit-card"></i>
                        <span>পেমেন্ট করুন</span>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="max-w-md mx-auto space-y-4">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPkg(null);
                      setPkgFeedback(null);
                    }}
                    className="text-xs font-bold text-[#1d4ed8] hover:underline flex items-center gap-1"
                  >
                    <i className="fa-solid fa-arrow-left"></i>
                    <span>অন্য প্যাকেজ দেখুন</span>
                  </button>

                  <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-extrabold text-slate-900">{selectedPkg.name}</div>
                      <div className="text-slate-600 mt-0.5">{selectedPkg.spins} টি স্পিন</div>
                    </div>
                    <div className="text-lg font-black text-[#1e3a8a]">৳{selectedPkg.price}</div>
                  </div>

                  {/* Mode Switcher */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPayMode('wallet');
                        setPkgFeedback(null);
                      }}
                      className={`py-2.5 rounded-xl text-xs font-bold border transition-all ${
                        payMode === 'wallet'
                          ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      ওয়ালেট ব্যালেন্স
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPayMode('manual');
                        setPkgFeedback(null);
                      }}
                      className={`py-2.5 rounded-xl text-xs font-bold border transition-all ${
                        payMode === 'manual'
                          ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      bKash / Nagad / Rocket
                    </button>
                  </div>

                  {pkgFeedback && (
                    <div
                      className={`p-3 rounded-xl text-xs font-bold text-center border ${
                        pkgFeedback.success
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {pkgFeedback.message}
                    </div>
                  )}

                  {payMode === 'wallet' ? (
                    <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-600">আপনার বর্তমান ব্যালেন্স:</span>
                        <strong className="text-[#1e3a8a]">৳{(wallet?.available_balance || 0).toFixed(2)}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">প্যাকেজ মূল্য:</span>
                        <strong className="text-slate-900">৳{selectedPkg.price.toFixed(2)}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={handleConfirmWalletBuy}
                        className="w-full py-3 rounded-xl bg-gradient-to-r from-[#1d4ed8] to-[#1e3a8a] text-white font-black text-xs shadow-md active:scale-95 transition-transform"
                      >
                        এখনই কনফার্ম করুন ({selectedPkg.spins}টি স্পিন)
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitManualBuy} className="space-y-3">
                      <div className="grid grid-cols-3 gap-2">
                        {(['bkash', 'nagad', 'rocket'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setManualMethod(m)}
                            className={`py-2 rounded-xl border text-xs font-bold uppercase ${
                              manualMethod === m
                                ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                                : 'bg-slate-50 text-slate-700 border-slate-200'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>

                      <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between text-xs">
                        <div>
                          <span className="text-[10px] font-bold text-slate-500 uppercase block">
                            {manualMethod} নাম্বারে ৳{selectedPkg.price} Send Money করুন:
                          </span>
                          <span className="font-mono font-bold text-slate-900">
                            {settings.payment_numbers[manualMethod]}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyNumber(settings.payment_numbers[manualMethod], manualMethod)
                          }
                          className="px-3 py-1.5 rounded-lg bg-[#1d4ed8] text-white text-[11px] font-bold"
                        >
                          {copiedKey === manualMethod ? 'কপি ✓' : 'কপি'}
                        </button>
                      </div>

                      <input
                        type="tel"
                        placeholder="Sender Number (01XXXXXXXXX)"
                        value={senderNumber}
                        onChange={(e) => setSenderNumber(e.target.value)}
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs outline-none focus:border-[#1d4ed8]"
                      />
                      <input
                        type="text"
                        placeholder="Transaction ID (TrxID)"
                        value={trxId}
                        onChange={(e) => setTrxId(e.target.value)}
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono uppercase outline-none focus:border-[#1d4ed8]"
                      />

                      <button
                        type="submit"
                        className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md active:scale-95 transition-transform"
                      >
                        পেমেন্ট তথ্য জমা দিন (৳{selectedPkg.price})
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODAL 3: Spin Win Result Modal */}
        {resultModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="bg-white rounded-[28px] max-w-sm w-full p-6 text-center shadow-2xl border border-slate-200 space-y-4">
              <div
                className={`w-16 h-16 rounded-full flex items-center justify-center text-3xl mx-auto ${
                  resultModal.prize > 0
                    ? 'bg-emerald-100 text-emerald-600'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                <i className={`fa-solid ${resultModal.prize > 0 ? 'fa-trophy' : 'fa-face-smile'}`}></i>
              </div>
              <div className="space-y-1">
                <h3 className="text-xl font-black text-slate-900">
                  {resultModal.prize > 0 ? `অভিনন্দন! ৳${resultModal.prize}` : '৳০ টাকা'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600">{resultModal.message}</p>
              </div>
              <button
                type="button"
                onClick={() => setResultModal(null)}
                className="w-full py-3 rounded-full bg-gradient-to-r from-[#1d4ed8] to-[#1e3a8a] text-white font-extrabold text-xs shadow-md"
              >
                ঠিক আছে
              </button>
            </div>
          </div>
        )}
      </div>
    </AuthGuard>
  );
};
