import React, { useState, useEffect, useRef } from 'react';
import { store } from '../../lib/store';
import {
  UserProfile,
  Task,
  TaskSubmission,
  WithdrawalRequest,
  WalletTransaction,
  Banner,
  Notice,
  SiteSettings
} from '../../types/database';
import {
  supabase,
  testSupabaseConnection,
  DEFAULT_SUPABASE_URL,
  DEFAULT_SUPABASE_ANON_KEY
} from '../../lib/supabaseClient';
import {
  registerAdminServiceWorker,
  getNotificationPermissionState,
  requestAdminNotificationPermission,
  isAdminSoundEnabled,
  setAdminSoundEnabled,
  triggerAdminAlert,
} from '../../lib/adminNotifications';
import { DEFAULT_LOGO_URL } from '../../lib/initialData';

interface AdminDashboardProps {
  onBackToApp: () => void;
  currentUser: UserProfile | null;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onBackToApp,
  currentUser,
}) => {
  const [activeTab, setActiveTab] = useState<
    'overview' | 'users' | 'verification' | 'tasks' | 'submissions' | 'job-posts' | 'gmail' | 'fb' | 'spin' | 'withdrawals' | 'transactions' | 'banners' | 'settings' | 'sql'
  >('overview');

  // Trigger re-render on store update
  const [, setTick] = useState(0);
  useEffect(() => {
    return store.subscribe(() => setTick((t) => t + 1));
  }, []);

  const users = store.getAllUsers();
  const tasks = store.getTasks();
  const submissions = store.getSubmissions();
  const gmailSubmissions = store.getGmailSubmissions();
  const fbSubmissions = store.getFbSubmissions();
  const spinRequests = store.getSpinPurchaseRequests();
  const jobPosts = store.getJobPosts();
  const withdrawals = store.getWithdrawals();
  const transactions = store.getTransactions();
  const banners = store.getBanners();
  const notice = store.getNotice();
  const settings = store.getSettings();
  const auditLogs = store.getAuditLogs();

  // Stats calculation
  const totalUsers = users.length;
  const activeUsers = users.filter((u) => !u.is_suspended).length;
  const verifiedUsers = users.filter((u) => u.is_verified === 'verified').length;
  const pendingVerifications = users.filter((u) => u.is_verified === 'pending').length;
  const pendingSubmissions = submissions.filter((s) => s.status === 'pending').length;
  const pendingGmails = gmailSubmissions.filter((g) => g.status === 'pending').length;
  const pendingFbs = fbSubmissions.filter((f) => f.status === 'pending').length;
  const pendingSpins = spinRequests.filter((r) => r.status === 'pending').length;
  const pendingJobPosts = jobPosts.filter((j) => j.status === 'pending').length;
  const pendingWithdrawals = withdrawals.filter((w) => w.status === 'pending').length;
  const totalPayouts = withdrawals
    .filter((w) => w.status === 'approved')
    .reduce((sum, w) => sum + w.amount, 0);

  // Admin Phone Notification states
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermissionState()
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isAdminSoundEnabled());
  const [liveToast, setLiveToast] = useState<{
    title: string;
    body: string;
    tab: typeof activeTab;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const prevCountsRef = useRef({
    submissions: pendingSubmissions,
    gmail: pendingGmails,
    fb: pendingFbs,
    spin: pendingSpins,
    jobPosts: pendingJobPosts,
    withdrawals: pendingWithdrawals,
    verification: pendingVerifications,
  });

  const fireAdminAlert = (title: string, body: string, tab: typeof activeTab) => {
    setLiveToast({ title, body, tab });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setLiveToast(null), 6500);
    triggerAdminAlert(title, body, '/admin/dashboard.html');
  };

  // Register SW & listen to Supabase Realtime for cross-device phone alerts
  useEffect(() => {
    registerAdminServiceWorker();
    setNotifPerm(getNotificationPermissionState());

    if (!supabase) return;

    const channel = supabase
      .channel('mahim-admin-live-alerts')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'task_submissions' },
        (payload) => {
          const row = payload.new as any;
          fireAdminAlert(
            'নতুন টাস্ক জমা পড়েছে!',
            `${row?.task_title || 'মাইক্রো জব'} (৳${Number(row?.reward_amount || 0).toFixed(2)}) রিভিউয়ের অপেক্ষায়।`,
            'submissions'
          );
          store.syncWithSupabase().catch(() => {});
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'gmail_submissions' },
        (payload) => {
          const row = payload.new as any;
          fireAdminAlert(
            'নতুন জিমেইল সেল জমা পড়েছে!',
            `${row?.gmail_address || 'নতুন জিমেইল'} যাচাইয়ের অপেক্ষায়।`,
            'gmail'
          );
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'withdrawal_requests' },
        (payload) => {
          const row = payload.new as any;
          fireAdminAlert(
            'নতুন উইথড্র রিকোয়েস্ট!',
            `${String(row?.method || '').toUpperCase()} • ৳${Number(row?.amount || 0).toFixed(2)} উত্তোলন অনুরোধ এসেছে।`,
            'withdrawals'
          );
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles' },
        (payload) => {
          const row = payload.new as any;
          const oldRow = payload.old as any;
          if (row?.is_verified === 'pending' && oldRow?.is_verified !== 'pending') {
            fireAdminAlert(
              'নতুন ভেরিফিকেশন রিকোয়েস্ট!',
              `${row?.full_name || 'একজন ইউজার'} একাউন্ট ভেরিফাইয়ের আবেদন করেছেন।`,
              'verification'
            );
            store.syncWithSupabase().catch(() => {});
          }
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Also trigger alert when local store pending counts increase (same-device testing, FB sell, Job post, Spin)
  useEffect(() => {
    const prev = prevCountsRef.current;
    if (pendingSubmissions > prev.submissions) {
      fireAdminAlert('নতুন টাস্ক জমা পড়েছে!', `মোট ${pendingSubmissions}টি টাস্ক প্রুফ পেন্ডিং আছে।`, 'submissions');
    } else if (pendingGmails > prev.gmail) {
      fireAdminAlert('নতুন জিমেইল সেল!', `মোট ${pendingGmails}টি জিমেইল পেন্ডিং আছে।`, 'gmail');
    } else if (pendingFbs > prev.fb) {
      fireAdminAlert('নতুন ফেসবুক সেল!', `মোট ${pendingFbs}টি ফেসবুক আইডি পেন্ডিং আছে।`, 'fb');
    } else if (pendingJobPosts > prev.jobPosts) {
      fireAdminAlert('নতুন জব পোস্ট!', `মোট ${pendingJobPosts}টি জব পোস্ট রিভিউয়ের অপেক্ষায়।`, 'job-posts');
    } else if (pendingSpins > prev.spin) {
      fireAdminAlert('নতুন স্পিন রিকোয়েস্ট!', `মোট ${pendingSpins}টি স্পিন প্যাকেজ অনুরোধ পেন্ডিং আছে।`, 'spin');
    } else if (pendingWithdrawals > prev.withdrawals) {
      fireAdminAlert('নতুন উইথড্র রিকোয়েস্ট!', `মোট ${pendingWithdrawals}টি উইথড্র পেন্ডিং আছে।`, 'withdrawals');
    } else if (pendingVerifications > prev.verification) {
      fireAdminAlert('নতুন ভেরিফিকেশন আবেদন!', `মোট ${pendingVerifications}টি আইডি যাচাই বাকি আছে।`, 'verification');
    }

    prevCountsRef.current = {
      submissions: pendingSubmissions,
      gmail: pendingGmails,
      fb: pendingFbs,
      spin: pendingSpins,
      jobPosts: pendingJobPosts,
      withdrawals: pendingWithdrawals,
      verification: pendingVerifications,
    };
  }, [
    pendingSubmissions,
    pendingGmails,
    pendingFbs,
    pendingSpins,
    pendingJobPosts,
    pendingWithdrawals,
    pendingVerifications,
  ]);

  const handleEnablePhoneAlerts = async () => {
    const res = await requestAdminNotificationPermission();
    setNotifPerm(res);
    if (res === 'granted') {
      fireAdminAlert(
        'এডমিন এলার্ট চালু হয়েছে!',
        'এখন থেকে ইউজার নতুন কাজ বা রিকোয়েস্ট জমা দিলেই আপনার ফোনে নোটিফিকেশন বাজবে।',
        'overview'
      );
    } else if (res === 'denied') {
      setLiveToast({
        title: 'নোটিফিকেশন ব্লক করা আছে',
        body: 'ফোনের ব্রাউজার Settings → Notifications থেকে এই সাইটের অনুমতি দিন।',
        tab: 'overview',
      });
    }
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setAdminSoundEnabled(next);
    if (next) {
      fireAdminAlert('সাউন্ড চালু হয়েছে', 'নতুন টাস্ক এলে রিং/চাইম বাজবে।', 'overview');
    }
  };

  const handleTestAlert = async () => {
    if (notifPerm === 'default') {
      const res = await requestAdminNotificationPermission();
      setNotifPerm(res);
    }
    fireAdminAlert(
      'টেস্ট এলার্ট: নতুন টাস্ক জমা পড়েছে!',
      'Mahim Earning • আপনার ফোনের সাউন্ড ও নোটিফিকেশন সঠিকভাবে কাজ করছে।',
      'submissions'
    );
  };

  // States for sub-forms
  const [searchTerm, setSearchTerm] = useState('');
  const [trxInput, setTrxInput] = useState<{ [id: string]: string }>({});
  const [rejectReason, setRejectReason] = useState<{ [id: string]: string }>({});
  const [feedbackMsg, setFeedbackMsg] = useState<{ [id: string]: string }>({});
  const [gmailRejectReason, setGmailRejectReason] = useState<{ [id: string]: string }>({});
  const [fbRejectReason, setFbRejectReason] = useState<{ [id: string]: string }>({});
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [verifyFilter, setVerifyFilter] = useState<'all' | 'verified' | 'unverified' | 'pending' | 'rejected'>('all');
  const [verifySearch, setVerifySearch] = useState('');
  const [verifyBusyId, setVerifyBusyId] = useState<string | null>(null);

  // New task form state
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCat, setNewTaskCat] = useState('সোশ্যাল');
  const [newTaskReward, setNewTaskReward] = useState('10');
  const [newTaskLink, setNewTaskLink] = useState('');
  const [newTaskProof, setNewTaskProof] = useState('কাজের স্ক্রিনশট ও আইডি দিন');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskThumb, setNewTaskThumb] = useState('');

  // Manual balance adjust state
  const [adjustUserId, setAdjustUserId] = useState('');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  // Settings form state
  const [siteForm, setSiteForm] = useState<SiteSettings>({ ...settings });

  // Logo & Banner manager state
  const [logoDraft, setLogoDraft] = useState<string>(settings.logo_url || DEFAULT_LOGO_URL);
  const [logoFeedback, setLogoFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [noticeFeedback, setNoticeFeedback] = useState<string | null>(null);

  const [newBannerTitle, setNewBannerTitle] = useState('');
  const [newBannerBadge, setNewBannerBadge] = useState('');
  const [newBannerImage, setNewBannerImage] = useState('');
  const [newBannerLink, setNewBannerLink] = useState('');
  const [bannerFeedback, setBannerFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [editBannerTitle, setEditBannerTitle] = useState('');
  const [editBannerBadge, setEditBannerBadge] = useState('');
  const [editBannerImage, setEditBannerImage] = useState('');
  const [editBannerLink, setEditBannerLink] = useState('');
  const [confirmDeleteBannerId, setConfirmDeleteBannerId] = useState<string | null>(null);

  // Quick Gmail & FB password manager state
  const [gmailPwdInput, setGmailPwdInput] = useState<string>(settings.gmail_today_password || '@first212');
  const [gmailPwdSaving, setGmailPwdSaving] = useState(false);
  const [gmailPwdFeedback, setGmailPwdFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [fbPwdInput, setFbPwdInput] = useState<string>(settings.fb_today_password || '@easybd2026');
  const [fbPwdSaving, setFbPwdSaving] = useState(false);
  const [fbPwdFeedback, setFbPwdFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setLogoDraft(settings.logo_url || DEFAULT_LOGO_URL);
  }, [settings.logo_url]);

  useEffect(() => {
    setGmailPwdInput(settings.gmail_today_password || '@first212');
  }, [settings.gmail_today_password]);

  useEffect(() => {
    setFbPwdInput(settings.fb_today_password || '@easybd2026');
  }, [settings.fb_today_password]);

  const readImageAsDataUrl = (
    file: File,
    maxMb: number,
    onLoaded: (dataUrl: string) => void,
    onError: (msg: string) => void
  ) => {
    if (!file.type.startsWith('image/')) {
      onError('অনুগ্রহ করে একটি সঠিক ইমেজ ফাইল (JPG, PNG, WEBP) সিলেক্ট করুন।');
      return;
    }
    if (file.size > maxMb * 1024 * 1024) {
      onError(`ফাইলের সাইজ সর্বোচ্চ ${maxMb}MB হতে পারবে। ছোট ইমেজ অথবা ইমেজ লিংক ব্যবহার করুন।`);
      return;
    }
    const maxWidth = maxMb <= 1.5 ? 256 : 1000;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        onError('ছবিটি লোড করা যায়নি। আবার চেষ্টা করুন।');
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const scale = img.width > maxWidth ? maxWidth / img.width : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            onLoaded(reader.result as string);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/jpeg', 0.8);
          onLoaded(compressed);
        } catch {
          onLoaded(reader.result as string);
        }
      };
      img.onerror = () => onLoaded(reader.result as string);
      img.src = reader.result;
    };
    reader.onerror = () => onError('ছবিটি পড়তে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    reader.readAsDataURL(file);
  };

  const handleSaveLogo = async () => {
    const cleanUrl = logoDraft.trim();
    if (!cleanUrl) {
      setLogoFeedback({ type: 'error', text: 'লোগোর ছবি আপলোড করুন অথবা সঠিক লিংক দিন।' });
      return;
    }
    setLogoFeedback({ type: 'success', text: 'সার্ভারে সেভ হচ্ছে...' });
    try {
      const updated = { ...settings, logo_url: cleanUrl };
      const res = await store.saveSettings(updated);
      setSiteForm((prev) => ({ ...prev, logo_url: cleanUrl }));
      if (res.synced) {
        setLogoFeedback({
          type: 'success',
          text: 'ওয়েবসাইটের লোগো সার্ভারে সেভ হয়েছে! এখন সব ইমেইল ও ডিভাইসে দেখাবে।',
        });
      } else {
        setLogoFeedback({
          type: 'error',
          text: `লোকালি সেভ হয়েছে, তবে সার্ভারে সিঙ্ক হয়নি (${res.error || 'SQL চেক করুন'})।`,
        });
      }
    } catch {
      setLogoFeedback({
        type: 'error',
        text: 'স্টোরেজ পূর্ণ হয়ে গেছে। ছোট সাইজের ছবি অথবা ইমেজ লিংক ব্যবহার করুন।',
      });
    }
  };

  const handleResetLogo = async () => {
    setLogoFeedback({ type: 'success', text: 'ডিফল্ট লোগো রিসেট হচ্ছে...' });
    try {
      const updated = { ...settings, logo_url: DEFAULT_LOGO_URL };
      const res = await store.saveSettings(updated);
      setSiteForm((prev) => ({ ...prev, logo_url: DEFAULT_LOGO_URL }));
      setLogoDraft(DEFAULT_LOGO_URL);
      if (res.synced) {
        setLogoFeedback({ type: 'success', text: 'ডিফল্ট লোগো সফলভাবে সব ডিভাইসে ফিরিয়ে আনা হয়েছে।' });
      } else {
        setLogoFeedback({ type: 'error', text: `লোকালি রিসেট হয়েছে, তবে সার্ভারে যায়নি (${res.error || 'ত্রুটি'})।` });
      }
    } catch {
      setLogoFeedback({ type: 'error', text: 'রিসেট করতে সমস্যা হয়েছে।' });
    }
  };

  const handleAddBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBannerTitle.trim() || !newBannerImage.trim()) {
      setBannerFeedback({ type: 'error', text: 'ব্যানারের শিরোনাম এবং ছবি (আপলোড বা লিংক) আবশ্যক।' });
      return;
    }
    const maxOrder = banners.reduce((m, b) => Math.max(m, b.order_index || 0), 0);
    const created: Banner = {
      id: 'b-' + Date.now(),
      title: newBannerTitle.trim(),
      badge: newBannerBadge.trim() || undefined,
      image_url: newBannerImage.trim(),
      link: newBannerLink.trim() || undefined,
      status: 'active',
      order_index: maxOrder + 1,
    };
    setBannerFeedback({ type: 'success', text: 'সার্ভারে ব্যানার সেভ হচ্ছে...' });
    try {
      const res = await store.saveBanners([...banners, created]);
      setNewBannerTitle('');
      setNewBannerBadge('');
      setNewBannerImage('');
      setNewBannerLink('');
      if (res.synced) {
        setBannerFeedback({
          type: 'success',
          text: 'নতুন ব্যানার সার্ভারে সেভ হয়েছে! এখন সব ইমেইল ও ডিভাইসে দেখাবে।',
        });
      } else {
        setBannerFeedback({
          type: 'error',
          text: `লোকালি যোগ হয়েছে, তবে সার্ভারে সিঙ্ক হয়নি (${res.error || 'SQL চেক করুন'})।`,
        });
      }
    } catch {
      setBannerFeedback({
        type: 'error',
        text: 'ব্যানার সেভ করতে পারেনি — স্টোরেজ পূর্ণ। ছোট সাইজের ছবি বা ইমেজ লিংক ব্যবহার করুন।',
      });
    }
  };

  const startEditBanner = (b: Banner) => {
    setEditingBannerId(b.id);
    setEditBannerTitle(b.title);
    setEditBannerBadge(b.badge || '');
    setEditBannerImage(b.image_url);
    setEditBannerLink(b.link || '');
    setBannerFeedback(null);
  };

  const handleSaveEditBanner = async (id: string) => {
    if (!editBannerTitle.trim() || !editBannerImage.trim()) {
      setBannerFeedback({ type: 'error', text: 'শিরোনাম ও ছবি খালি রাখা যাবে না।' });
      return;
    }
    try {
      const updated = banners.map((b) =>
        b.id === id
          ? {
              ...b,
              title: editBannerTitle.trim(),
              badge: editBannerBadge.trim() || undefined,
              image_url: editBannerImage.trim(),
              link: editBannerLink.trim() || undefined,
            }
          : b
      );
      const res = await store.saveBanners(updated);
      setEditingBannerId(null);
      if (res.synced) {
        setBannerFeedback({ type: 'success', text: 'ব্যানার আপডেট সার্ভারে সেভ হয়েছে! সব ডিভাইসে দেখাবে।' });
      } else {
        setBannerFeedback({ type: 'error', text: `লোকালি আপডেট হয়েছে, সার্ভারে হয়নি (${res.error || 'ত্রুটি'})।` });
      }
    } catch {
      setBannerFeedback({
        type: 'error',
        text: 'আপডেট সেভ করা যায়নি — ছোট সাইজের ছবি অথবা লিংক ব্যবহার করুন।',
      });
    }
  };

  const handleToggleBannerStatus = async (id: string) => {
    const updated = banners.map((b) =>
      b.id === id ? { ...b, status: (b.status === 'active' ? 'inactive' : 'active') as 'active' | 'inactive' } : b
    );
    await store.saveBanners(updated);
  };

  const handleMoveBanner = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= banners.length) return;
    const copy = [...banners];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    const reordered = copy.map((b, i) => ({ ...b, order_index: i + 1 }));
    await store.saveBanners(reordered);
  };

  const handleDeleteBanner = async (id: string) => {
    const updated = banners.filter((b) => b.id !== id).map((b, i) => ({ ...b, order_index: i + 1 }));
    const res = await store.saveBanners(updated);
    setConfirmDeleteBannerId(null);
    if (editingBannerId === id) setEditingBannerId(null);
    setBannerFeedback(
      res.synced
        ? { type: 'success', text: 'ব্যানার সব ডিভাইস থেকে মুছে ফেলা হয়েছে।' }
        : { type: 'error', text: `লোকালি মুছেছে, তবে সার্ভার থেকে হয়নি (${res.error || 'ত্রুটি'})।` }
    );
  };

  // Supabase test form
  const [sbUrl, setSbUrl] = useState(localStorage.getItem('supabase_custom_url') || DEFAULT_SUPABASE_URL);
  const [sbKey, setSbKey] = useState(localStorage.getItem('supabase_custom_key') || DEFAULT_SUPABASE_ANON_KEY);
  const [sbTestResult, setSbTestResult] = useState<string | null>(null);

  // Verification review
  const handleApproveKYC = async (userId: string) => {
    if (!currentUser) return;
    await store.processVerification(currentUser.id, userId, true, 'এডমিন কর্তৃক যাচাই ও অনুমোদন সম্পন্ন।');
  };

  const handleRejectKYC = async (userId: string) => {
    if (!currentUser) return;
    const reason = rejectReason[userId] || 'অস্পষ্ট ছবি বা অসত্য তথ্যের কারণে বাতিল।';
    await store.processVerification(currentUser.id, userId, false, reason);
  };

  const handleToggleVerifyUser = async (userId: string, makeVerified: boolean) => {
    if (!currentUser) return;
    setVerifyBusyId(userId);
    try {
      await store.setUserVerificationStatus(
        currentUser.id,
        userId,
        makeVerified ? 'verified' : 'unverified'
      );
    } finally {
      setVerifyBusyId(null);
    }
  };

  // Withdrawal processing
  const handleApproveWithdrawal = (reqId: string) => {
    if (!currentUser) return;
    const trx = trxInput[reqId] || 'TX' + Math.random().toString(36).substring(2, 9).toUpperCase();
    store.approveWithdrawal(currentUser.id, reqId, trx);
  };

  const handleRejectWithdrawal = (reqId: string) => {
    if (!currentUser) return;
    const reason = rejectReason[reqId] || 'নাম্বার ভুল বা তথ্যে গড়মিল থাকায় বাতিল। ব্যালেন্স ফেরত দেওয়া হয়েছে।';
    store.rejectWithdrawal(currentUser.id, reqId, reason);
  };

  // Submission processing
  const handleApproveSub = (subId: string) => {
    if (!currentUser) return;
    store.approveSubmission(currentUser.id, subId, 'সঠিক কাজ হয়েছে। রিওয়ার্ড প্রদান সম্পন্ন।');
  };

  const handleRejectSub = (subId: string) => {
    if (!currentUser) return;
    const fb = feedbackMsg[subId] || 'স্ক্রিনশট স্পষ্ট নয় বা নিয়ম মানা হয়নি।';
    store.rejectSubmission(currentUser.id, subId, fb);
  };

  // Gmail Marketing processing
  const handleApproveGmail = (gmId: string) => {
    if (!currentUser) return;
    store.approveGmailSubmission(currentUser.id, gmId);
  };

  const handleRejectGmail = (gmId: string) => {
    if (!currentUser) return;
    const reason = gmailRejectReason[gmId] || 'ভুল পাসওয়ার্ড বা ২-স্টেপ ভেরিফিকেশন চালু থাকায় বাতিল।';
    store.rejectGmailSubmission(currentUser.id, gmId, reason);
  };

  // Facebook Marketing processing
  const handleApproveFb = (fbId: string) => {
    if (!currentUser) return;
    store.approveFbSubmission(currentUser.id, fbId);
  };

  const handleRejectFb = (fbId: string) => {
    if (!currentUser) return;
    const reason = fbRejectReason[fbId] || 'ভুল UID, পাসওয়ার্ড বা অকার্যকর Cookies এর কারণে বাতিল।';
    store.rejectFbSubmission(currentUser.id, fbId, reason);
  };

  const copyAdminText = (text: string, key: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedField(key);
      setTimeout(() => setCopiedField(null), 1800);
    });
  };

  // Create Task
  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const newTask: Task = {
      id: 'task-' + Date.now(),
      title: newTaskTitle,
      category: newTaskCat,
      reward_amount: parseFloat(newTaskReward) || 10,
      task_link: newTaskLink,
      required_proof: newTaskProof,
      description: newTaskDesc || newTaskTitle,
      instructions: [
        'লিংকে ক্লিক করে কাজ সম্পন্ন করুন।',
        'কাজের স্পষ্ট প্রমাণ হিসেবে স্ক্রিনশট নিন।',
        'স্ক্রিনশট আপলোড করে সাবমিট করুন।'
      ],
      max_participants: 500,
      current_participants: 0,
      status: 'active',
      thumbnail_url: newTaskThumb.trim() || undefined,
      created_at: new Date().toISOString()
    };
    store.saveTasks([newTask, ...tasks]);
    setNewTaskTitle('');
    setNewTaskDesc('');
    setNewTaskLink('');
    setNewTaskThumb('');
    alert('নতুন টাস্ক সফলভাবে পাবলিশ হয়েছে!');
  };

  // Handle Manual Balance Adjust
  const handleBalanceAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !adjustUserId || !adjustAmount) return;
    const amt = parseFloat(adjustAmount);
    store.adjustUserBalance(currentUser.id, adjustUserId, amt, adjustReason || 'ম্যানুয়াল এডমিন সমন্বয়');
    setAdjustAmount('');
    setAdjustReason('');
    alert('ব্যালেন্স সমন্বয় সফল হয়েছে!');
  };

  // Save Settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await store.saveSettings(siteForm);
    if (res.synced) {
      setLogoFeedback({ type: 'success', text: 'সব সেটিংস সার্ভারে সেভ হয়েছে! সব ডিভাইসে আপডেট হবে।' });
    } else {
      setLogoFeedback({ type: 'error', text: `লোকালি সেভ হয়েছে, সার্ভারে হয়নি (${res.error || 'SQL চেক করুন'})।` });
    }
    setSbTestResult(
      res.synced
        ? 'ওয়েবসাইট সেটিংস সফলভাবে সার্ভারে সংরক্ষণ হয়েছে!'
        : `লোকালি সেভ হয়েছে, সার্ভারে সিঙ্ক হয়নি: ${res.error || 'অজানা ত্রুটি'}`
    );
  };

  // Quick Save Gmail Sell Password
  const handleSaveGmailPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = gmailPwdInput.trim();
    if (!cleaned) {
      setGmailPwdFeedback({ type: 'error', text: 'পাসওয়ার্ড খালি রাখা যাবে না।' });
      return;
    }
    setGmailPwdSaving(true);
    setGmailPwdFeedback(null);
    const updated: SiteSettings = {
      ...store.getSettings(),
      gmail_today_password: cleaned,
    };
    const res = await store.saveSettings(updated);
    setSiteForm((prev) => ({ ...prev, gmail_today_password: cleaned }));
    setGmailPwdSaving(false);
    if (res.synced) {
      setGmailPwdFeedback({
        type: 'success',
        text: `পাসওয়ার্ড "${cleaned}" সার্ভারে সেভ হয়েছে! সব ইমেইল/ডিভাইসে এখন এটাই দেখাবে।`,
      });
    } else {
      setGmailPwdFeedback({
        type: 'error',
        text: `লোকালি সেভ হয়েছে, কিন্তু সার্ভারে সিঙ্ক হয়নি (${res.error || 'SQL চেক করুন'})।`,
      });
    }
  };

  // Quick Save Facebook Sell Password
  const handleSaveFbPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = fbPwdInput.trim();
    if (!cleaned) {
      setFbPwdFeedback({ type: 'error', text: 'পাসওয়ার্ড খালি রাখা যাবে না।' });
      return;
    }
    setFbPwdSaving(true);
    setFbPwdFeedback(null);
    const updated: SiteSettings = {
      ...store.getSettings(),
      fb_today_password: cleaned,
    };
    const res = await store.saveSettings(updated);
    setSiteForm((prev) => ({ ...prev, fb_today_password: cleaned }));
    setFbPwdSaving(false);
    if (res.synced) {
      setFbPwdFeedback({
        type: 'success',
        text: `FB পাসওয়ার্ড "${cleaned}" সার্ভারে সেভ হয়েছে! সব ইমেইল/ডিভাইসে এখন এটাই দেখাবে।`,
      });
    } else {
      setFbPwdFeedback({
        type: 'error',
        text: `লোকালি সেভ হয়েছে, কিন্তু সার্ভারে সিঙ্ক হয়নি (${res.error || 'SQL চেক করুন'})।`,
      });
    }
  };

  // Test Supabase Connection
  const handleTestSupabase = async () => {
    setSbTestResult('সংযোগ পরীক্ষা করা হচ্ছে...');
    localStorage.setItem('supabase_custom_url', sbUrl);
    localStorage.setItem('supabase_custom_key', sbKey);
    const res = await testSupabaseConnection(sbUrl, sbKey);
    setSbTestResult(res.message);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col antialiased">
      {/* Admin Top Navbar */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onBackToApp}
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm"
            >
              <i className="fa-solid fa-arrow-left"></i>
              <span>ইউজার সাইটে ফিরুন</span>
            </button>
            <div className="flex items-center gap-2">
              <img
                src={settings.logo_url || DEFAULT_LOGO_URL}
                alt="Logo"
                className="w-9 h-9 object-cover rounded-full ring-2 ring-amber-400/60 drop-shadow"
              />
              <div>
                <h1 className="text-sm sm:text-base font-extrabold tracking-wide text-white">
                  EASY EARNING BD &bull; এডমিন প্যানেল
                </h1>
                <p className="text-[10px] text-amber-400 font-medium">
                  লগইন আছেন: {currentUser?.full_name || 'Admin'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {notifPerm === 'granted' ? (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold">
                <i className="fa-solid fa-bell text-[10px]"></i> এলার্ট চালু
              </span>
            ) : (
              <button
                type="button"
                onClick={handleEnablePhoneAlerts}
                className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-[11px] flex items-center gap-1.5 shadow-sm transition-all"
                title="ফোনে নোটিফিকেশন চালু করুন"
              >
                <i className="fa-solid fa-bell"></i>
                <span className="hidden sm:inline">এলার্ট চালু করুন</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleSound}
              className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs transition-all border ${
                soundEnabled
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
              title={soundEnabled ? 'সাউন্ড চালু আছে (বন্ধ করতে ক্লিক করুন)' : 'সাউন্ড বন্ধ আছে (চালু করতে ক্লিক করুন)'}
            >
              <i className={`fa-solid ${soundEnabled ? 'fa-volume-high' : 'fa-volume-xmark'}`}></i>
            </button>

            <button
              type="button"
              onClick={handleTestAlert}
              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-[11px] font-bold flex items-center gap-1 transition-all"
              title="টেস্ট নোটিফিকেশন বাজান"
            >
              <i className="fa-solid fa-bolt text-amber-400 text-[10px]"></i>
              <span className="hidden sm:inline">টেস্ট</span>
            </button>
          </div>
        </div>
      </header>

      {/* Floating Live Alert Toast */}
      {liveToast && (
        <div
          onClick={() => {
            setActiveTab(liveToast.tab);
            setLiveToast(null);
          }}
          className="fixed top-20 right-4 z-50 max-w-sm w-[calc(100%-2rem)] bg-slate-900 text-white border border-amber-400/50 rounded-2xl p-4 shadow-2xl cursor-pointer flex items-start gap-3 animate-bounce"
        >
          <span className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center text-base shrink-0">
            <i className="fa-solid fa-bell"></i>
          </span>
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-black text-amber-300">{liveToast.title}</h4>
            <p className="text-[11px] text-slate-200 mt-0.5 leading-snug">{liveToast.body}</p>
            <span className="inline-block text-[10px] font-bold text-emerald-400 mt-1">
              দেখতে এখানে ক্লিক করুন →
            </span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLiveToast(null);
            }}
            className="text-slate-400 hover:text-white text-xs"
            aria-label="Close"
          >
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>
      )}

      {/* Admin Content Area */}
      <div className="max-w-7xl mx-auto px-4 py-6 flex-1 w-full flex flex-col md:flex-row gap-6">
        {/* Sidebar Nav */}
        <aside className="w-full md:w-64 bg-white rounded-2xl p-3 shadow-sm border border-slate-200 shrink-0 h-fit space-y-1">
          {[
            { id: 'overview', label: 'ওভারভিউ ড্যাশবোর্ড', icon: 'fa-solid fa-gauge' },
            { id: 'withdrawals', label: `উইথড্র রিকোয়েস্ট (${pendingWithdrawals})`, icon: 'fa-solid fa-money-bill-transfer', badge: pendingWithdrawals > 0 ? pendingWithdrawals : undefined },
            { id: 'submissions', label: `টাস্ক সাবমিশন (${pendingSubmissions})`, icon: 'fa-solid fa-list-check', badge: pendingSubmissions > 0 ? pendingSubmissions : undefined },
            { id: 'gmail', label: `জিমেইল সেল (${pendingGmails})`, icon: 'fa-solid fa-envelope', badge: pendingGmails > 0 ? pendingGmails : undefined },
            { id: 'fb', label: `ফেসবুক সেল (${pendingFbs})`, icon: 'fa-brands fa-facebook', badge: pendingFbs > 0 ? pendingFbs : undefined },
            { id: 'spin', label: `স্পিন রিকোয়েস্ট (${pendingSpins})`, icon: 'fa-solid fa-dharmachakra', badge: pendingSpins > 0 ? pendingSpins : undefined },
            { id: 'job-posts', label: `জব পোস্ট (${pendingJobPosts})`, icon: 'fa-solid fa-bullhorn', badge: pendingJobPosts > 0 ? pendingJobPosts : undefined },
            { id: 'verification', label: `ইউজার ভেরিফিকেশন (${pendingVerifications})`, icon: 'fa-solid fa-id-card', badge: pendingVerifications > 0 ? pendingVerifications : undefined },
            { id: 'users', label: 'ইউজার ম্যানেজমেন্ট', icon: 'fa-solid fa-users' },
            { id: 'tasks', label: 'টাস্ক তৈরি ও পরিচালনা', icon: 'fa-solid fa-briefcase' },
            { id: 'transactions', label: 'ওয়ালেট ও ব্যালেন্স এডজাস্ট', icon: 'fa-solid fa-wallet' },
            { id: 'banners', label: 'ব্যানার, লোগো ও নোটিশ', icon: 'fa-solid fa-images' },
            { id: 'settings', label: 'ওয়েবসাইট সেটিংস', icon: 'fa-solid fa-sliders' },
            { id: 'sql', label: 'Supabase SQL সেটাপ', icon: 'fa-solid fa-database' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                activeTab === tab.id
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <i className={`${tab.icon} w-4 text-center`}></i>
                <span>{tab.label}</span>
              </div>
              {tab.badge && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-red-500 text-white">
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </aside>

        {/* Main Panel View */}
        <main className="flex-1 bg-white rounded-2xl p-5 shadow-sm border border-slate-200 overflow-x-auto">
          {/* 1. OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-bold text-slate-900">এডমিন ড্যাশবোর্ড ওভারভিউ</h2>
                <p className="text-xs text-slate-500">প্ল্যাটফর্মের সামগ্রিক পরিসংখ্যান ও লেনদেনের সারসংক্ষেপ</p>
              </div>

              {/* Admin Phone Alert Setup Card */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-[#1e3a8a] to-[#1d4ed8] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center text-xl shrink-0">
                    <i className={`fa-solid ${notifPerm === 'granted' ? 'fa-bell text-emerald-300' : 'fa-bell-slash text-amber-300'}`}></i>
                  </div>
                  <div>
                    <h3 className="text-sm font-black">
                      {notifPerm === 'granted'
                        ? 'ফোন নোটিফিকেশন ও সাউন্ড এলার্ট চালু আছে'
                        : 'ফোন নোটিফিকেশন এলার্ট চালু করুন'}
                    </h3>
                    <p className="text-[11px] text-blue-100 leading-snug mt-0.5">
                      ইউজার কোনো টাস্ক, জিমেইল/ফেসবুক সেল, জব পোস্ট, স্পিন বা উইথড্র সাবমিট করলেই রিং ও নোটিফিকেশন বাজবে।
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {notifPerm !== 'granted' && (
                    <button
                      type="button"
                      onClick={handleEnablePhoneAlerts}
                      className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-sm"
                    >
                      অনুমতি দিন
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleTestAlert}
                    className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs border border-white/20"
                  >
                    টেস্ট সাউন্ড
                  </button>
                </div>
              </div>

              {/* Stat Cards Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200">
                  <span className="text-xs font-medium text-blue-700 block">মোট ইউজার</span>
                  <span className="text-2xl font-extrabold text-blue-950 mt-1 block">{totalUsers}</span>
                  <span className="text-[10px] text-blue-600">সক্রিয়: {activeUsers}</span>
                </div>
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200">
                  <span className="text-xs font-medium text-amber-700 block">পেন্ডিং উইথড্র</span>
                  <span className="text-2xl font-extrabold text-amber-950 mt-1 block">{pendingWithdrawals}</span>
                  <span className="text-[10px] text-amber-600">যাচাই ও প্রসেস বাকি</span>
                </div>
                <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200">
                  <span className="text-xs font-medium text-indigo-700 block">পেন্ডিং টাস্ক প্রুফ</span>
                  <span className="text-2xl font-extrabold text-indigo-950 mt-1 block">{pendingSubmissions}</span>
                  <span className="text-[10px] text-indigo-600">অনুমোদনের অপেক্ষায়</span>
                </div>
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                  <span className="text-xs font-medium text-emerald-700 block">মোট পরিশোধিত টাকা</span>
                  <span className="text-2xl font-extrabold text-emerald-950 mt-1 block">৳{totalPayouts.toFixed(2)}</span>
                  <span className="text-[10px] text-emerald-600">সফল বিকাশ/নগদ পেআউট</span>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <h3 className="text-xs font-bold text-slate-800 mb-2">প্রয়োজনীয় দ্রুত পদক্ষেপ:</h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setActiveTab('withdrawals')}
                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs shadow-xs"
                  >
                    উইথড্র রিকোয়েস্ট যাচাই ({pendingWithdrawals})
                  </button>
                  <button
                    onClick={() => setActiveTab('submissions')}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs"
                  >
                    টাস্ক স্ক্রিনশট রিভিউ ({pendingSubmissions})
                  </button>
                  <button
                    onClick={() => setActiveTab('verification')}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs"
                  >
                    আইডি ভেরিফিকেশন এপ্রুভাল ({pendingVerifications})
                  </button>
                </div>
              </div>

              {/* Audit Logs */}
              <div>
                <h3 className="text-xs font-bold text-slate-800 mb-2">সাম্প্রতিক এডমিন অডিট হিস্ট্রি:</h3>
                <div className="bg-slate-50 rounded-xl border border-slate-200 divide-y divide-slate-200 max-h-56 overflow-y-auto">
                  {auditLogs.length === 0 ? (
                    <div className="p-3 text-center text-xs text-slate-400">কোনো অডিট লগ রেকর্ড নেই।</div>
                  ) : (
                    auditLogs.map((log) => (
                      <div key={log.id} className="p-2.5 text-xs flex justify-between items-center">
                        <div>
                          <span className="font-bold text-slate-800">{log.action}: </span>
                          <span className="text-slate-600">{log.details}</span>
                        </div>
                        <span className="text-[10px] text-slate-400 whitespace-nowrap ml-2">
                          {new Date(log.created_at).toLocaleTimeString('bn-BD')}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. WITHDRAWALS */}
          {activeTab === 'withdrawals' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-base font-bold text-slate-900">উইথড্রয়াল রিকোয়েস্ট ম্যানেজমেন্ট</h2>
                  <p className="text-xs text-slate-500">বিকাশ, নগদ ও রকেটে টাকা পাঠানো নিশ্চিত করে এপ্রুভ করুন</p>
                </div>
              </div>

              <div className="space-y-3">
                {withdrawals.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-xs">কোনো উইথড্রয়াল রিকোয়েস্ট নেই।</div>
                ) : (
                  withdrawals.map((req) => (
                    <div
                      key={req.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold text-white uppercase ${
                              req.method === 'bkash'
                                ? 'bg-pink-600'
                                : req.method === 'nagad'
                                ? 'bg-orange-600'
                                : 'bg-purple-600'
                            }`}
                          >
                            {req.method} ({req.account_type || 'personal'})
                          </span>
                          <span className="text-sm font-extrabold text-slate-900 font-mono">
                            {req.account_number}
                          </span>
                        </div>

                        <div className="text-right">
                          <span className="text-base font-extrabold text-blue-900">
                            ৳{req.amount.toFixed(2)}
                          </span>
                          <span className="text-[11px] text-slate-500 block">
                            পেআউট: ৳{req.final_amount.toFixed(2)} (ফি: ৳{req.fee})
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div className="text-slate-600">
                          <span>ইউজার: <strong>{req.user_name}</strong> &bull; সময়: {new Date(req.created_at).toLocaleString('bn-BD')}</span>
                          {req.admin_transaction_id && (
                            <span className="block font-bold text-emerald-700 mt-0.5">
                              TrxID: {req.admin_transaction_id}
                            </span>
                          )}
                          {req.rejection_reason && (
                            <span className="block font-bold text-red-600 mt-0.5">
                              বাতিলের কারণ: {req.rejection_reason}
                            </span>
                          )}
                        </div>

                        {req.status === 'pending' ? (
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                            <input
                              type="text"
                              placeholder="TrxID (ঐচ্ছিক)"
                              value={trxInput[req.id] || ''}
                              onChange={(e) =>
                                setTrxInput({ ...trxInput, [req.id]: e.target.value })
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white uppercase"
                            />
                            <button
                              onClick={() => handleApproveWithdrawal(req.id)}
                              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs shadow-xs"
                            >
                              পেমেন্ট সম্পন্ন (Approve)
                            </button>
                            <button
                              onClick={() => handleRejectWithdrawal(req.id)}
                              className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg text-xs shadow-xs"
                            >
                              বাতিল ও রিফান্ড
                            </button>
                          </div>
                        ) : (
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold uppercase self-start sm:self-auto ${
                              req.status === 'approved'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {req.status === 'approved' ? 'পরিশোধিত' : 'প্রত্যাখ্যাত'}
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 3. TASK SUBMISSIONS */}
          {activeTab === 'submissions' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">টাস্ক সাবমিশন ও স্ক্রিনশট যাচাই</h2>
                <p className="text-xs text-slate-500">ইউজারদের জমা দেওয়া প্রমাণ দেখে রিওয়ার্ড যোগ করুন</p>
              </div>

              <div className="space-y-3">
                {submissions.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-xs">কোনো সাবমিশন জমা নেই।</div>
                ) : (
                  submissions.map((sub) => (
                    <div key={sub.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2.5">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-xs font-extrabold text-blue-900 block">{sub.task_title}</span>
                          <span className="text-[11px] text-slate-500">
                            ইউজার: {sub.user_name} ({sub.user_email}) &bull; সময়: {new Date(sub.submitted_at).toLocaleString('bn-BD')}
                          </span>
                        </div>
                        <span className="text-sm font-extrabold text-emerald-600">
                          ৳{sub.reward_amount.toFixed(2)}
                        </span>
                      </div>

                      <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs text-slate-700">
                        <span className="font-bold block text-[10px] text-slate-400">প্রদত্ত প্রুফ বিবরণ:</span>
                        {sub.proof_text}
                        {sub.proof_image_url && (
                          <div className="mt-2">
                            <span className="font-bold block text-[10px] text-slate-400 mb-1">স্ক্রিনশট:</span>
                            <img
                              src={sub.proof_image_url}
                              alt="Proof"
                              className="max-h-48 rounded-lg border border-slate-300"
                            />
                          </div>
                        )}
                      </div>

                      {sub.status === 'pending' ? (
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => handleApproveSub(sub.id)}
                            className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs"
                          >
                            এপ্রুভ করুন (টাকা যোগ হবে)
                          </button>
                          <button
                            onClick={() => handleRejectSub(sub.id)}
                            className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg text-xs"
                          >
                            রিজেক্ট করুন
                          </button>
                        </div>
                      ) : (
                        <div className="text-right">
                          <span className="text-xs font-bold text-slate-500">
                            স্ট্যাটাস: {sub.status.toUpperCase()}
                          </span>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* GMAIL MARKETING / SELL SUBMISSIONS */}
          {activeTab === 'gmail' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    জিমেইল মার্কেটিং ও সেলস সাবমিশন ({gmailSubmissions.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    ইউজারদের জমা দেওয়া জিমেইল যাচাই করে ওয়ালেটে পেমেন্ট অনুমোদন বা বাতিল করুন
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
                    পেন্ডিং: {pendingGmails}টি
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-bold">
                    রেট: ৳{(siteForm.gmail_sell_price || 14).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Quick Gmail Sell Password Card */}
              <form
                onSubmit={handleSaveGmailPassword}
                className="p-4 rounded-2xl bg-gradient-to-br from-blue-50 to-slate-50 border border-blue-200 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-blue-900 text-white flex items-center justify-center shrink-0">
                      <i className="fa-solid fa-key text-xs"></i>
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-blue-950">আজকের Gmail Sell পাসওয়ার্ড সেট করুন</h3>
                      <p className="text-[11px] text-slate-600">
                        ইউজাররা জিমেইল সাবমিট করার সময় এই পাসওয়ার্ডটিই দেখতে ও ব্যবহার করতে পারবে
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white border border-blue-200 text-blue-900 text-[11px] font-bold font-mono self-start sm:self-center">
                    বর্তমান: {settings.gmail_today_password || '@first212'}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={gmailPwdInput}
                    onChange={(e) => setGmailPwdInput(e.target.value)}
                    placeholder="নতুন জিমেইল পাসওয়ার্ড লিখুন (যেমন: @first212)"
                    className="flex-1 px-3 py-2.5 rounded-xl border border-blue-200 bg-white text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="submit"
                    disabled={gmailPwdSaving}
                    className="px-5 py-2.5 rounded-xl bg-blue-800 hover:bg-blue-900 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition shrink-0"
                  >
                    <i className={`fa-solid ${gmailPwdSaving ? 'fa-spinner fa-spin' : 'fa-floppy-disk'}`}></i>
                    {gmailPwdSaving ? 'সেভ হচ্ছে...' : 'পাসওয়ার্ড সেভ করুন'}
                  </button>
                </div>

                {gmailPwdFeedback && (
                  <div
                    className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                      gmailPwdFeedback.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                  >
                    <i
                      className={`fa-solid ${
                        gmailPwdFeedback.type === 'success' ? 'fa-circle-check' : 'fa-triangle-exclamation'
                      }`}
                    ></i>
                    <span>{gmailPwdFeedback.text}</span>
                  </div>
                )}
              </form>

              <div className="space-y-3">
                {gmailSubmissions.length === 0 ? (
                  <div className="text-center py-10 text-slate-400 text-xs bg-slate-50 rounded-2xl border border-slate-200">
                    এখনো কোনো ইউজার জিমেইল জমা দেয়নি।
                  </div>
                ) : (
                  gmailSubmissions.map((gm) => (
                    <div
                      key={gm.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <i className="fa-solid fa-envelope text-red-500"></i>
                            <span className="text-sm font-bold text-slate-900">{gm.gmail_address}</span>
                          </div>
                          <span className="text-[11px] text-slate-500 block mt-0.5">
                            জমা দিয়েছেন: {gm.user_name || 'ইউজার'} ({gm.user_email || 'N/A'}) &bull;{' '}
                            {new Date(gm.submitted_at).toLocaleString('bn-BD')}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-emerald-600">
                            ৳{gm.price_rate.toFixed(2)}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              gm.status === 'approved'
                                ? 'bg-emerald-100 text-emerald-800'
                                : gm.status === 'rejected'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {gm.status === 'approved'
                              ? 'অনুমোদিত'
                              : gm.status === 'rejected'
                              ? 'বাতিল'
                              : 'পেন্ডিং'}
                          </span>
                        </div>
                      </div>

                      {/* Gmail Credential Box */}
                      <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-slate-400 uppercase block">
                            সাবমিট করা ক্রেডেনশিয়াল:
                          </span>
                          <div className="font-mono text-slate-800 flex items-center gap-2">
                            <span>পাসওয়ার্ড: <strong>{gm.gmail_password}</strong></span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(gm.gmail_password);
                                alert('পাসওয়ার্ড কপি করা হয়েছে!');
                              }}
                              className="text-blue-600 hover:text-blue-800 text-xs"
                              title="পাসওয়ার্ড কপি করুন"
                            >
                              <i className="fa-regular fa-copy"></i>
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(gm.gmail_address);
                              alert('জিমেইল কপি করা হয়েছে!');
                            }}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
                          >
                            <i className="fa-regular fa-copy mr-1"></i> জিমেইল কপি
                          </button>
                        </div>
                      </div>

                      {/* Action buttons */}
                      {gm.status === 'pending' ? (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-slate-200/60">
                          <input
                            type="text"
                            placeholder="বাতিলের কারণ (যদি বাতিল করতে চান)..."
                            value={gmailRejectReason[gm.id] || ''}
                            onChange={(e) =>
                              setGmailRejectReason({
                                ...gmailRejectReason,
                                [gm.id]: e.target.value,
                              })
                            }
                            className="px-3 py-1.5 text-xs rounded-xl border border-slate-300 bg-white flex-1"
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleApproveGmail(gm.id)}
                              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs shadow-xs"
                            >
                              অনুমোদন করুন (৳{gm.price_rate.toFixed(2)} যোগ হবে)
                            </button>
                            <button
                              onClick={() => handleRejectGmail(gm.id)}
                              className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs shadow-xs"
                            >
                              বাতিল
                            </button>
                          </div>
                        </div>
                      ) : gm.rejection_reason ? (
                        <div className="p-2 bg-rose-50 text-rose-700 rounded-lg text-[11px] border border-rose-200">
                          <strong>বাতিলের কারণ: </strong>
                          {gm.rejection_reason}
                        </div>
                      ) : null}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* FACEBOOK MARKETING / SELL SUBMISSIONS */}
          {activeTab === 'fb' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    ফেসবুক মার্কেটিং ও সেলস সাবমিশন ({fbSubmissions.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    ইউজারদের জমা দেওয়া FB UID, পাসওয়ার্ড ও Cookies যাচাই করে অনুমোদন বা বাতিল করুন
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
                    পেন্ডিং: {pendingFbs}টি
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-900 text-xs font-bold">
                    রেট: ৳{(siteForm.fb_sell_price ?? 3).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Quick Facebook Sell Password Card */}
              <form
                onSubmit={handleSaveFbPassword}
                className="p-4 rounded-2xl bg-gradient-to-br from-blue-50 to-slate-50 border border-blue-200 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
                      <i className="fa-solid fa-key text-xs"></i>
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-blue-950">আজকের Facebook Sell পাসওয়ার্ড সেট করুন</h3>
                      <p className="text-[11px] text-slate-600">
                        ইউজাররা ফেসবুক আইডি সাবমিট করার সময় এই পাসওয়ার্ডটিই দেখতে ও ব্যবহার করতে পারবে
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white border border-blue-200 text-blue-900 text-[11px] font-bold font-mono self-start sm:self-center">
                    বর্তমান: {settings.fb_today_password || '@easybd2026'}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={fbPwdInput}
                    onChange={(e) => setFbPwdInput(e.target.value)}
                    placeholder="নতুন ফেসবুক পাসওয়ার্ড লিখুন"
                    className="flex-1 px-3 py-2.5 rounded-xl border border-blue-200 bg-white text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="submit"
                    disabled={fbPwdSaving}
                    className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition shrink-0"
                  >
                    <i className={`fa-solid ${fbPwdSaving ? 'fa-spinner fa-spin' : 'fa-floppy-disk'}`}></i>
                    {fbPwdSaving ? 'সেভ হচ্ছে...' : 'পাসওয়ার্ড সেভ করুন'}
                  </button>
                </div>

                {fbPwdFeedback && (
                  <div
                    className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                      fbPwdFeedback.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                  >
                    <i
                      className={`fa-solid ${
                        fbPwdFeedback.type === 'success' ? 'fa-circle-check' : 'fa-triangle-exclamation'
                      }`}
                    ></i>
                    <span>{fbPwdFeedback.text}</span>
                  </div>
                )}
              </form>

              <div className="space-y-3">
                {fbSubmissions.length === 0 ? (
                  <div className="text-center py-10 text-slate-400 text-xs bg-slate-50 rounded-2xl border border-slate-200">
                    এখনো কোনো ইউজার ফেসবুক আইডি জমা দেয়নি।
                  </div>
                ) : (
                  fbSubmissions.map((fb) => (
                    <div
                      key={fb.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <i className="fa-brands fa-facebook text-blue-700"></i>
                            <span className="text-sm font-bold font-mono text-slate-900">UID: {fb.fb_uid}</span>
                          </div>
                          <span className="text-[11px] text-slate-500 block mt-0.5">
                            জমা দিয়েছেন: {fb.user_name || 'ইউজার'} ({fb.user_email || 'N/A'}) &bull;{' '}
                            {new Date(fb.submitted_at).toLocaleString('bn-BD')}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-blue-900">
                            ৳{fb.price_rate.toFixed(2)}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              fb.status === 'approved'
                                ? 'bg-emerald-100 text-emerald-800'
                                : fb.status === 'rejected'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {fb.status === 'approved'
                              ? 'অনুমোদিত'
                              : fb.status === 'rejected'
                              ? 'বাতিল'
                              : 'পেন্ডিং'}
                          </span>
                        </div>
                      </div>

                      {/* FB Credentials Box */}
                      <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="font-mono text-slate-800 flex items-center gap-2">
                            <span>পাসওয়ার্ড: <strong>{fb.fb_password}</strong></span>
                            <button
                              type="button"
                              onClick={() => copyAdminText(fb.fb_password, `${fb.id}-pw`)}
                              className="text-blue-700 hover:text-blue-900 text-xs"
                              title="পাসওয়ার্ড কপি করুন"
                            >
                              <i className={`fa-solid ${copiedField === `${fb.id}-pw` ? 'fa-check text-emerald-600' : 'fa-copy'}`}></i>
                            </button>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => copyAdminText(fb.fb_uid, `${fb.id}-uid`)}
                              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
                            >
                              {copiedField === `${fb.id}-uid` ? 'কপি হয়েছে ✓' : 'UID কপি'}
                            </button>
                            <button
                              type="button"
                              onClick={() => copyAdminText(fb.fb_cookies, `${fb.id}-ck`)}
                              className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-800 rounded-lg text-xs font-semibold"
                            >
                              {copiedField === `${fb.id}-ck` ? 'কপি হয়েছে ✓' : 'Cookies কপি'}
                            </button>
                          </div>
                        </div>

                        <div className="pt-1.5 border-t border-slate-100">
                          <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                            FB Cookies (Space সহ):
                          </span>
                          <pre className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-800 whitespace-pre-wrap break-all max-h-24 overflow-y-auto">
                            {fb.fb_cookies}
                          </pre>
                        </div>
                      </div>

                      {fb.status === 'pending' ? (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-slate-200/60">
                          <input
                            type="text"
                            placeholder="বাতিলের কারণ (যদি বাতিল করতে চান)..."
                            value={fbRejectReason[fb.id] || ''}
                            onChange={(e) =>
                              setFbRejectReason({
                                ...fbRejectReason,
                                [fb.id]: e.target.value,
                              })
                            }
                            className="px-3 py-1.5 text-xs rounded-xl border border-slate-300 bg-white flex-1"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleApproveFb(fb.id)}
                              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs shadow-xs"
                            >
                              অনুমোদন করুন (৳{fb.price_rate.toFixed(2)} যোগ হবে)
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRejectFb(fb.id)}
                              className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs shadow-xs"
                            >
                              বাতিল
                            </button>
                          </div>
                        </div>
                      ) : fb.rejection_reason ? (
                        <div className="p-2 bg-rose-50 text-rose-700 rounded-lg text-[11px] border border-rose-200">
                          <strong>বাতিলের কারণ: </strong>
                          {fb.rejection_reason}
                        </div>
                      ) : null}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* SPIN PACKAGE REQUESTS */}
          {activeTab === 'spin' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    স্পিন প্যাকেজ রিকোয়েস্ট ({spinRequests.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    ম্যানুয়াল পেমেন্ট যাচাই করে অনুমোদন করলে ইউজারের অ্যাকাউন্টে স্পিন সাথে সাথে যোগ হয়ে যাবে
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
                  পেন্ডিং: {pendingSpins}টি
                </span>
              </div>

              <div className="space-y-3">
                {spinRequests.length === 0 ? (
                  <div className="text-center py-10 text-slate-400 text-xs bg-slate-50 rounded-2xl border border-slate-200">
                    এখনো কোনো স্পিন প্যাকেজ রিকোয়েস্ট নেই।
                  </div>
                ) : (
                  spinRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2.5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <i className="fa-solid fa-dharmachakra text-blue-700"></i>
                            <span className="text-sm font-bold text-slate-900">
                              {req.package_name} ({req.spins}টি স্পিন)
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500 block mt-0.5">
                            {req.user_name || 'ইউজার'} ({req.user_email || 'N/A'}) &bull;{' '}
                            {new Date(req.created_at).toLocaleString('bn-BD')}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-blue-900">৳{req.price}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              req.status === 'approved'
                                ? 'bg-emerald-100 text-emerald-800'
                                : req.status === 'rejected'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {req.status === 'approved' ? 'অনুমোদিত' : req.status === 'rejected' ? 'বাতিল' : 'পেন্ডিং'}
                          </span>
                        </div>
                      </div>

                      <div className="p-2.5 bg-white rounded-xl border border-slate-200 text-xs flex flex-wrap gap-x-5 gap-y-1">
                        <span>মেথড: <strong className="uppercase">{req.payment_method}</strong></span>
                        {req.sender_number && <span>Sender: <strong className="font-mono">{req.sender_number}</strong></span>}
                        {req.trx_id && <span>TrxID: <strong className="font-mono text-emerald-700">{req.trx_id}</strong></span>}
                      </div>

                      {req.status === 'pending' && currentUser && (
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => store.approveSpinPurchaseRequest(currentUser.id, req.id)}
                            className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs"
                          >
                            অনুমোদন করুন (+{req.spins} স্পিন)
                          </button>
                          <button
                            type="button"
                            onClick={() => store.rejectSpinPurchaseRequest(currentUser.id, req.id)}
                            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs"
                          >
                            বাতিল
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 3B. USER JOB POSTS REVIEW */}
          {activeTab === 'job-posts' && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-black text-slate-900">ইউজার জব পোস্ট রিভিউ ({pendingJobPosts} পেন্ডিং)</h2>
                  <p className="text-xs text-slate-500">অনুমোদন করলে কাজটি সাথে সাথে মাইক্রো জবস পেজে লাইভ হয়ে যাবে।</p>
                </div>
              </div>

              <div className="space-y-3">
                {jobPosts.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    এখনো কোনো ইউজার জব পোস্ট জমা দেয়নি।
                  </div>
                ) : (
                  jobPosts.map((post) => (
                    <div
                      key={post.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row gap-4"
                    >
                      {post.photo_url ? (
                        <img
                          src={post.photo_url}
                          alt={post.title}
                          className="w-full sm:w-32 h-28 object-cover rounded-xl border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-full sm:w-32 h-24 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center text-2xl shrink-0">
                          <i className="fa-solid fa-briefcase"></i>
                        </div>
                      )}

                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-black text-slate-900">{post.title}</h3>
                            <p className="text-[11px] text-slate-500">
                              পোস্ট করেছেন: <strong>{post.user_name || 'User'}</strong> ({post.user_email || ''})
                            </p>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              post.status === 'approved'
                                ? 'bg-emerald-100 text-emerald-800'
                                : post.status === 'rejected'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {post.status === 'approved' ? 'লাইভ / অনুমোদিত' : post.status === 'rejected' ? 'বাতিল' : 'পেন্ডিং'}
                          </span>
                        </div>

                        <p className="text-xs text-slate-700 leading-relaxed">{post.description}</p>

                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-slate-800 bg-white px-3 py-2 rounded-xl border border-slate-200">
                          <span>পরিমাণ: {post.limit}টি</span>
                          <span>প্রতি কাজ: ৳{post.amount.toFixed(2)}</span>
                          <span>চার্জ: ৳{post.service_charge.toFixed(2)}</span>
                          <span className="text-blue-800">মোট: ৳{post.total_cost.toFixed(2)}</span>
                        </div>

                        <div className="text-[11px]">
                          <a
                            href={post.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-700 font-bold hover:underline break-all"
                          >
                            {post.link}
                          </a>
                        </div>

                        {post.status === 'pending' && currentUser && (
                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => store.approveJobPost(currentUser.id, post.id)}
                              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs"
                            >
                              অনুমোদন ও লাইভ করুন
                            </button>
                            <button
                              type="button"
                              onClick={() => store.rejectJobPost(currentUser.id, post.id)}
                              className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs"
                            >
                              বাতিল
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 4. USER VERIFICATION (100 TK ACTIVATION) */}
          {activeTab === 'verification' && (
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900">১০০ টাকা একাউন্ট ভেরিফিকেশন অনুমোদন</h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-black">
                    পেন্ডিং: {users.filter((u) => u.is_verified === 'pending').length}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  ইউজারদের ১০০ টাকা পেমেন্ট ও TrxID যাচাই করে একাউন্ট ভেরিফাই করুন। অনুমোদন করলেই ইউজারের সকল টাস্ক ও কাজ স্বয়ংক্রিয়ভাবে খুলে যাবে।
                </p>
              </div>

              <div className="space-y-3">
                {users.filter((u) => u.is_verified === 'pending').length === 0 ? (
                  <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 space-y-2">
                    <i className="fa-solid fa-circle-check text-emerald-500 text-3xl"></i>
                    <p className="text-slate-600 text-xs font-bold">বর্তমানে কোনো পেন্ডিং ভেরিফিকেশন রিকোয়েস্ট নেই।</p>
                  </div>
                ) : (
                  users
                    .filter((u) => u.is_verified === 'pending')
                    .map((u) => (
                      <div key={u.id} className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3 shadow-2xs">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-bold text-slate-900">{u.full_name}</h4>
                              <span className="text-[10px] bg-blue-100 text-blue-900 font-bold px-2 py-0.5 rounded-full">
                                কোড: {u.referral_code}
                              </span>
                            </div>
                            <span className="text-xs text-slate-500">
                              {u.email} &bull; ফোন: {u.mobile}
                            </span>
                          </div>
                          <span className="text-[11px] bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full font-bold self-start sm:self-auto">
                            ভেরিফিকেশন পেন্ডিং
                          </span>
                        </div>

                        {/* Payment Details Box */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">পেমেন্ট মেথড:</span>
                            <span className="font-extrabold text-blue-950 uppercase text-xs flex items-center gap-1.5 mt-0.5">
                              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                              {u.verification_payment_method || 'bKash'}
                            </span>
                          </div>

                          <div>
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">প্রেরক নাম্বার (Sender):</span>
                            <span className="font-mono font-bold text-slate-900 text-xs mt-0.5 block">
                              {u.verification_sender_number || u.mobile || 'N/A'}
                            </span>
                          </div>

                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] text-slate-400 font-bold uppercase">Transaction ID (TrxID):</span>
                              {u.verification_trx_id && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(u.verification_trx_id!);
                                    alert('TrxID কপি করা হয়েছে!');
                                  }}
                                  className="text-[10px] text-blue-700 hover:underline font-bold"
                                >
                                  কপি
                                </button>
                              )}
                            </div>
                            <span className="font-mono font-extrabold text-emerald-700 text-xs mt-0.5 block">
                              {u.verification_trx_id || 'N/A'}
                            </span>
                          </div>
                        </div>

                        {/* Screenshot if available */}
                        {u.verification_doc_image && (
                          <div className="space-y-1">
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">পেমেন্ট প্রমাণ / স্ক্রিনশট:</span>
                            <div className="w-48 h-32 rounded-xl overflow-hidden border border-slate-300">
                              <img src={u.verification_doc_image} alt="Proof" className="w-full h-full object-cover" />
                            </div>
                          </div>
                        )}

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100">
                          <input
                            type="text"
                            placeholder="বাতিল করার কারণ লিখুন (যদি বাতিল করতে চান)..."
                            value={rejectReason[u.id] || ''}
                            onChange={(e) => setRejectReason({ ...rejectReason, [u.id]: e.target.value })}
                            className="px-3 py-1.5 text-xs rounded-xl border border-slate-300 bg-slate-50 flex-1 outline-none"
                          />
                          <div className="flex gap-2 shrink-0">
                            <button
                              onClick={() => handleApproveKYC(u.id)}
                              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs shadow-xs flex items-center gap-1.5 transition-all active:scale-95"
                            >
                              <i className="fa-solid fa-unlock"></i>
                              <span>অনুমোদন ও কাজ আনলক করুন</span>
                            </button>
                            <button
                              onClick={() => handleRejectKYC(u.id)}
                              className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all active:scale-95"
                            >
                              বাতিল
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                )}
              </div>

              {/* All Users Direct Verify / Unverify Control */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">সকল ইউজার ভেরিফাই / আনভেরিফাই</h3>
                    <p className="text-xs text-slate-500">যে কোনো ইউজারকে সরাসরি ভেরিফাইড বা আনভেরিফাইড করুন</p>
                  </div>
                  <input
                    type="text"
                    placeholder="নাম, ইমেইল বা মোবাইল..."
                    value={verifySearch}
                    onChange={(e) => setVerifySearch(e.target.value)}
                    className="px-3 py-1.5 text-xs rounded-xl border border-slate-300 outline-none max-w-xs"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {([
                    { id: 'all', label: `সব (${users.length})` },
                    { id: 'verified', label: `ভেরিফাইড (${users.filter((u) => u.is_verified === 'verified').length})` },
                    { id: 'unverified', label: `আনভেরিফাইড (${users.filter((u) => !u.is_verified || u.is_verified === 'unverified').length})` },
                    { id: 'pending', label: `পেন্ডিং (${users.filter((u) => u.is_verified === 'pending').length})` },
                    { id: 'rejected', label: `বাতিল (${users.filter((u) => u.is_verified === 'rejected').length})` },
                  ] as const).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setVerifyFilter(f.id)}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all ${
                        verifyFilter === f.id
                          ? 'bg-blue-900 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="overflow-x-auto bg-white rounded-2xl border border-slate-200">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                        <th className="py-2.5 px-3">ইউজার</th>
                        <th className="py-2.5 px-3">মোবাইল</th>
                        <th className="py-2.5 px-3">স্ট্যাটাস</th>
                        <th className="py-2.5 px-3 text-right">একশন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {users
                        .filter((u) => {
                          const status = u.is_verified || 'unverified';
                          if (verifyFilter !== 'all' && status !== verifyFilter) return false;
                          const q = verifySearch.trim().toLowerCase();
                          if (!q) return true;
                          return (
                            u.full_name.toLowerCase().includes(q) ||
                            u.email.toLowerCase().includes(q) ||
                            u.mobile.includes(q)
                          );
                        })
                        .map((u) => {
                          const isVerified = u.is_verified === 'verified';
                          const isSelf = currentUser?.id === u.id;
                          return (
                            <tr key={u.id} className="hover:bg-slate-50">
                              <td className="py-2.5 px-3">
                                <div className="font-bold text-slate-800">{u.full_name}</div>
                                <div className="text-[11px] text-slate-400">{u.email}</div>
                              </td>
                              <td className="py-2.5 px-3 font-mono">{u.mobile}</td>
                              <td className="py-2.5 px-3">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    u.is_verified === 'verified'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : u.is_verified === 'pending'
                                        ? 'bg-amber-100 text-amber-800'
                                        : u.is_verified === 'rejected'
                                          ? 'bg-rose-100 text-rose-700'
                                          : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {u.is_verified === 'verified'
                                    ? 'ভেরিফাইড'
                                    : u.is_verified === 'pending'
                                      ? 'পেন্ডিং'
                                      : u.is_verified === 'rejected'
                                        ? 'বাতিল'
                                        : 'আনভেরিফাইড'}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                {isSelf ? (
                                  <span className="text-[10px] font-bold text-slate-400">নিজের একাউন্ট</span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={verifyBusyId === u.id}
                                    onClick={() => handleToggleVerifyUser(u.id, !isVerified)}
                                    className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all disabled:opacity-50 inline-flex items-center gap-1 ${
                                      isVerified
                                        ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                                        : 'bg-emerald-600 text-white hover:bg-emerald-700'
                                    }`}
                                  >
                                    <i className={`fa-solid ${isVerified ? 'fa-user-xmark' : 'fa-user-check'}`}></i>
                                    <span>{isVerified ? 'আনভেরিফাই করুন' : 'ভেরিফাই করুন'}</span>
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 5. USERS MANAGEMENT */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">ইউজার ম্যানেজমেন্ট ({users.length})</h2>
                  <p className="text-xs text-slate-500">ইউজার একাউন্ট পরিচালনা ও স্ট্যাটাস পরিবর্তন</p>
                </div>
                <input
                  type="text"
                  placeholder="নাম বা মোবাইল দিয়ে খুঁজুন..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="px-3 py-1.5 text-xs rounded-xl border border-slate-300 outline-none max-w-xs"
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 px-3">নাম ও ইমেইল</th>
                      <th className="py-2.5 px-3">মোবাইল</th>
                      <th className="py-2.5 px-3">রেফার কোড</th>
                      <th className="py-2.5 px-3">ভেরিফিকেশন</th>
                      <th className="py-2.5 px-3">একশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users
                      .filter(
                        (u) =>
                          u.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          u.mobile.includes(searchTerm) ||
                          u.email.toLowerCase().includes(searchTerm.toLowerCase())
                      )
                      .map((u) => (
                        <tr key={u.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-slate-800">{u.full_name}</div>
                            <div className="text-[11px] text-slate-400">{u.email}</div>
                          </td>
                          <td className="py-2.5 px-3 font-mono">{u.mobile}</td>
                          <td className="py-2.5 px-3 font-bold text-blue-700">{u.referral_code}</td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                u.is_verified === 'verified'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : u.is_verified === 'pending'
                                    ? 'bg-amber-100 text-amber-800'
                                    : u.is_verified === 'rejected'
                                      ? 'bg-rose-100 text-rose-700'
                                      : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {u.is_verified === 'verified'
                                ? 'ভেরিফাইড'
                                : u.is_verified === 'pending'
                                  ? 'পেন্ডিং'
                                  : u.is_verified === 'rejected'
                                    ? 'বাতিল'
                                    : 'আনভেরিফাইড'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            {currentUser && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {currentUser.id !== u.id && (
                                  <button
                                    type="button"
                                    disabled={verifyBusyId === u.id}
                                    onClick={() => handleToggleVerifyUser(u.id, u.is_verified !== 'verified')}
                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all disabled:opacity-50 ${
                                      u.is_verified === 'verified'
                                        ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                                        : 'bg-emerald-600 text-white hover:bg-emerald-700'
                                    }`}
                                  >
                                    {u.is_verified === 'verified' ? 'আনভেরিফাই' : 'ভেরিফাই'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => store.toggleUserSuspension(currentUser.id, u.id)}
                                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                                    u.is_suspended
                                      ? 'bg-green-100 text-green-800 hover:bg-green-200'
                                      : 'bg-red-100 text-red-800 hover:bg-red-200'
                                  }`}
                                >
                                  {u.is_suspended ? 'আন-সাসপেন্ড' : 'সাসপেন্ড করুন'}
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 6. TASKS CREATOR */}
          {activeTab === 'tasks' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-bold text-slate-900">নতুন মাইক্রো জব / টাস্ক তৈরি</h2>
                <p className="text-xs text-slate-500">ইউজারদের জন্য নতুন ইনকাম কাজ তৈরি ও পাবলিশ করুন</p>
              </div>

              <form onSubmit={handleCreateTask} className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">কাজের শিরোনাম</label>
                    <input
                      type="text"
                      placeholder="যেমন: ইউটিউব চ্যানেল সাবস্ক্রাইব করুন"
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">ক্যাটাগরি</label>
                    <select
                      value={newTaskCat}
                      onChange={(e) => setNewTaskCat(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                    >
                      <option value="টেলিগ্রাম">টেলিগ্রাম</option>
                      <option value="ইউটিউব">ইউটিউব</option>
                      <option value="ফেসবুক">ফেসবুক</option>
                      <option value="টিকটক">টিকটক</option>
                      <option value="ওয়েবসাইট">ওয়েবসাইট</option>
                      <option value="অ্যাপস">অ্যাপস ডাউনলোড</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">রিওয়ার্ডের পরিমাণ (টাকা)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={newTaskReward}
                      onChange={(e) => setNewTaskReward(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">টাস্ক লিংক (ইউআরএল)</label>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={newTaskLink}
                      onChange={(e) => setNewTaskLink(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">প্রয়োজনীয় প্রুফ নির্দেশিকা</label>
                  <input
                    type="text"
                    value={newTaskProof}
                    onChange={(e) => setNewTaskProof(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">থাম্বনেইল ইমেজ URL (ঐচ্ছিক)</label>
                  <input
                    type="url"
                    placeholder="https://.../image.jpg"
                    value={newTaskThumb}
                    onChange={(e) => setNewTaskThumb(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs"
                >
                  টাস্ক পাবলিশ করুন
                </button>
              </form>

              {/* Existing Tasks */}
              <div>
                <h3 className="text-xs font-bold text-slate-800 mb-2">চলমান টাস্ক তালিকা ({tasks.length}):</h3>
                <div className="space-y-2">
                  {tasks.map((t) => (
                    <div
                      key={t.id}
                      className="p-3 bg-white rounded-xl border border-slate-200 flex justify-between items-center text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-800">{t.title}</span>
                        <span className="text-[11px] text-slate-500 block">
                          ক্যাটাগরি: {t.category} &bull; সম্পন্ন: {t.current_participants}/{t.max_participants}
                        </span>
                      </div>
                      <span className="font-extrabold text-emerald-600">৳{t.reward_amount.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 7. WALLET ADJUSTMENTS */}
          {activeTab === 'transactions' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-bold text-slate-900">ম্যানুয়াল ব্যালেন্স এডজাস্টমেন্ট ও অডিট</h2>
                <p className="text-xs text-slate-500">বিশেষ কারণে কোনো ইউজারের ব্যালেন্সে টাকা যোগ বা কর্তন করুন</p>
              </div>

              <form onSubmit={handleBalanceAdjust} className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">ইউজার নির্বাচন করুন</label>
                    <select
                      value={adjustUserId}
                      onChange={(e) => setAdjustUserId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                      required
                    >
                      <option value="">নির্বাচন করুন...</option>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.full_name} ({u.mobile})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">পরিমাণ (যোগ করতে +৫০, বিয়োগ করতে -৫০)</label>
                    <input
                      type="number"
                      step="1"
                      placeholder="যেমন: 50 অথবা -50"
                      value={adjustAmount}
                      onChange={(e) => setAdjustAmount(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">এডজাস্টমেন্টের কারণ (বাধ্যতামূলক)</label>
                  <input
                    type="text"
                    placeholder="যেমন: স্পেশাল বোনাস অথবা পেমেন্ট সমন্বয়"
                    value={adjustReason}
                    onChange={(e) => setAdjustReason(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white font-bold text-xs rounded-xl shadow-xs"
                >
                  ব্যালেন্স আপডেট করুন
                </button>
              </form>
            </div>
          )}

          {/* 8. BANNERS, LOGO & NOTICES */}
          {activeTab === 'banners' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-bold text-slate-900">ব্যানার, লোগো ও ঘোষণা নোটিশ</h2>
                <p className="text-xs text-slate-500">ওয়েবসাইটের লোগো, হোমপেজের ব্যানার স্লাইডার ও নোটিশ পপআপ এখান থেকে পরিবর্তন করুন</p>
              </div>

              {/* Website Logo Manager */}
              <div className="p-4 sm:p-5 bg-gradient-to-br from-blue-50 to-slate-50 rounded-2xl border border-blue-200 space-y-4">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-blue-700 text-white flex items-center justify-center text-sm shrink-0">
                    <i className="fa-solid fa-crown"></i>
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">ওয়েবসাইট লোগো পরিবর্তন</h3>
                    <p className="text-[11px] text-slate-600">নতুন লোগো আপলোড করুন অথবা ছবির লিংক দিন — পুরো সাইটে সাথে সাথে আপডেট হবে</p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="shrink-0 flex flex-col items-center gap-1.5">
                    <img
                      src={logoDraft || DEFAULT_LOGO_URL}
                      alt="Website Logo Preview"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = DEFAULT_LOGO_URL;
                      }}
                      className="w-20 h-20 rounded-full object-cover ring-4 ring-white shadow-md bg-white"
                    />
                    <span className="text-[10px] font-bold text-slate-500">লাইভ প্রিভিউ</span>
                  </div>

                  <div className="flex-1 w-full space-y-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        লোগোর ইমেজ লিংক (URL)
                      </label>
                      <input
                        type="text"
                        value={logoDraft}
                        onChange={(e) => {
                          setLogoDraft(e.target.value);
                          setLogoFeedback(null);
                        }}
                        placeholder="https://example.com/logo.png"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <label className="px-3 py-2 rounded-xl bg-white hover:bg-blue-50 border border-blue-300 text-blue-800 text-xs font-bold cursor-pointer flex items-center gap-1.5 transition-all">
                        <i className="fa-solid fa-upload"></i>
                        <span>ফোন/কম্পিউটার থেকে আপলোড</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              readImageAsDataUrl(
                                file,
                                1.5,
                                (url) => {
                                  setLogoDraft(url);
                                  setLogoFeedback({ type: 'success', text: 'ছবি সিলেক্ট হয়েছে — এখন "লোগো সেভ করুন" বাটনে ক্লিক করুন।' });
                                },
                                (err) => setLogoFeedback({ type: 'error', text: err })
                              );
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>

                      <button
                        type="button"
                        onClick={handleSaveLogo}
                        className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
                      >
                        <i className="fa-solid fa-check"></i>
                        <span>লোগো সেভ করুন</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleResetLogo}
                        className="px-3 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all"
                      >
                        <i className="fa-solid fa-rotate-left"></i>
                        <span>ডিফল্ট রিসেট</span>
                      </button>
                    </div>

                    {logoFeedback && (
                      <p
                        className={`text-[11px] font-bold px-3 py-1.5 rounded-lg inline-block ${
                          logoFeedback.type === 'success'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {logoFeedback.text}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Home Banners Manager */}
              <div className="p-4 sm:p-5 bg-white rounded-2xl border border-slate-200 space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-xl bg-indigo-700 text-white flex items-center justify-center text-sm shrink-0">
                      <i className="fa-solid fa-images"></i>
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">হোম ব্যানার পরিচালনা ({banners.length})</h3>
                      <p className="text-[11px] text-slate-500">নতুন ব্যানার যোগ করুন, ছবি বদলান, চালু/বন্ধ করুন বা মুছে ফেলুন</p>
                    </div>
                  </div>
                </div>

                {bannerFeedback && (
                  <div
                    className={`text-xs font-bold px-3 py-2 rounded-xl flex items-center justify-between ${
                      bannerFeedback.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    <span>{bannerFeedback.text}</span>
                    <button
                      type="button"
                      onClick={() => setBannerFeedback(null)}
                      className="text-xs opacity-70 hover:opacity-100"
                    >
                      <i className="fa-solid fa-xmark"></i>
                    </button>
                  </div>
                )}

                {/* Add New Banner Form */}
                <form onSubmit={handleAddBanner} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                  <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <i className="fa-solid fa-plus-circle text-blue-600"></i>
                    <span>নতুন ব্যানার যোগ করুন</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">ব্যানার শিরোনাম *</label>
                      <input
                        type="text"
                        value={newBannerTitle}
                        onChange={(e) => setNewBannerTitle(e.target.value)}
                        placeholder="যেমন: প্রতি রেফারে ৳৪০ বোনাস!"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">ব্যাজ টেক্সট (ঐচ্ছিক)</label>
                      <input
                        type="text"
                        value={newBannerBadge}
                        onChange={(e) => setNewBannerBadge(e.target.value)}
                        placeholder="যেমন: নতুন অফার / বিশেষ"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">ব্যানার ছবির লিংক (URL) *</label>
                      <input
                        type="text"
                        value={newBannerImage}
                        onChange={(e) => setNewBannerImage(e.target.value)}
                        placeholder="https://example.com/banner.jpg"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">ক্লিক লিংক (ঐচ্ছিক)</label>
                      <input
                        type="text"
                        value={newBannerLink}
                        onChange={(e) => setNewBannerLink(e.target.value)}
                        placeholder="/spin.html বা https://..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  {newBannerImage && (
                    <div className="rounded-xl overflow-hidden border border-slate-200 max-h-36 bg-slate-100">
                      <img src={newBannerImage} alt="New Banner Preview" className="w-full h-32 object-cover" />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="px-3 py-2 rounded-xl bg-white hover:bg-blue-50 border border-blue-300 text-blue-800 text-xs font-bold cursor-pointer flex items-center gap-1.5 transition-all">
                      <i className="fa-solid fa-cloud-arrow-up"></i>
                      <span>ব্যানার ছবি আপলোড (সর্বোচ্চ 2MB)</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            readImageAsDataUrl(
                              file,
                              2,
                              (url) => {
                                setNewBannerImage(url);
                                setBannerFeedback(null);
                              },
                              (err) => setBannerFeedback({ type: 'error', text: err })
                            );
                          }
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
                    >
                      <i className="fa-solid fa-plus"></i>
                      <span>ব্যানার যোগ করুন</span>
                    </button>
                  </div>
                </form>

                {/* Existing Banners List */}
                <div className="space-y-3">
                  {banners.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-6 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                      এখনো কোনো ব্যানার নেই। উপরের ফর্ম থেকে নতুন ব্যানার যোগ করুন।
                    </p>
                  ) : (
                    banners.map((b, idx) => {
                      const isEditing = editingBannerId === b.id;
                      return (
                        <div
                          key={b.id}
                          className={`p-3 rounded-xl border transition-all ${
                            b.status === 'active' ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-200 opacity-80'
                          }`}
                        >
                          {isEditing ? (
                            <div className="space-y-3">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <input
                                  type="text"
                                  value={editBannerTitle}
                                  onChange={(e) => setEditBannerTitle(e.target.value)}
                                  placeholder="ব্যানার শিরোনাম"
                                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold"
                                />
                                <input
                                  type="text"
                                  value={editBannerBadge}
                                  onChange={(e) => setEditBannerBadge(e.target.value)}
                                  placeholder="ব্যাজ টেক্সট (ঐচ্ছিক)"
                                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                                />
                                <input
                                  type="text"
                                  value={editBannerImage}
                                  onChange={(e) => setEditBannerImage(e.target.value)}
                                  placeholder="ছবির লিংক (URL)"
                                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                                />
                                <input
                                  type="text"
                                  value={editBannerLink}
                                  onChange={(e) => setEditBannerLink(e.target.value)}
                                  placeholder="ক্লিক লিংক (ঐচ্ছিক)"
                                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                                />
                              </div>

                              {editBannerImage && (
                                <img
                                  src={editBannerImage}
                                  alt="Edit Preview"
                                  className="w-full h-28 object-cover rounded-lg border border-slate-200"
                                />
                              )}

                              <div className="flex flex-wrap items-center gap-2">
                                <label className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-xs font-bold cursor-pointer flex items-center gap-1.5">
                                  <i className="fa-solid fa-image"></i>
                                  <span>নতুন ছবি আপলোড</span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        readImageAsDataUrl(
                                          file,
                                          2,
                                          (url) => setEditBannerImage(url),
                                          (err) => setBannerFeedback({ type: 'error', text: err })
                                        );
                                      }
                                      e.target.value = '';
                                    }}
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() => handleSaveEditBanner(b.id)}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                                >
                                  <i className="fa-solid fa-check mr-1"></i>সেভ করুন
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingBannerId(null)}
                                  className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold"
                                >
                                  বাতিল
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <img
                                  src={b.image_url}
                                  alt={b.title}
                                  className="w-24 h-14 object-cover rounded-lg border border-slate-200 shrink-0 bg-slate-100"
                                />
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-slate-900 truncate">{b.title}</p>
                                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                    {b.badge && (
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                                        {b.badge}
                                      </span>
                                    )}
                                    <span
                                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                        b.status === 'active'
                                          ? 'bg-emerald-100 text-emerald-700'
                                          : 'bg-slate-200 text-slate-600'
                                      }`}
                                    >
                                      {b.status === 'active' ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                                    </span>
                                  </div>
                                  {b.link && (
                                    <p className="text-[10px] text-slate-400 truncate mt-0.5">{b.link}</p>
                                  )}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleMoveBanner(idx, -1)}
                                  disabled={idx === 0}
                                  className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 text-xs flex items-center justify-center"
                                  title="উপরে নিন"
                                >
                                  <i className="fa-solid fa-arrow-up"></i>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveBanner(idx, 1)}
                                  disabled={idx === banners.length - 1}
                                  className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 text-xs flex items-center justify-center"
                                  title="নিচে নিন"
                                >
                                  <i className="fa-solid fa-arrow-down"></i>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleBannerStatus(b.id)}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${
                                    b.status === 'active'
                                      ? 'bg-amber-100 hover:bg-amber-200 text-amber-800'
                                      : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800'
                                  }`}
                                >
                                  {b.status === 'active' ? 'বন্ধ করুন' : 'চালু করুন'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => startEditBanner(b)}
                                  className="px-2.5 py-1.5 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-800 text-[11px] font-bold"
                                >
                                  <i className="fa-solid fa-pen mr-1"></i>এডিট
                                </button>
                                {confirmDeleteBannerId === b.id ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteBanner(b.id)}
                                      className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold"
                                    >
                                      নিশ্চিত
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteBannerId(null)}
                                      className="px-2 py-1.5 rounded-lg bg-slate-200 text-slate-700 text-[11px] font-bold"
                                    >
                                      না
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteBannerId(b.id)}
                                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold"
                                  >
                                    <i className="fa-solid fa-trash"></i>
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Notice Editor */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <h3 className="text-xs font-bold text-slate-800">পপআপ নোটিশ বার্তা:</h3>
                <input
                  type="text"
                  value={notice.title}
                  onChange={(e) => store.saveNotice({ ...notice, title: e.target.value })}
                  placeholder="নোটিশ শিরোনাম"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                />
                <textarea
                  rows={3}
                  value={notice.message}
                  onChange={(e) => store.saveNotice({ ...notice, message: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 text-xs text-slate-700 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notice.is_active}
                      onChange={(e) => store.saveNotice({ ...notice, is_active: e.target.checked })}
                      className="accent-blue-600"
                    />
                    <span>নোটিশ সক্রিয় রাখুন</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      store.saveNotice({ ...notice });
                      setNoticeFeedback('নোটিশ আপডেট সেভ হয়েছে!');
                      window.setTimeout(() => setNoticeFeedback(null), 3000);
                    }}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg"
                  >
                    সেভ করুন
                  </button>
                  {noticeFeedback && (
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-lg">
                      {noticeFeedback}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 9. SETTINGS */}
          {activeTab === 'settings' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">ওয়েবসাইট সেটিংস ও পেআউট কনফিগারেশন</h2>
                <p className="text-xs text-slate-500">মিনিমাম ক্যাশআউট, রেফার বোনাস এবং হেল্পলাইন পরিবর্তন</p>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">সাইটের নাম</label>
                    <input
                      type="text"
                      value={siteForm.site_name}
                      onChange={(e) => setSiteForm({ ...siteForm, site_name: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">ডেভেলপার ক্রেডিট</label>
                    <input
                      type="text"
                      value={siteForm.developer_credit}
                      onChange={(e) => setSiteForm({ ...siteForm, developer_credit: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">সর্বনিম্ন উইথড্র (টাকা)</label>
                    <input
                      type="number"
                      value={siteForm.min_withdrawal}
                      onChange={(e) => setSiteForm({ ...siteForm, min_withdrawal: parseFloat(e.target.value) || 50 })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">উইথড্র ফি (%)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={siteForm.withdrawal_fee_pct}
                      onChange={(e) => setSiteForm({ ...siteForm, withdrawal_fee_pct: parseFloat(e.target.value) || 2 })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">রেফারেল বোনাস (টাকা)</label>
                    <input
                      type="number"
                      value={siteForm.referral_bonus}
                      onChange={(e) => setSiteForm({ ...siteForm, referral_bonus: parseFloat(e.target.value) || 40 })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    ভেরিফিকেশন পেমেন্ট গেটওয়ে লিংক (Paymently)
                  </label>
                  <input
                    type="url"
                    value={siteForm.verification_payment_url || ''}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        verification_payment_url: e.target.value,
                      })
                    }
                    placeholder="https://easyearningbd.paymently.io/paymentlink/pay/..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">বিকাশ পেমেন্ট নাম্বার</label>
                    <input
                      type="text"
                      value={siteForm.payment_numbers.bkash}
                      onChange={(e) =>
                        setSiteForm({
                          ...siteForm,
                          payment_numbers: { ...siteForm.payment_numbers, bkash: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">নগদ পেমেন্ট নাম্বার</label>
                    <input
                      type="text"
                      value={siteForm.payment_numbers.nagad}
                      onChange={(e) =>
                        setSiteForm({
                          ...siteForm,
                          payment_numbers: { ...siteForm.payment_numbers, nagad: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">রকেট পেমেন্ট নাম্বার</label>
                    <input
                      type="text"
                      value={siteForm.payment_numbers.rocket}
                      onChange={(e) =>
                        setSiteForm({
                          ...siteForm,
                          payment_numbers: { ...siteForm.payment_numbers, rocket: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                </div>

                {/* GMAIL MARKETING CONFIGURATION */}
                <div className="pt-3 border-t border-slate-200">
                  <h3 className="text-xs font-bold text-slate-800 mb-2 flex items-center gap-1.5">
                    <i className="fa-solid fa-envelope text-red-500"></i>
                    <span>জিমেইল সেল ও মার্কেটিং কনফিগারেশন:</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">প্রতি জিমেইল রেট (টাকা)</label>
                      <input
                        type="number"
                        step="0.5"
                        value={siteForm.gmail_sell_price ?? 14}
                        onChange={(e) =>
                          setSiteForm({
                            ...siteForm,
                            gmail_sell_price: parseFloat(e.target.value) || 14,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">দৈনিক লিমিট (টি)</label>
                      <input
                        type="number"
                        value={siteForm.gmail_daily_limit ?? 1000}
                        onChange={(e) =>
                          setSiteForm({
                            ...siteForm,
                            gmail_daily_limit: parseInt(e.target.value) || 1000,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">আজকের রিকোয়ার্ড পাসওয়ার্ড</label>
                      <input
                        type="text"
                        value={siteForm.gmail_today_password || '@first212'}
                        onChange={(e) =>
                          setSiteForm({
                            ...siteForm,
                            gmail_today_password: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">ইউটিউব টিউটোরিয়াল লিংক</label>
                      <input
                        type="url"
                        value={siteForm.gmail_tutorial_url || ''}
                        onChange={(e) =>
                          setSiteForm({
                            ...siteForm,
                            gmail_tutorial_url: e.target.value,
                          })
                        }
                        placeholder="https://youtu.be/..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">রিপোর্ট টাইম টেক্সট</label>
                      <input
                        type="text"
                        value={siteForm.gmail_report_time || '২-৩ দিন'}
                        onChange={(e) =>
                          setSiteForm({
                            ...siteForm,
                            gmail_report_time: e.target.value,
                          })
                        }
                        placeholder="যেমন: ২-৩ দিন"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* FACEBOOK MARKETING CONFIGURATION */}
                <div className="pt-3 border-t border-slate-200">
                  <h3 className="text-xs font-bold text-slate-800 mb-2 flex items-center gap-1.5">
                    <i className="fa-brands fa-facebook text-blue-700"></i>
                    <span>ফেসবুক সেল ও মার্কেটিং কনফিগারেশন:</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">প্রতি ID রেট (টাকা)</label>
                      <input
                        type="number"
                        step="0.5"
                        value={siteForm.fb_sell_price ?? 3}
                        onChange={(e) =>
                          setSiteForm({
                            ...siteForm,
                            fb_sell_price: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">আপনার লিমিট (টি)</label>
                      <input
                        type="number"
                        value={siteForm.fb_daily_limit ?? 200}
                        onChange={(e) =>
                          setSiteForm({
                            ...siteForm,
                            fb_daily_limit: parseInt(e.target.value) || 200,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">আজকের পাসওয়ার্ড</label>
                      <input
                        type="text"
                        value={siteForm.fb_today_password || '@easybd2026'}
                        onChange={(e) =>
                          setSiteForm({
                            ...siteForm,
                            fb_today_password: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">রিপোর্ট টাইম</label>
                      <input
                        type="text"
                        value={siteForm.fb_report_time || '২–৩ দিন'}
                        onChange={(e) =>
                          setSiteForm({
                            ...siteForm,
                            fb_report_time: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* Ad View Settings */}
                <div className="p-4 bg-orange-50/70 rounded-2xl border border-orange-200 space-y-3">
                  <h3 className="text-xs font-bold text-orange-900 flex items-center gap-1.5">
                    <i className="fa-solid fa-rectangle-ad"></i>
                    <span>এড ভিউ কনফিগারেশন (Ad View):</span>
                  </h3>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">বিজ্ঞাপন লিংক (Direct Link URL)</label>
                    <input
                      type="text"
                      value={siteForm.ad_view_url || ''}
                      onChange={(e) =>
                        setSiteForm({
                          ...siteForm,
                          ad_view_url: e.target.value,
                        })
                      }
                      placeholder="https://asiafilm.org/..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">প্রতি এডে আয় (৳)</label>
                      <input
                        type="number"
                        step="0.05"
                        min="0.05"
                        value={siteForm.ad_view_reward ?? 0.2}
                        onChange={(e) =>
                          setSiteForm({
                            ...siteForm,
                            ad_view_reward: parseFloat(e.target.value) || 0.2,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">দৈনিক লিমিট (টি)</label>
                      <input
                        type="number"
                        min="1"
                        value={siteForm.ad_view_daily_limit ?? 10}
                        onChange={(e) =>
                          setSiteForm({
                            ...siteForm,
                            ad_view_daily_limit: parseInt(e.target.value, 10) || 10,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">অপেক্ষার সময় (সেকেন্ড)</label>
                      <input
                        type="number"
                        min="5"
                        value={siteForm.ad_view_wait_seconds ?? 15}
                        onChange={(e) =>
                          setSiteForm({
                            ...siteForm,
                            ad_view_wait_seconds: parseInt(e.target.value, 10) || 15,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95"
                  >
                    সেটিংস সংরক্ষণ করুন
                  </button>
                  {logoFeedback && (
                    <span
                      className={`text-xs font-bold px-3 py-1.5 rounded-xl ${
                        logoFeedback.type === 'success'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {logoFeedback.text}
                    </span>
                  )}
                </div>
              </form>
            </div>
          )}

          {/* 10. SUPABASE SQL & SETUP */}
          {activeTab === 'sql' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Supabase ডাটাবেজ ইন্টিগ্রেশন ও SQL স্ক্রিপ্ট</h2>
                <p className="text-xs text-slate-500">আপনার Supabase প্রজেক্টে ২২টি টেবিল ও RLS তৈরি করতে নিচের নির্দেশনা অনুসরণ করুন</p>
              </div>

              {/* Active Configured Status */}
              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center text-lg font-bold">
                    <i className="fa-solid fa-cloud-arrow-up"></i>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      <h3 className="text-xs font-bold text-emerald-950">Supabase প্রজেক্ট সফলভাবে সংযুক্ত</h3>
                    </div>
                    <p className="text-[11px] text-emerald-800 font-mono mt-0.5">{sbUrl}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-emerald-200 text-emerald-900 text-[10px] font-bold">
                    Active Client Config
                  </span>
                </div>
              </div>

              {/* Direct Supabase Credentials Tester */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800">Supabase API ক্রেডেনশিয়াল ও কানেকশন টেস্ট:</h3>
                  <span className="text-[10px] text-slate-500 font-mono">v2.119.0 Client</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Project URL</label>
                    <input
                      type="url"
                      placeholder="VITE_SUPABASE_URL (যেমন: https://xyz.supabase.co)"
                      value={sbUrl}
                      onChange={(e) => setSbUrl(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">Publishable / Anon Public Key</label>
                    <input
                      type="text"
                      placeholder="VITE_SUPABASE_ANON_KEY (sb_publishable_...)"
                      value={sbKey}
                      onChange={(e) => setSbKey(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    onClick={handleTestSupabase}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all active:scale-95 flex items-center gap-1.5"
                  >
                    <i className="fa-solid fa-satellite-dish"></i>
                    <span>কানেকশন টেস্ট করুন</span>
                  </button>
                  <button
                    onClick={() => {
                      localStorage.setItem('supabase_custom_url', sbUrl);
                      localStorage.setItem('supabase_custom_key', sbKey);
                      alert('Supabase ক্রেডেনশিয়াল লোকাল স্টোরেজে সফলভাবে সেভ করা হয়েছে!');
                    }}
                    className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl transition-all active:scale-95 flex items-center gap-1.5"
                  >
                    <i className="fa-solid fa-floppy-disk"></i>
                    <span>সেটিংস সেভ করুন</span>
                  </button>
                </div>

                {sbTestResult && (
                  <div className={`p-3 rounded-xl font-semibold text-xs border ${
                    sbTestResult.includes('সফল')
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                      : 'bg-amber-50 text-amber-900 border-amber-200'
                  }`}>
                    {sbTestResult}
                  </div>
                )}
              </div>

              {/* Instructions & Direct Copy */}
              <div className="p-4 bg-blue-50 rounded-2xl border border-blue-200 text-xs text-blue-900 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold flex items-center gap-1.5">
                    <i className="fa-solid fa-circle-info"></i>
                    <span>Supabase SQL Editor-এ রান করার নিয়ম:</span>
                  </span>
                  <a
                    href="https://supabase.com/dashboard/project/vdidrydxmfdmhugkdofe/sql/new"
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-lg shadow-xs transition-all flex items-center gap-1"
                  >
                    <span>Supabase SQL Editor ওপেন করুন</span>
                    <i className="fa-solid fa-arrow-up-right-from-square text-[9px]"></i>
                  </a>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-700 leading-relaxed">
                  <li>আপনার Supabase ড্যাশবোর্ডে (<a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer" className="text-blue-700 underline font-bold">supabase.com/dashboard</a>) যান।</li>
                  <li>বামের মেন্যু থেকে <strong>SQL Editor</strong>-এ ক্লিক করুন এবং একটি <strong>New query</strong> খুলুন।</li>
                  <li>প্রজেক্টের <code className="bg-white px-1.5 py-0.5 rounded font-mono font-bold text-blue-900 border border-blue-200">/supabase/schema.sql</code> ফাইলের সম্পূর্ণ কোড কপি করে পেস্ট করুন।</li>
                  <li>সবুজ <strong>Run</strong> বাটনে ক্লিক করুন। এটি সকল পুরনো কনস্ট্রেইন্ট ড্রপ করে একসাথে ২৩টি টেবিল, ওয়ালেট লেজার, RLS পলিসি এবং সিড ডাটা তৈরি করে দেবে।</li>
                </ol>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
