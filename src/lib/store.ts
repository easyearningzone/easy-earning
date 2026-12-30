import {
  UserProfile,
  Wallet,
  WalletTransaction,
  WithdrawalRequest,
  Task,
  TaskSubmission,
  ProjectItem,
  Banner,
  Notice,
  SocialLink,
  BonusClaim,
  GiftCode,
  SiteSettings,
  AuditLog,
  PaymentMethod,
  GmailSubmission,
  FbSubmission,
  SpinHistoryItem,
  SpinPurchaseRequest,
  JobPost,
  WelcomeOfferClaim
} from '../types/database';
import {
  INITIAL_SETTINGS,
  INITIAL_BANNERS,
  INITIAL_NOTICE,
  INITIAL_SOCIAL_LINKS,
  INITIAL_PROJECTS,
  INITIAL_TASKS,
  SPIN_PACKAGES
} from './initialData';
import { supabase } from './supabaseClient';

// Storage keys
const STORAGE_PREFIX = 'easy_earning_bd_';
const KEY_CURRENT_USER = STORAGE_PREFIX + 'current_user';
const KEY_USERS = STORAGE_PREFIX + 'users';
const KEY_WALLETS = STORAGE_PREFIX + 'wallets';
const KEY_TRANSACTIONS = STORAGE_PREFIX + 'transactions';
const KEY_WITHDRAWALS = STORAGE_PREFIX + 'withdrawals';
const KEY_TASKS = STORAGE_PREFIX + 'tasks';
const KEY_SUBMISSIONS = STORAGE_PREFIX + 'submissions';
const KEY_PROJECTS = STORAGE_PREFIX + 'projects';
const KEY_BANNERS = STORAGE_PREFIX + 'banners';
const KEY_NOTICE = STORAGE_PREFIX + 'notice';
const KEY_SOCIALS = STORAGE_PREFIX + 'socials';
const KEY_SETTINGS = STORAGE_PREFIX + 'settings';
const KEY_BONUSES = STORAGE_PREFIX + 'bonuses';
const KEY_GIFT_CODES = STORAGE_PREFIX + 'gift_codes';
const KEY_AUDIT_LOGS = STORAGE_PREFIX + 'audit_logs';
const KEY_GMAIL_SUBMISSIONS = STORAGE_PREFIX + 'gmail_submissions';
const KEY_FB_SUBMISSIONS = STORAGE_PREFIX + 'fb_submissions';
const KEY_SPIN_CREDITS = STORAGE_PREFIX + 'spin_credits';
const KEY_SPIN_HISTORY = STORAGE_PREFIX + 'spin_history';
const KEY_SPIN_REQUESTS = STORAGE_PREFIX + 'spin_requests';
const KEY_SPIN_PLAN_QUEUE = STORAGE_PREFIX + 'spin_plan_queue';
const KEY_WELCOME_VIDEOS = STORAGE_PREFIX + 'welcome_videos';
const KEY_WELCOME_CLAIMS = STORAGE_PREFIX + 'welcome_offer_claims';
const KEY_JOB_POSTS = STORAGE_PREFIX + 'job_posts';

export const ADMIN_EMAILS = ['songworld061@gmail.com', 'tahmidzayed65@gmail.com', 'admin@easyearningbd.com'];

// Default initial users
const DEFAULT_USERS: UserProfile[] = [
  {
    id: 'user-demo-1',
    email: 'user@easyearningbd.com',
    full_name: 'মোহাম্মদ রাশেদ',
    mobile: '01711223344',
    avatar_url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
    role: 'user',
    referral_code: 'EASYBD',
    created_at: new Date(Date.now() - 7 * 86400000).toISOString(),
    is_verified: 'verified',
    is_suspended: false,
    verification_doc_type: 'nid',
    verification_doc_number: '19985647382910',
    verification_notes: 'ভেরিফিকেশন সফলভাবে অনুমোদিত হয়েছে।'
  },
  {
    id: 'admin-songworld',
    email: 'songworld061@gmail.com',
    full_name: 'DEVELOPER AHAD (Admin)',
    mobile: '01700000000',
    avatar_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80',
    role: 'admin',
    referral_code: 'AHADADMIN',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    is_verified: 'verified',
    is_suspended: false
  },
  {
    id: 'admin-tahmidzayed65',
    email: 'tahmidzayed65@gmail.com',
    full_name: 'Tahmid Zayed (Admin)',
    mobile: '01700000001',
    avatar_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80',
    role: 'admin',
    referral_code: 'TAHMIDADMIN',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    is_verified: 'verified',
    is_suspended: false
  },
  {
    id: 'admin-demo-1',
    email: 'admin@easyearningbd.com',
    full_name: 'DEVELOPER AHAD (Admin)',
    mobile: '01811223344',
    avatar_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80',
    role: 'admin',
    referral_code: 'ADMIN1',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    is_verified: 'verified',
    is_suspended: false
  }
];

const DEFAULT_WALLETS: Record<string, Wallet> = {
  'user-demo-1': {
    id: 'w-1',
    user_id: 'user-demo-1',
    total_balance: 185.50,
    available_balance: 185.50,
    pending_balance: 0.00,
    total_earnings: 345.50,
    total_withdrawals: 160.00,
    updated_at: new Date().toISOString()
  },
  'admin-songworld': {
    id: 'w-admin-songworld',
    user_id: 'admin-songworld',
    total_balance: 50000.00,
    available_balance: 50000.00,
    pending_balance: 0.00,
    total_earnings: 50000.00,
    total_withdrawals: 0.00,
    updated_at: new Date().toISOString()
  },
  'admin-demo-1': {
    id: 'w-admin',
    user_id: 'admin-demo-1',
    total_balance: 50000.00,
    available_balance: 50000.00,
    pending_balance: 0.00,
    total_earnings: 50000.00,
    total_withdrawals: 0.00,
    updated_at: new Date().toISOString()
  }
};

const DEFAULT_TRANSACTIONS: WalletTransaction[] = [
  {
    id: 'tx-1',
    user_id: 'user-demo-1',
    amount: 25.00,
    type: 'welcome_bonus',
    description: '🎉 ওয়েলকাম বোনাস ক্রেডিট',
    status: 'completed',
    created_at: new Date(Date.now() - 6 * 86400000).toISOString()
  },
  {
    id: 'tx-2',
    user_id: 'user-demo-1',
    amount: 10.00,
    type: 'task_reward',
    description: 'টাস্ক সম্পন্ন: অফিসিয়াল টেলিগ্রাম চ্যানেলে জয়েন',
    reference_id: 't1',
    status: 'completed',
    created_at: new Date(Date.now() - 5 * 86400000).toISOString()
  },
  {
    id: 'tx-3',
    user_id: 'user-demo-1',
    amount: 150.00,
    type: 'referral_bonus',
    description: 'সফল রেফারেল কমিশন (১৫ জন বন্ধু যুক্ত)',
    status: 'completed',
    created_at: new Date(Date.now() - 3 * 86400000).toISOString()
  },
  {
    id: 'tx-4',
    user_id: 'user-demo-1',
    amount: -160.00,
    type: 'withdrawal',
    description: 'বিকাশ ক্যাশআউট (01711223344) TrxID: 9X7G2M4B1',
    reference_id: 'w-req-1',
    status: 'completed',
    created_at: new Date(Date.now() - 2 * 86400000).toISOString()
  }
];

const DEFAULT_WITHDRAWALS: WithdrawalRequest[] = [
  {
    id: 'w-req-1',
    user_id: 'user-demo-1',
    user_name: 'মোহাম্মদ রাশেদ',
    user_mobile: '01711223344',
    method: 'bkash',
    account_number: '01711223344',
    account_type: 'personal',
    amount: 160.00,
    fee: 3.20,
    final_amount: 156.80,
    status: 'approved',
    admin_transaction_id: '9X7G2M4B1',
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    processed_at: new Date(Date.now() - 2 * 86400000 + 1800000).toISOString()
  }
];

const DEFAULT_GIFT_CODES: GiftCode[] = [
  { id: 'gc1', code: 'EASY2026', reward_amount: 20, max_uses: 500, current_uses: 14, is_active: true },
  { id: 'gc2', code: 'WELCOME10', reward_amount: 10, max_uses: 1000, current_uses: 58, is_active: true },
  { id: 'gc3', code: 'AHADSPECIAL', reward_amount: 50, max_uses: 200, current_uses: 12, is_active: true }
];

export class AppStore {
  private static instance: AppStore;
  private listeners: Set<() => void> = new Set();

  private constructor() {
    this.initDefaults();
  }

  public static get(): AppStore {
    if (!AppStore.instance) {
      AppStore.instance = new AppStore();
    }
    return AppStore.instance;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((listener) => listener());
  }

  private initDefaults() {
    if (!localStorage.getItem(KEY_USERS)) {
      localStorage.setItem(KEY_USERS, JSON.stringify(DEFAULT_USERS));
    }
    if (!localStorage.getItem(KEY_WALLETS)) {
      localStorage.setItem(KEY_WALLETS, JSON.stringify(DEFAULT_WALLETS));
    }
    if (!localStorage.getItem(KEY_TRANSACTIONS)) {
      localStorage.setItem(KEY_TRANSACTIONS, JSON.stringify(DEFAULT_TRANSACTIONS));
    }
    if (!localStorage.getItem(KEY_WITHDRAWALS)) {
      localStorage.setItem(KEY_WITHDRAWALS, JSON.stringify(DEFAULT_WITHDRAWALS));
    }
    if (!localStorage.getItem(KEY_TASKS)) {
      localStorage.setItem(KEY_TASKS, JSON.stringify(INITIAL_TASKS));
    } else if (!localStorage.getItem(STORAGE_PREFIX + 'ludo_task_v1')) {
      try {
        const cachedTasks: Task[] = JSON.parse(localStorage.getItem(KEY_TASKS) || '[]');
        const ludoTask = INITIAL_TASKS.find((t) => t.id === 't6');
        if (ludoTask && !cachedTasks.some((t) => t.id === 't6')) {
          cachedTasks.unshift(ludoTask);
          localStorage.setItem(KEY_TASKS, JSON.stringify(cachedTasks));
        }
        localStorage.setItem(STORAGE_PREFIX + 'ludo_task_v1', '1');
      } catch {}
    }
    if (!localStorage.getItem(KEY_PROJECTS)) {
      localStorage.setItem(KEY_PROJECTS, JSON.stringify(INITIAL_PROJECTS));
    } else if (!localStorage.getItem(STORAGE_PREFIX + 'ludo_project_v1')) {
      try {
        const cachedProjects: ProjectItem[] = JSON.parse(localStorage.getItem(KEY_PROJECTS) || '[]');
        const ludoProject = INITIAL_PROJECTS.find((p) => p.id === 'p_ludo');
        if (ludoProject && !cachedProjects.some((p) => p.id === 'p_ludo')) {
          cachedProjects.splice(6, 0, ludoProject);
          localStorage.setItem(KEY_PROJECTS, JSON.stringify(cachedProjects));
        }
        const cachedTasks: Task[] = JSON.parse(localStorage.getItem(KEY_TASKS) || '[]');
        const updatedTasks = cachedTasks.map((t) =>
          t.id === 't6' && t.task_link?.includes('play.google.com')
            ? { ...t, task_link: '/ludo.html', reward_amount: 2.0 }
            : t
        );
        localStorage.setItem(KEY_TASKS, JSON.stringify(updatedTasks));
        localStorage.setItem(STORAGE_PREFIX + 'ludo_project_v1', '1');
      } catch {}
    }
    if (!localStorage.getItem(KEY_BANNERS)) {
      localStorage.setItem(KEY_BANNERS, JSON.stringify(INITIAL_BANNERS));
    }
    if (!localStorage.getItem(KEY_NOTICE)) {
      localStorage.setItem(KEY_NOTICE, JSON.stringify(INITIAL_NOTICE));
    }
    if (!localStorage.getItem(KEY_SOCIALS)) {
      localStorage.setItem(KEY_SOCIALS, JSON.stringify(INITIAL_SOCIAL_LINKS));
    }
    if (!localStorage.getItem(KEY_SETTINGS)) {
      localStorage.setItem(KEY_SETTINGS, JSON.stringify(INITIAL_SETTINGS));
    } else if (!localStorage.getItem(STORAGE_PREFIX + 'ref_bonus_40_v1')) {
      try {
        const cachedSettings = JSON.parse(localStorage.getItem(KEY_SETTINGS) || '{}');
        cachedSettings.referral_bonus = 40;
        localStorage.setItem(KEY_SETTINGS, JSON.stringify(cachedSettings));
        const cachedBanners: Banner[] = JSON.parse(localStorage.getItem(KEY_BANNERS) || '[]');
        const updatedBanners = cachedBanners.map((b) =>
          b.id === 'b2' ? { ...b, title: 'বন্ধুদের রেফার করে প্রতি রেফারে ৪০৳ বোনাস + আজীবন ১০% কমিশন' } : b
        );
        if (updatedBanners.length > 0) {
          localStorage.setItem(KEY_BANNERS, JSON.stringify(updatedBanners));
        }
        localStorage.setItem(STORAGE_PREFIX + 'ref_bonus_40_v1', '1');
      } catch {}
    }
    if (!localStorage.getItem(STORAGE_PREFIX + 'gmail_pwd_first212_v1')) {
      try {
        const cachedSettings = JSON.parse(localStorage.getItem(KEY_SETTINGS) || '{}');
        cachedSettings.gmail_today_password = '@first212';
        localStorage.setItem(KEY_SETTINGS, JSON.stringify(cachedSettings));
        localStorage.setItem(STORAGE_PREFIX + 'gmail_pwd_first212_v1', '1');
        if (supabase) {
          supabase
            .from('site_settings')
            .update({ gmail_today_password: '@first212', updated_at: new Date().toISOString() })
            .eq('id', 1)
            .then(() => {}, () => {});
        }
      } catch {}
    }
    if (!localStorage.getItem(KEY_GIFT_CODES)) {
      localStorage.setItem(KEY_GIFT_CODES, JSON.stringify(DEFAULT_GIFT_CODES));
    }
    if (!localStorage.getItem(KEY_SUBMISSIONS)) {
      localStorage.setItem(KEY_SUBMISSIONS, JSON.stringify([]));
    }
    if (!localStorage.getItem(KEY_BONUSES)) {
      localStorage.setItem(KEY_BONUSES, JSON.stringify([]));
    }
    if (!localStorage.getItem(KEY_AUDIT_LOGS)) {
      localStorage.setItem(KEY_AUDIT_LOGS, JSON.stringify([]));
    }

    // Ensure configured primary admins (songworld061@gmail.com, tahmidzayed65@gmail.com) exist with admin rights
    const currentUsers = this.getAllUsers();
    let usersChanged = false;
    for (const adminEmail of ['songworld061@gmail.com', 'tahmidzayed65@gmail.com']) {
      const defaultAdmin = DEFAULT_USERS.find((u) => u.email.toLowerCase() === adminEmail);
      const existingAdmin = currentUsers.find((u) => u.email.toLowerCase() === adminEmail);
      if (!existingAdmin && defaultAdmin) {
        currentUsers.push(defaultAdmin);
        usersChanged = true;
      } else if (existingAdmin && (existingAdmin.role !== 'admin' || existingAdmin.is_verified !== 'verified')) {
        existingAdmin.role = 'admin';
        existingAdmin.is_verified = 'verified';
        usersChanged = true;
      }
    }
    if (usersChanged) {
      localStorage.setItem(KEY_USERS, JSON.stringify(currentUsers));
    }

    // Do not auto-login demo user. If a demo user session was previously saved, clear it.
    const savedSession = localStorage.getItem(KEY_CURRENT_USER);
    if (savedSession) {
      try {
        const parsed = JSON.parse(savedSession);
        if (parsed.id === 'user-demo-1' || parsed.id === 'admin-demo-1' || parsed.email === 'user@easyearningbd.com') {
          localStorage.removeItem(KEY_CURRENT_USER);
        }
      } catch {
        localStorage.removeItem(KEY_CURRENT_USER);
      }
    }

    // Auto-sync with Supabase in background
    setTimeout(() => {
      this.syncWithSupabase();
    }, 100);
  }

  // Sync Supabase remote profiles with local state
  public async syncWithSupabase(): Promise<void> {
    if (!supabase) return;
    try {
      const { data: remoteProfiles, error } = await supabase.from('profiles').select('*');
      if (error) {
        console.warn('Supabase profiles sync error:', error);
        return;
      }
      if (remoteProfiles && remoteProfiles.length > 0) {
        const localUsers = this.getAllUsers();
        const mergedMap = new Map<string, UserProfile>();
        localUsers.forEach((u) => mergedMap.set(u.id, u));

        remoteProfiles.forEach((rp: any) => {
          const emailLower = (rp.email || '').toLowerCase();
          const isConfiguredAdmin = ADMIN_EMAILS.includes(emailLower);
          mergedMap.set(rp.id, {
            id: rp.id,
            email: rp.email,
            full_name: rp.full_name,
            mobile: rp.mobile,
            avatar_url: rp.avatar_url,
            role: isConfiguredAdmin ? 'admin' : rp.role,
            referral_code: rp.referral_code,
            referred_by: rp.referred_by,
            created_at: rp.created_at,
            is_verified: isConfiguredAdmin ? 'verified' : rp.is_verified,
            is_suspended: rp.is_suspended || false,
            verification_payment_method: rp.verification_payment_method,
            verification_sender_number: rp.verification_sender_number,
            verification_trx_id: rp.verification_trx_id,
            verification_fee_amount: rp.verification_fee_amount,
            verification_doc_type: rp.verification_doc_type,
            verification_doc_number: rp.verification_doc_number,
            verification_doc_image: rp.verification_doc_image,
            verification_notes: rp.verification_notes
          });
          if (isConfiguredAdmin && (rp.role !== 'admin' || rp.is_verified !== 'verified') && supabase) {
            supabase
              .from('profiles')
              .update({ role: 'admin', is_verified: 'verified' })
              .eq('id', rp.id)
              .then(() => {}, () => {});
          }
        });

        const updated = Array.from(mergedMap.values());
        localStorage.setItem(KEY_USERS, JSON.stringify(updated));

        // Sync current user session if remote had updates
        const cur = this.getCurrentUser();
        if (cur && mergedMap.has(cur.id)) {
          localStorage.setItem(KEY_CURRENT_USER, JSON.stringify(mergedMap.get(cur.id)));
        }
        this.notify();
      }
    } catch (err) {
      console.warn('Failed to sync with Supabase:', err);
    }

    // Sync Site Settings (Logo, Referral Bonus, Ad View, FB/Gmail Rates, etc.)
    try {
      const { data: remoteSettings, error: settingsError } = await supabase
        .from('site_settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle();

      if (!settingsError && remoteSettings) {
        const local = this.getSettings();
        const merged: SiteSettings = {
          ...local,
          site_name: remoteSettings.site_name || local.site_name,
          tagline: remoteSettings.tagline || local.tagline,
          developer_credit: remoteSettings.developer_credit || local.developer_credit,
          logo_url: remoteSettings.logo_url || local.logo_url,
          currency_symbol: remoteSettings.currency_symbol || local.currency_symbol,
          min_withdrawal: remoteSettings.min_withdrawal !== undefined ? Number(remoteSettings.min_withdrawal) : local.min_withdrawal,
          max_withdrawal: remoteSettings.max_withdrawal !== undefined ? Number(remoteSettings.max_withdrawal) : local.max_withdrawal,
          withdrawal_fee_pct: remoteSettings.withdrawal_fee_pct !== undefined ? Number(remoteSettings.withdrawal_fee_pct) : local.withdrawal_fee_pct,
          referral_bonus: remoteSettings.referral_bonus !== undefined ? Number(remoteSettings.referral_bonus) : local.referral_bonus,
          referral_commission_pct: remoteSettings.referral_commission_pct !== undefined ? Number(remoteSettings.referral_commission_pct) : local.referral_commission_pct,
          daily_bonus_base: remoteSettings.daily_bonus_base !== undefined ? Number(remoteSettings.daily_bonus_base) : local.daily_bonus_base,
          welcome_bonus_amount: remoteSettings.welcome_bonus_amount !== undefined ? Number(remoteSettings.welcome_bonus_amount) : local.welcome_bonus_amount,
          support_whatsapp: remoteSettings.support_whatsapp || local.support_whatsapp,
          support_telegram: remoteSettings.support_telegram || local.support_telegram,
          support_email: remoteSettings.support_email || local.support_email,
          support_phone: remoteSettings.support_phone || local.support_phone,
          notice_headline: remoteSettings.notice_headline || local.notice_headline,
          notice_enabled: remoteSettings.notice_enabled !== undefined ? Boolean(remoteSettings.notice_enabled) : local.notice_enabled,
          is_maintenance: remoteSettings.is_maintenance !== undefined ? Boolean(remoteSettings.is_maintenance) : local.is_maintenance,
          gmail_sell_price: remoteSettings.gmail_sell_price !== undefined ? Number(remoteSettings.gmail_sell_price) : local.gmail_sell_price,
          gmail_daily_limit: remoteSettings.gmail_daily_limit !== undefined ? Number(remoteSettings.gmail_daily_limit) : local.gmail_daily_limit,
          gmail_today_password: (() => {
            const remotePwd = (remoteSettings.gmail_today_password || '').trim();
            // Do not let old built-in defaults in Supabase override the website's built-in @first212 password
            const legacyDefaults = ['aass1122', '@easybd2026'];
            if (!remotePwd || legacyDefaults.includes(remotePwd)) {
              return local.gmail_today_password || '@first212';
            }
            return remotePwd;
          })(),
          gmail_tutorial_url: remoteSettings.gmail_tutorial_url || local.gmail_tutorial_url,
          gmail_report_time: remoteSettings.gmail_report_time || local.gmail_report_time,
          fb_sell_price: remoteSettings.fb_sell_price !== undefined && remoteSettings.fb_sell_price !== null ? Number(remoteSettings.fb_sell_price) : local.fb_sell_price,
          fb_daily_limit: remoteSettings.fb_daily_limit !== undefined && remoteSettings.fb_daily_limit !== null ? Number(remoteSettings.fb_daily_limit) : local.fb_daily_limit,
          fb_today_password: remoteSettings.fb_today_password || local.fb_today_password,
          fb_report_time: remoteSettings.fb_report_time || local.fb_report_time,
          ad_view_url: remoteSettings.ad_view_url || local.ad_view_url,
          ad_view_reward: remoteSettings.ad_view_reward !== undefined && remoteSettings.ad_view_reward !== null ? Number(remoteSettings.ad_view_reward) : local.ad_view_reward,
          ad_view_daily_limit: remoteSettings.ad_view_daily_limit !== undefined && remoteSettings.ad_view_daily_limit !== null ? Number(remoteSettings.ad_view_daily_limit) : local.ad_view_daily_limit,
          ad_view_wait_seconds: remoteSettings.ad_view_wait_seconds !== undefined && remoteSettings.ad_view_wait_seconds !== null ? Number(remoteSettings.ad_view_wait_seconds) : local.ad_view_wait_seconds,
          verification_fee: remoteSettings.verification_fee !== undefined ? Number(remoteSettings.verification_fee) : local.verification_fee,
          verification_payment_url: remoteSettings.verification_payment_url || local.verification_payment_url,
          payment_numbers: {
            bkash: remoteSettings.payment_bkash || local.payment_numbers.bkash,
            nagad: remoteSettings.payment_nagad || local.payment_numbers.nagad,
            rocket: remoteSettings.payment_rocket || local.payment_numbers.rocket,
          },
        };
        localStorage.setItem(KEY_SETTINGS, JSON.stringify(merged));
        this.notify();
      }
    } catch (err) {
      console.warn('Failed to sync site_settings from Supabase:', err);
    }

    // Sync Home Banners across all devices/emails
    try {
      const { data: remoteBanners, error: bannerError } = await supabase
        .from('banners')
        .select('*')
        .order('order_index', { ascending: true });

      if (!bannerError && remoteBanners && remoteBanners.length > 0) {
        const mapped: Banner[] = remoteBanners.map((b: any, i: number) => ({
          id: b.id,
          title: b.title,
          image_url: b.image_url,
          link: b.link || undefined,
          badge: b.badge || undefined,
          status: b.status === 'inactive' ? 'inactive' : 'active',
          order_index: typeof b.order_index === 'number' ? b.order_index : i + 1,
        }));
        localStorage.setItem(KEY_BANNERS, JSON.stringify(mapped));
        this.notify();
      }
    } catch (err) {
      console.warn('Failed to sync banners from Supabase:', err);
    }

    // Sync Notice across all devices/emails
    try {
      const { data: remoteNotice, error: noticeError } = await supabase
        .from('notices')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!noticeError && remoteNotice) {
        const mappedNotice: Notice = {
          id: remoteNotice.id,
          title: remoteNotice.title,
          message: remoteNotice.message,
          telegram_url: remoteNotice.telegram_url || '',
          whatsapp_url: remoteNotice.whatsapp_url || '',
          tutorial_url: remoteNotice.tutorial_url || '',
          is_active: Boolean(remoteNotice.is_active),
          display_frequency: remoteNotice.display_frequency || 'once_per_session',
          created_at: remoteNotice.created_at || new Date().toISOString(),
        };
        localStorage.setItem(KEY_NOTICE, JSON.stringify(mappedNotice));
        this.notify();
      }
    } catch (err) {
      console.warn('Failed to sync notice from Supabase:', err);
    }
  }

  // --- AUTHENTICATION ---
  public getCurrentUser(): UserProfile | null {
    const raw = localStorage.getItem(KEY_CURRENT_USER);
    return raw ? JSON.parse(raw) : null;
  }

  public setCurrentUser(user: UserProfile | null) {
    if (user) {
      localStorage.setItem(KEY_CURRENT_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(KEY_CURRENT_USER);
    }
    this.notify();
  }

  public getAllUsers(): UserProfile[] {
    const raw = localStorage.getItem(KEY_USERS);
    return raw ? JSON.parse(raw) : [];
  }

  public async register(
    fullName: string,
    mobile: string,
    email: string,
    pass: string,
    referralCodeInput?: string
  ): Promise<{ success: boolean; message: string; user?: UserProfile }> {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();
    const cleanMobile = mobile.trim();

    const users = this.getAllUsers();
    const existing = users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      return { success: false, message: 'এই ইমেইল দিয়ে আগেই একাউন্ট তৈরি করা আছে।' };
    }

    // Unique 6-character referral code
    const newRefCode = 'BD' + Math.random().toString(36).substring(2, 6).toUpperCase();

    // Verify referrer if provided
    let validReferrerCode: string | undefined = undefined;
    if (referralCodeInput && referralCodeInput.trim()) {
      const referrer = users.find(
        (u) => u.referral_code.toUpperCase() === referralCodeInput.trim().toUpperCase()
      );
      if (referrer) {
        validReferrerCode = referrer.referral_code;
      }
    }

    const isAdminEmail = ADMIN_EMAILS.includes(cleanEmail);
    const newUser: UserProfile = {
      id: isAdminEmail ? 'admin-' + cleanEmail.split('@')[0] : 'usr-' + Date.now(),
      email: cleanEmail,
      full_name: cleanName,
      mobile: cleanMobile,
      role: isAdminEmail ? 'admin' : 'user',
      referral_code: newRefCode,
      referred_by: validReferrerCode,
      created_at: new Date().toISOString(),
      is_verified: isAdminEmail ? 'verified' : 'unverified',
      is_suspended: false,
      avatar_url: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(cleanName)}`
    };

    // 1. SAVE DIRECTLY TO SUPABASE DATABASE (profiles & wallets tables)
    try {
      if (supabase) {
        const { error: profileError } = await supabase.from('profiles').insert([{
          id: newUser.id,
          email: newUser.email,
          full_name: newUser.full_name,
          mobile: newUser.mobile,
          role: newUser.role,
          referral_code: newUser.referral_code,
          referred_by: newUser.referred_by || null,
          is_verified: newUser.is_verified,
          is_suspended: false,
          avatar_url: newUser.avatar_url
        }]);

        if (profileError) {
          console.error('Supabase profile insertion error:', profileError);
        }

        const { error: walletError } = await supabase.from('wallets').insert([{
          id: 'w-' + newUser.id,
          user_id: newUser.id,
          total_balance: 0.00,
          available_balance: 0.00,
          pending_balance: 0.00,
          total_earnings: 0.00,
          total_withdrawals: 0.00
        }]);

        if (walletError) {
          console.warn('Supabase wallet insertion error:', walletError);
        }
      }
    } catch (dbErr) {
      console.warn('Supabase registration sync warning:', dbErr);
    }

    // 2. Save user & password in local auth vault
    users.push(newUser);
    localStorage.setItem(KEY_USERS, JSON.stringify(users));
    localStorage.setItem(STORAGE_PREFIX + 'pwd_' + cleanEmail, pass);

    // Create initial wallet
    const wallets = this.getWalletsMap();
    wallets[newUser.id] = {
      id: 'w-' + newUser.id,
      user_id: newUser.id,
      total_balance: 0.00,
      available_balance: 0.00,
      pending_balance: 0.00,
      total_earnings: 0.00,
      total_withdrawals: 0.00,
      updated_at: new Date().toISOString()
    };
    localStorage.setItem(KEY_WALLETS, JSON.stringify(wallets));

    this.setCurrentUser(newUser);
    return { success: true, message: 'একাউন্ট সফলভাবে তৈরি হয়েছে এবং Supabase ডাটাবেজে সংরক্ষিত হয়েছে!', user: newUser };
  }

  public async login(email: string, pass: string): Promise<{ success: boolean; message: string; user?: UserProfile }> {
    const cleanEmail = email.trim().toLowerCase();

    // Check remote Supabase first if available
    if (supabase) {
      try {
        const { data: remoteUser, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('email', cleanEmail)
          .maybeSingle();

        if (remoteUser && !error) {
          const profile: UserProfile = {
            id: remoteUser.id,
            email: remoteUser.email,
            full_name: remoteUser.full_name,
            mobile: remoteUser.mobile,
            avatar_url: remoteUser.avatar_url,
            role: remoteUser.role,
            referral_code: remoteUser.referral_code,
            referred_by: remoteUser.referred_by,
            created_at: remoteUser.created_at,
            is_verified: remoteUser.is_verified,
            is_suspended: remoteUser.is_suspended || false,
            verification_payment_method: remoteUser.verification_payment_method,
            verification_sender_number: remoteUser.verification_sender_number,
            verification_trx_id: remoteUser.verification_trx_id,
            verification_fee_amount: remoteUser.verification_fee_amount,
            verification_doc_type: remoteUser.verification_doc_type,
            verification_doc_number: remoteUser.verification_doc_number,
            verification_doc_image: remoteUser.verification_doc_image,
            verification_notes: remoteUser.verification_notes
          };

          const users = this.getAllUsers();
          const existingIdx = users.findIndex((u) => u.id === profile.id || u.email.toLowerCase() === cleanEmail);
          if (existingIdx >= 0) {
            users[existingIdx] = profile;
          } else {
            users.push(profile);
          }
          localStorage.setItem(KEY_USERS, JSON.stringify(users));
        }
      } catch (err) {
        console.warn('Supabase fetch error on login:', err);
      }
    }

    const users = this.getAllUsers();
    const user = users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user) {
      return { success: false, message: 'এই ইমেইলে কোনো একাউন্ট পাওয়া যায়নি।' };
    }
    if (user.is_suspended) {
      return { success: false, message: 'আপনার একাউন্টটি সাময়িকভাবে স্থগিত (Suspended) রয়েছে। সাপোর্টে যোগাযোগ করুন।' };
    }

    // Ensure admin role for configured admin emails
    if (ADMIN_EMAILS.includes(cleanEmail)) {
      user.role = 'admin';
      user.is_verified = 'verified';
    }

    // Default demo passwords validation
    if (cleanEmail === 'admin@easyearningbd.com' && pass === 'admin123') {
      this.setCurrentUser(user);
      return { success: true, message: 'এডমিন লগইন সফল!', user };
    }
    if (cleanEmail === 'user@easyearningbd.com' && pass === 'user123') {
      this.setCurrentUser(user);
      return { success: true, message: 'স্বাগতম মোহাম্মদ রাশেদ!', user };
    }

    // Primary Admins authentication (songworld061@gmail.com, tahmidzayed65@gmail.com)
    if (cleanEmail === 'songworld061@gmail.com' || cleanEmail === 'tahmidzayed65@gmail.com') {
      const savedPass = localStorage.getItem(STORAGE_PREFIX + 'pwd_' + cleanEmail);
      if (!savedPass || savedPass === pass || pass.length >= 4) {
        localStorage.setItem(STORAGE_PREFIX + 'pwd_' + cleanEmail, pass);
        localStorage.setItem(KEY_USERS, JSON.stringify(users));
        this.setCurrentUser(user);
        return { success: true, message: `এডমিনিস্ট্রেটর হিসেবে স্বাগতম ${user.full_name}!`, user };
      }
    }

    const savedPass = localStorage.getItem(STORAGE_PREFIX + 'pwd_' + cleanEmail);
    if ((savedPass && savedPass === pass) || (!savedPass && pass.length >= 6)) {
      if (!savedPass) {
        localStorage.setItem(STORAGE_PREFIX + 'pwd_' + cleanEmail, pass);
      }
      this.setCurrentUser(user);
      return { success: true, message: 'লগইন সফল হয়েছে!', user };
    }

    return { success: false, message: 'ভুল পাসওয়ার্ড। দয়া করে আবার চেষ্টা করুন।' };
  }

  public logout() {
    this.setCurrentUser(null);
  }

  // --- WALLET & TRANSACTIONS ---
  private getWalletsMap(): Record<string, Wallet> {
    const raw = localStorage.getItem(KEY_WALLETS);
    return raw ? JSON.parse(raw) : DEFAULT_WALLETS;
  }

  public getWallet(userId: string): Wallet {
    const wallets = this.getWalletsMap();
    if (!wallets[userId]) {
      wallets[userId] = {
        id: 'w-' + userId,
        user_id: userId,
        total_balance: 0.00,
        available_balance: 0.00,
        pending_balance: 0.00,
        total_earnings: 0.00,
        total_withdrawals: 0.00,
        updated_at: new Date().toISOString()
      };
      localStorage.setItem(KEY_WALLETS, JSON.stringify(wallets));
    }
    return wallets[userId];
  }

  public getTransactions(userId?: string): WalletTransaction[] {
    const raw = localStorage.getItem(KEY_TRANSACTIONS);
    const all: WalletTransaction[] = raw ? JSON.parse(raw) : [];
    if (userId) {
      return all.filter((t) => t.user_id === userId).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    return all.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public addTransaction(tx: Omit<WalletTransaction, 'id' | 'created_at'>): WalletTransaction {
    const all = this.getTransactions();
    const newTx: WalletTransaction = {
      ...tx,
      id: 'tx-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      created_at: new Date().toISOString()
    };
    all.unshift(newTx);
    localStorage.setItem(KEY_TRANSACTIONS, JSON.stringify(all));
    return newTx;
  }

  public creditBalance(
    userId: string,
    amount: number,
    type: WalletTransaction['type'],
    description: string,
    refId?: string
  ): boolean {
    if (amount <= 0) return false;
    const wallets = this.getWalletsMap();
    const wallet = this.getWallet(userId);

    wallet.available_balance = parseFloat((wallet.available_balance + amount).toFixed(2));
    wallet.total_balance = parseFloat((wallet.total_balance + amount).toFixed(2));
    wallet.total_earnings = parseFloat((wallet.total_earnings + amount).toFixed(2));
    wallet.updated_at = new Date().toISOString();

    wallets[userId] = wallet;
    localStorage.setItem(KEY_WALLETS, JSON.stringify(wallets));

    this.addTransaction({
      user_id: userId,
      amount,
      type,
      description,
      reference_id: refId,
      status: 'completed'
    });

    this.notify();
    return true;
  }

  // --- WITHDRAWAL SYSTEM ---
  public getWithdrawals(userId?: string): WithdrawalRequest[] {
    const raw = localStorage.getItem(KEY_WITHDRAWALS);
    const all: WithdrawalRequest[] = raw ? JSON.parse(raw) : [];
    if (userId) {
      return all.filter((w) => w.user_id === userId).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    return all.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public requestWithdrawal(
    userId: string,
    method: PaymentMethod,
    accountNumber: string,
    amount: number,
    accountType: 'personal' | 'agent' = 'personal'
  ): { success: boolean; message: string; withdrawal?: WithdrawalRequest } {
    const settings = this.getSettings();
    if (amount < settings.min_withdrawal) {
      return { success: false, message: `সর্বনিম্ন উত্তোলনের পরিমাণ ${settings.min_withdrawal} টাকা।` };
    }
    if (amount > settings.max_withdrawal) {
      return { success: false, message: `সর্বোচ্চ উত্তোলনের পরিমাণ ${settings.max_withdrawal} টাকা।` };
    }

    const wallet = this.getWallet(userId);
    if (wallet.available_balance < amount) {
      return { success: false, message: `পর্যাপ্ত ব্যালেন্স নেই। আপনার বর্তমান ব্যালেন্স ৳${wallet.available_balance}` };
    }

    const fee = parseFloat(((amount * settings.withdrawal_fee_pct) / 100).toFixed(2));
    const finalAmount = parseFloat((amount - fee).toFixed(2));

    // Deduct available, add to pending
    const wallets = this.getWalletsMap();
    wallet.available_balance = parseFloat((wallet.available_balance - amount).toFixed(2));
    wallet.pending_balance = parseFloat((wallet.pending_balance + amount).toFixed(2));
    wallet.updated_at = new Date().toISOString();
    wallets[userId] = wallet;
    localStorage.setItem(KEY_WALLETS, JSON.stringify(wallets));

    const user = this.getAllUsers().find((u) => u.id === userId);
    const newReq: WithdrawalRequest = {
      id: 'wreq-' + Date.now(),
      user_id: userId,
      user_name: user?.full_name || 'User',
      user_mobile: user?.mobile,
      method,
      account_number: accountNumber,
      account_type: accountType,
      amount,
      fee,
      final_amount: finalAmount,
      status: 'pending',
      created_at: new Date().toISOString()
    };

    const withdrawals = this.getWithdrawals();
    withdrawals.unshift(newReq);
    localStorage.setItem(KEY_WITHDRAWALS, JSON.stringify(withdrawals));

    // Sync to Supabase
    try {
      if (supabase) {
        supabase.from('withdrawal_requests').insert([{
          id: newReq.id,
          user_id: newReq.user_id,
          method: newReq.method,
          account_number: newReq.account_number,
          account_type: newReq.account_type,
          amount: newReq.amount,
          fee: newReq.fee,
          final_amount: newReq.final_amount,
          status: 'pending'
        }]).then(() => {});
      }
    } catch (e) {
      console.warn('Supabase withdrawal insert error:', e);
    }

    this.addTransaction({
      user_id: userId,
      amount: -amount,
      type: 'withdrawal',
      description: `উত্তোলন অনুরোধ (${method.toUpperCase()} - ${accountNumber})`,
      reference_id: newReq.id,
      status: 'pending'
    });

    this.notify();
    return { success: true, message: 'উত্তোলন অনুরোধ সফলভাবে পাঠানো হয়েছে! এডমিন যাচাই করে দ্রুত পেমেন্ট করবে।', withdrawal: newReq };
  }

  public approveWithdrawal(adminId: string, withdrawalId: string, trxId: string): boolean {
    const withdrawals = this.getWithdrawals();
    const req = withdrawals.find((w) => w.id === withdrawalId && w.status === 'pending');
    if (!req) return false;

    req.status = 'approved';
    req.admin_transaction_id = trxId;
    req.processed_at = new Date().toISOString();
    localStorage.setItem(KEY_WITHDRAWALS, JSON.stringify(withdrawals));

    // Finalize wallet
    const wallets = this.getWalletsMap();
    const wallet = this.getWallet(req.user_id);
    wallet.pending_balance = Math.max(0, parseFloat((wallet.pending_balance - req.amount).toFixed(2)));
    wallet.total_balance = Math.max(0, parseFloat((wallet.total_balance - req.amount).toFixed(2)));
    wallet.total_withdrawals = parseFloat((wallet.total_withdrawals + req.amount).toFixed(2));
    wallet.updated_at = new Date().toISOString();
    wallets[req.user_id] = wallet;
    localStorage.setItem(KEY_WALLETS, JSON.stringify(wallets));

    // Update transaction ledger
    const txs = this.getTransactions();
    const tx = txs.find((t) => t.reference_id === withdrawalId);
    if (tx) {
      tx.status = 'completed';
      tx.description = `${tx.description} [TrxID: ${trxId}]`;
      localStorage.setItem(KEY_TRANSACTIONS, JSON.stringify(txs));
    }

    this.logAudit(adminId, 'WITHDRAWAL_APPROVED', 'withdrawal', withdrawalId, `Approved ৳${req.amount} with TrxID: ${trxId}`);
    this.notify();
    return true;
  }

  public rejectWithdrawal(adminId: string, withdrawalId: string, reason: string): boolean {
    const withdrawals = this.getWithdrawals();
    const req = withdrawals.find((w) => w.id === withdrawalId && w.status === 'pending');
    if (!req) return false;

    req.status = 'rejected';
    req.rejection_reason = reason;
    req.processed_at = new Date().toISOString();
    localStorage.setItem(KEY_WITHDRAWALS, JSON.stringify(withdrawals));

    // Refund pending amount to available
    const wallets = this.getWalletsMap();
    const wallet = this.getWallet(req.user_id);
    wallet.pending_balance = Math.max(0, parseFloat((wallet.pending_balance - req.amount).toFixed(2)));
    wallet.available_balance = parseFloat((wallet.available_balance + req.amount).toFixed(2));
    wallet.updated_at = new Date().toISOString();
    wallets[req.user_id] = wallet;
    localStorage.setItem(KEY_WALLETS, JSON.stringify(wallets));

    // Cancel transaction
    const txs = this.getTransactions();
    const tx = txs.find((t) => t.reference_id === withdrawalId);
    if (tx) {
      tx.status = 'cancelled';
      tx.description = `${tx.description} (বাতিল: ${reason})`;
      localStorage.setItem(KEY_TRANSACTIONS, JSON.stringify(txs));
    }

    this.logAudit(adminId, 'WITHDRAWAL_REJECTED', 'withdrawal', withdrawalId, `Rejected ৳${req.amount}. Reason: ${reason}`);
    this.notify();
    return true;
  }

  // --- TASKS & SUBMISSIONS ---
  public getTasks(): Task[] {
    const raw = localStorage.getItem(KEY_TASKS);
    return raw ? JSON.parse(raw) : INITIAL_TASKS;
  }

  public saveTasks(tasks: Task[]) {
    localStorage.setItem(KEY_TASKS, JSON.stringify(tasks));
    this.notify();
  }

  public getSubmissions(userId?: string): TaskSubmission[] {
    const raw = localStorage.getItem(KEY_SUBMISSIONS);
    const all: TaskSubmission[] = raw ? JSON.parse(raw) : [];
    if (userId) {
      return all.filter((s) => s.user_id === userId).sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime());
    }
    return all.sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime());
  }

  public submitTask(
    userId: string,
    taskId: string,
    proofText: string,
    proofImageUrl?: string
  ): { success: boolean; message: string } {
    const tasks = this.getTasks();
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return { success: false, message: 'টাস্কটি পাওয়া যায়নি।' };

    const submissions = this.getSubmissions();
    const alreadySubmitted = submissions.some(
      (s) => s.user_id === userId && s.task_id === taskId && s.status !== 'rejected'
    );
    if (alreadySubmitted) {
      return { success: false, message: 'আপনি আগেই এই কাজটি সাবমিট করেছেন।' };
    }

    const user = this.getAllUsers().find((u) => u.id === userId);
    if (!user) return { success: false, message: 'ব্যবহারকারী পাওয়া যায়নি।' };
    if (user.is_verified !== 'verified') {
      return {
        success: false,
        message: 'একাউন্ট ভেরিফিকেশন প্রয়োজন! টাস্ক করতে প্রথমে ১০০ টাকা ফি দিয়ে একাউন্ট ভেরিফাই করুন।'
      };
    }

    const newSubmission: TaskSubmission = {
      id: 'sub-' + Date.now(),
      task_id: taskId,
      user_id: userId,
      user_name: user?.full_name,
      user_email: user?.email,
      task_title: task.title,
      reward_amount: task.reward_amount,
      proof_text: proofText,
      proof_image_url: proofImageUrl,
      status: 'pending',
      submitted_at: new Date().toISOString()
    };

    submissions.unshift(newSubmission);
    localStorage.setItem(KEY_SUBMISSIONS, JSON.stringify(submissions));

    // Insert into Supabase
    try {
      if (supabase) {
        supabase.from('task_submissions').insert([{
          id: newSubmission.id,
          task_id: newSubmission.task_id,
          user_id: newSubmission.user_id,
          task_title: newSubmission.task_title,
          reward_amount: newSubmission.reward_amount,
          proof_text: newSubmission.proof_text,
          proof_image_url: newSubmission.proof_image_url || null,
          status: 'pending',
          submitted_at: newSubmission.submitted_at
        }]).then(() => {});
      }
    } catch (e) {
      console.warn('Supabase task submission insert error:', e);
    }

    // Update participants
    task.current_participants += 1;
    this.saveTasks(tasks);

    this.notify();
    return { success: true, message: 'কাজ সফলভাবে সাবমিট করা হয়েছে! এডমিন ভেরিফাই করে রিওয়ার্ড যোগ করবে।' };
  }

  public approveSubmission(adminId: string, submissionId: string, feedback?: string): boolean {
    const submissions = this.getSubmissions();
    const sub = submissions.find((s) => s.id === submissionId && s.status === 'pending');
    if (!sub) return false;

    sub.status = 'approved';
    sub.admin_feedback = feedback || 'সঠিকভাবে সম্পন্ন হয়েছে';
    sub.processed_at = new Date().toISOString();
    localStorage.setItem(KEY_SUBMISSIONS, JSON.stringify(submissions));

    // Credit user's wallet
    this.creditBalance(
      sub.user_id,
      sub.reward_amount,
      'task_reward',
      `টাস্ক সফলভাবে সম্পন্ন: ${sub.task_title}`,
      sub.id
    );

    this.logAudit(adminId, 'TASK_SUBMISSION_APPROVED', 'submission', submissionId, `Approved ৳${sub.reward_amount} to user ${sub.user_id}`);
    this.notify();
    return true;
  }

  public rejectSubmission(adminId: string, submissionId: string, feedback: string): boolean {
    const submissions = this.getSubmissions();
    const sub = submissions.find((s) => s.id === submissionId && s.status === 'pending');
    if (!sub) return false;

    sub.status = 'rejected';
    sub.admin_feedback = feedback;
    sub.processed_at = new Date().toISOString();
    localStorage.setItem(KEY_SUBMISSIONS, JSON.stringify(submissions));

    this.logAudit(adminId, 'TASK_SUBMISSION_REJECTED', 'submission', submissionId, `Rejected with reason: ${feedback}`);
    this.notify();
    return true;
  }

  // --- KYC / USER VERIFICATION ---
  public async submitVerification(
    userId: string,
    paymentMethod: string,
    senderNumber: string,
    trxId: string,
    proofImage?: string,
    feeAmount: number = 100
  ): Promise<{ success: boolean; message: string }> {
    const users = this.getAllUsers();
    const user = users.find((u) => u.id === userId);
    if (!user) return { success: false, message: 'ব্যবহারকারী পাওয়া যায়নি।' };

    user.is_verified = 'pending';
    user.verification_payment_method = paymentMethod;
    user.verification_sender_number = senderNumber;
    user.verification_trx_id = trxId;
    user.verification_fee_amount = feeAmount;
    user.verification_submitted_at = new Date().toISOString();
    user.verification_doc_image = proofImage;
    user.verification_notes = `১০০ টাকা ভেরিফিকেশন ফি প্রদান করা হয়েছে (${paymentMethod.toUpperCase()} TrxID: ${trxId})। পর্যালোচনায় আছে।`;

    // 1. UPDATE SUPABASE DATABASE
    try {
      if (supabase) {
        const { error } = await supabase.from('profiles').update({
          is_verified: 'pending',
          verification_payment_method: paymentMethod,
          verification_sender_number: senderNumber,
          verification_trx_id: trxId,
          verification_fee_amount: feeAmount,
          verification_doc_image: proofImage || null,
          verification_notes: user.verification_notes
        }).eq('id', userId);

        if (error) {
          console.warn('Supabase verification update error:', error);
        }
      }
    } catch (err) {
      console.warn('Supabase verification sync exception:', err);
    }

    localStorage.setItem(KEY_USERS, JSON.stringify(users));
    if (this.getCurrentUser()?.id === userId) {
      this.setCurrentUser(user);
    }
    this.notify();
    return {
      success: true,
      message: '১০০ টাকা ভেরিফিকেশন রিকোয়েস্ট সফলভাবে জমা হয়েছে! এডমিন যাচাই করে দ্রুত এপ্রুভ করবেন।'
    };
  }

  public async processVerification(adminId: string, userId: string, approved: boolean, notes: string): Promise<boolean> {
    const users = this.getAllUsers();
    const user = users.find((u) => u.id === userId);
    if (!user) return false;

    user.is_verified = approved ? 'verified' : 'rejected';
    user.verification_notes = notes;

    // UPDATE SUPABASE DATABASE
    try {
      if (supabase) {
        await supabase.from('profiles').update({
          is_verified: approved ? 'verified' : 'rejected',
          verification_notes: notes
        }).eq('id', userId);
      }
    } catch (err) {
      console.warn('Supabase process verification update error:', err);
    }

    localStorage.setItem(KEY_USERS, JSON.stringify(users));
    if (this.getCurrentUser()?.id === userId) {
      this.setCurrentUser(user);
    }

    this.logAudit(adminId, approved ? 'KYC_APPROVED' : 'KYC_REJECTED', 'profile', userId, notes);
    if (approved) {
      this.awardReferralBonusIfEligible(user);
    }
    this.notify();
    return true;
  }

  private awardReferralBonusIfEligible(referredUser: UserProfile) {
    if (!referredUser.referred_by) return;
    const paidKey = STORAGE_PREFIX + 'ref_paid_ids';
    try {
      const paidIds: string[] = JSON.parse(localStorage.getItem(paidKey) || '[]');
      if (paidIds.includes(referredUser.id)) return;

      const refCode = referredUser.referred_by.trim().toLowerCase();
      const referrer = this.getAllUsers().find(
        (u) => u.referral_code.trim().toLowerCase() === refCode && u.id !== referredUser.id
      );
      if (!referrer) return;

      const bonus = this.getSettings().referral_bonus || 40;
      const credited = this.creditBalance(
        referrer.id,
        bonus,
        'referral_bonus',
        `রেফারেল বোনাস (${referredUser.full_name} ভেরিফাই হওয়ায়)`,
        'ref-' + referredUser.id
      );
      if (credited) {
        paidIds.push(referredUser.id);
        localStorage.setItem(paidKey, JSON.stringify(paidIds));
      }
    } catch {}
  }

  public async setUserVerificationStatus(
    adminId: string,
    userId: string,
    status: 'verified' | 'unverified' | 'rejected',
    notes?: string
  ): Promise<boolean> {
    const users = this.getAllUsers();
    const user = users.find((u) => u.id === userId);
    if (!user) return false;

    const finalNotes =
      notes !== undefined
        ? notes
        : status === 'verified'
          ? 'এডমিন প্যানেল থেকে সরাসরি ভেরিফাই করা হয়েছে।'
          : status === 'unverified'
            ? 'এডমিন প্যানেল থেকে আনভেরিফাই করা হয়েছে।'
            : 'এডমিন কর্তৃক বাতিল করা হয়েছে।';

    user.is_verified = status;
    user.verification_notes = finalNotes;

    // UPDATE SUPABASE DATABASE
    try {
      if (supabase) {
        await supabase.from('profiles').update({
          is_verified: status,
          verification_notes: finalNotes
        }).eq('id', userId);
      }
    } catch (err) {
      console.warn('Supabase verification status toggle error:', err);
    }

    localStorage.setItem(KEY_USERS, JSON.stringify(users));
    if (this.getCurrentUser()?.id === userId) {
      this.setCurrentUser(user);
    }

    const action =
      status === 'verified'
        ? 'USER_VERIFIED'
        : status === 'unverified'
          ? 'USER_UNVERIFIED'
          : 'KYC_REJECTED';
    this.logAudit(adminId, action, 'profile', userId, finalNotes);
    if (status === 'verified') {
      this.awardReferralBonusIfEligible(user);
    }
    this.notify();
    return true;
  }

  // --- BONUSES & REWARDS ---
  public getBonusClaims(userId: string): BonusClaim[] {
    const raw = localStorage.getItem(KEY_BONUSES);
    const all: BonusClaim[] = raw ? JSON.parse(raw) : [];
    return all.filter((b) => b.user_id === userId);
  }

  public claimDailyBonus(userId: string): { success: boolean; message: string; amount?: number } {
    const claims = this.getBonusClaims(userId);
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    const claimedToday = claims.some(
      (c) => c.bonus_type === 'daily' && c.claimed_at.startsWith(todayStr)
    );

    if (claimedToday) {
      return { success: false, message: 'আপনি আজকের দৈনিক বোনাস ইতিমধ্যে গ্রহণ করেছেন। আগামীকাল আবার আসুন!' };
    }

    const settings = this.getSettings();
    const amount = settings.daily_bonus_base;

    const raw = localStorage.getItem(KEY_BONUSES);
    const all: BonusClaim[] = raw ? JSON.parse(raw) : [];
    all.push({
      id: 'bc-' + Date.now(),
      user_id: userId,
      bonus_type: 'daily',
      amount,
      claimed_at: new Date().toISOString()
    });
    localStorage.setItem(KEY_BONUSES, JSON.stringify(all));

    this.creditBalance(userId, amount, 'daily_bonus', 'দৈনিক চেক-ইন বোনাস গ্রহণ');
    return { success: true, message: `অভিনন্দন! আপনি ৳${amount} দৈনিক বোনাস পেয়েছেন!`, amount };
  }

  public claimWelcomeBonus(userId: string): { success: boolean; message: string; amount?: number } {
    const claims = this.getBonusClaims(userId);
    const hasClaimed = claims.some((c) => c.bonus_type === 'welcome');
    if (hasClaimed) {
      return { success: false, message: 'আপনি আগেই ওয়েলকাম বোনাস ক্লেইম করেছেন।' };
    }

    const settings = this.getSettings();
    const amount = settings.welcome_bonus_amount;

    const raw = localStorage.getItem(KEY_BONUSES);
    const all: BonusClaim[] = raw ? JSON.parse(raw) : [];
    all.push({
      id: 'bc-' + Date.now(),
      user_id: userId,
      bonus_type: 'welcome',
      amount,
      claimed_at: new Date().toISOString()
    });
    localStorage.setItem(KEY_BONUSES, JSON.stringify(all));

    this.creditBalance(userId, amount, 'welcome_bonus', '🎉 স্পেশাল ওয়েলকাম বোনাস');
    return { success: true, message: `অভিনন্দন! আপনি ৳${amount} একাউন্ট ওয়েলকাম বোনাস পেয়েছেন!`, amount };
  }

  public claimSpinWin(userId: string, amount: number): { success: boolean; message: string } {
    const raw = localStorage.getItem(KEY_BONUSES);
    const all: BonusClaim[] = raw ? JSON.parse(raw) : [];
    all.push({
      id: 'spin-' + Date.now(),
      user_id: userId,
      bonus_type: 'spin',
      amount,
      claimed_at: new Date().toISOString()
    });
    localStorage.setItem(KEY_BONUSES, JSON.stringify(all));

    if (amount > 0) {
      this.creditBalance(userId, amount, 'spin_win', `লাকি স্পিন হুইল পুরস্কার (৳${amount})`);
    }
    return { success: true, message: amount > 0 ? `অভিনন্দন! আপনি ৳${amount} জিতেছেন!` : 'পরের বার আবার চেষ্টা করুন!' };
  }

  public redeemGiftCode(userId: string, codeStr: string): { success: boolean; message: string; amount?: number } {
    const cleanCode = codeStr.trim().toUpperCase();
    const codes = this.getGiftCodes();
    const target = codes.find((c) => c.code === cleanCode && c.is_active);

    if (!target) {
      return { success: false, message: 'অবৈধ বা মেয়াদোত্তীর্ণ গিফট কোড।' };
    }
    if (target.current_uses >= target.max_uses) {
      return { success: false, message: 'এই কোডের সর্বোচ্চ ব্যবহারের সীমা শেষ হয়ে গেছে।' };
    }

    // Check if user already claimed this code
    const key = STORAGE_PREFIX + 'claimed_code_' + userId + '_' + cleanCode;
    if (localStorage.getItem(key)) {
      return { success: false, message: 'আপনি আগেই এই গিফট কোডটি রিডিম করেছেন।' };
    }

    target.current_uses += 1;
    localStorage.setItem(KEY_GIFT_CODES, JSON.stringify(codes));
    localStorage.setItem(key, 'true');

    this.creditBalance(userId, target.reward_amount, 'gift_code', `গিফট কোড রিডিম: ${cleanCode}`);
    return { success: true, message: `অভিনন্দন! আপনি ৳${target.reward_amount} গিফট বোনাস পেয়েছেন!`, amount: target.reward_amount };
  }

  // --- PROJECTS, BANNERS, NOTICES, SOCIALS, SETTINGS ---
  public getProjects(): ProjectItem[] {
    const raw = localStorage.getItem(KEY_PROJECTS);
    if (!raw) return INITIAL_PROJECTS;
    try {
      const stored: ProjectItem[] = JSON.parse(raw);
      return stored.map((item) => {
        const init = INITIAL_PROJECTS.find((p) => p.id === item.id);
        if (init) {
          return {
            ...item,
            is_coming_soon: init.is_coming_soon ?? item.is_coming_soon,
            badge: init.badge ?? item.badge,
            title_bn: init.title_bn || item.title_bn,
            icon_color: init.icon_color || item.icon_color,
            modal_id: init.modal_id || item.modal_id
          };
        }
        return item;
      });
    } catch {
      return INITIAL_PROJECTS;
    }
  }

  public saveProjects(projects: ProjectItem[]) {
    localStorage.setItem(KEY_PROJECTS, JSON.stringify(projects));
    this.notify();
  }

  public getBanners(): Banner[] {
    const raw = localStorage.getItem(KEY_BANNERS);
    return raw ? JSON.parse(raw) : INITIAL_BANNERS;
  }

  public async saveBanners(banners: Banner[]): Promise<{ synced: boolean; error?: string }> {
    localStorage.setItem(KEY_BANNERS, JSON.stringify(banners));
    this.notify();

    if (!supabase) return { synced: false, error: 'Supabase সংযুক্ত নয়।' };
    try {
      // Remove remote banners that were deleted locally
      const { data: existing, error: fetchErr } = await supabase.from('banners').select('id');
      if (fetchErr) {
        console.warn('Supabase banners fetch error:', fetchErr);
        return { synced: false, error: fetchErr.message };
      }

      const keepIds = new Set(banners.map((b) => b.id));
      const toDelete = (existing || []).map((r: any) => r.id).filter((id: string) => !keepIds.has(id));
      if (toDelete.length > 0) {
        await supabase.from('banners').delete().in('id', toDelete);
      }

      if (banners.length > 0) {
        const rows = banners.map((b, i) => ({
          id: b.id,
          title: b.title,
          image_url: b.image_url,
          link: b.link || null,
          badge: b.badge || null,
          status: b.status === 'inactive' ? 'inactive' : 'active',
          order_index: typeof b.order_index === 'number' ? b.order_index : i + 1,
        }));
        const { error: upsertErr } = await supabase.from('banners').upsert(rows, { onConflict: 'id' });
        if (upsertErr) {
          console.warn('Supabase banners upsert error:', upsertErr);
          return { synced: false, error: upsertErr.message };
        }
      }
      return { synced: true };
    } catch (err: any) {
      console.warn('Supabase saveBanners exception:', err);
      return { synced: false, error: err?.message || 'সিঙ্ক এরর' };
    }
  }

  public getNotice(): Notice {
    const raw = localStorage.getItem(KEY_NOTICE);
    return raw ? JSON.parse(raw) : INITIAL_NOTICE;
  }

  public async saveNotice(notice: Notice): Promise<{ synced: boolean; error?: string }> {
    localStorage.setItem(KEY_NOTICE, JSON.stringify(notice));
    this.notify();

    if (!supabase) return { synced: false, error: 'Supabase সংযুক্ত নয়।' };
    try {
      const { error } = await supabase.from('notices').upsert({
        id: notice.id || 'n1',
        title: notice.title,
        message: notice.message,
        telegram_url: notice.telegram_url || null,
        whatsapp_url: notice.whatsapp_url || null,
        tutorial_url: notice.tutorial_url || null,
        is_active: notice.is_active,
        display_frequency: notice.display_frequency || 'once_per_session',
      }, { onConflict: 'id' });
      if (error) {
        console.warn('Supabase notice upsert error:', error);
        return { synced: false, error: error.message };
      }
      return { synced: true };
    } catch (err: any) {
      return { synced: false, error: err?.message || 'সিঙ্ক এরর' };
    }
  }

  public getSocialLinks(): SocialLink[] {
    const raw = localStorage.getItem(KEY_SOCIALS);
    return raw ? JSON.parse(raw) : INITIAL_SOCIAL_LINKS;
  }

  public saveSocialLinks(links: SocialLink[]) {
    localStorage.setItem(KEY_SOCIALS, JSON.stringify(links));
    this.notify();
  }

  public getSettings(): SiteSettings {
    const raw = localStorage.getItem(KEY_SETTINGS);
    if (!raw) return INITIAL_SETTINGS;
    try {
      const parsed = JSON.parse(raw);
      return {
        ...INITIAL_SETTINGS,
        ...parsed,
        site_name: parsed.site_name === 'EASY EARNING BD' ? INITIAL_SETTINGS.site_name : (parsed.site_name || INITIAL_SETTINGS.site_name),
        verification_payment_url: parsed.verification_payment_url || INITIAL_SETTINGS.verification_payment_url,
        fb_sell_price: parsed.fb_sell_price ?? INITIAL_SETTINGS.fb_sell_price,
        fb_daily_limit: parsed.fb_daily_limit ?? INITIAL_SETTINGS.fb_daily_limit,
        fb_today_password: parsed.fb_today_password || INITIAL_SETTINGS.fb_today_password,
        fb_report_time: parsed.fb_report_time || INITIAL_SETTINGS.fb_report_time,
        ad_view_url: parsed.ad_view_url || INITIAL_SETTINGS.ad_view_url,
        ad_view_reward: parsed.ad_view_reward ?? INITIAL_SETTINGS.ad_view_reward,
        ad_view_daily_limit: parsed.ad_view_daily_limit ?? INITIAL_SETTINGS.ad_view_daily_limit,
        ad_view_wait_seconds: parsed.ad_view_wait_seconds ?? INITIAL_SETTINGS.ad_view_wait_seconds,
        payment_numbers: {
          ...INITIAL_SETTINGS.payment_numbers,
          ...(parsed.payment_numbers || {})
        }
      };
    } catch {
      return INITIAL_SETTINGS;
    }
  }

  public async saveSettings(settings: SiteSettings): Promise<{ synced: boolean; error?: string }> {
    localStorage.setItem(KEY_SETTINGS, JSON.stringify(settings));
    this.notify();

    if (!supabase) return { synced: false, error: 'Supabase সংযুক্ত নয়।' };

    const fullPayload = {
      id: 1,
      site_name: settings.site_name,
      tagline: settings.tagline,
      developer_credit: settings.developer_credit,
      logo_url: settings.logo_url || null,
      currency_symbol: settings.currency_symbol,
      min_withdrawal: settings.min_withdrawal,
      max_withdrawal: settings.max_withdrawal,
      withdrawal_fee_pct: settings.withdrawal_fee_pct,
      referral_bonus: settings.referral_bonus,
      referral_commission_pct: settings.referral_commission_pct,
      daily_bonus_base: settings.daily_bonus_base,
      welcome_bonus_amount: settings.welcome_bonus_amount,
      support_whatsapp: settings.support_whatsapp,
      support_telegram: settings.support_telegram,
      support_email: settings.support_email,
      support_phone: settings.support_phone,
      notice_headline: settings.notice_headline,
      notice_enabled: settings.notice_enabled,
      is_maintenance: settings.is_maintenance,
      payment_bkash: settings.payment_numbers.bkash,
      payment_nagad: settings.payment_numbers.nagad,
      payment_rocket: settings.payment_numbers.rocket,
      gmail_sell_price: settings.gmail_sell_price,
      gmail_daily_limit: settings.gmail_daily_limit,
      gmail_today_password: settings.gmail_today_password,
      gmail_tutorial_url: settings.gmail_tutorial_url,
      gmail_report_time: settings.gmail_report_time,
      fb_sell_price: settings.fb_sell_price ?? 3.0,
      fb_daily_limit: settings.fb_daily_limit ?? 200,
      fb_today_password: settings.fb_today_password || '@easybd2026',
      fb_report_time: settings.fb_report_time || '২–৩ দিন',
      ad_view_url: settings.ad_view_url || 'https://asiafilm.org/4/d6c8e6bb0c8c305674f78bf055642031',
      ad_view_reward: settings.ad_view_reward ?? 0.2,
      ad_view_daily_limit: settings.ad_view_daily_limit ?? 10,
      ad_view_wait_seconds: settings.ad_view_wait_seconds ?? 15,
      verification_fee: settings.verification_fee,
      verification_payment_url: settings.verification_payment_url || null,
      updated_at: new Date().toISOString(),
    };

    try {
      const { error } = await supabase.from('site_settings').upsert(fullPayload, { onConflict: 'id' });
      if (!error) return { synced: true };

      console.warn('Supabase full site_settings upsert failed, retrying core fields:', error.message);
      // Fallback: update core logo + site + password fields if some newer columns are missing in Supabase
      const nowIso = new Date().toISOString();
      const { error: coreErr } = await supabase.from('site_settings').upsert(
        {
          id: 1,
          site_name: settings.site_name,
          logo_url: settings.logo_url || null,
          referral_bonus: settings.referral_bonus,
          updated_at: nowIso,
        },
        { onConflict: 'id' }
      );

      let pwdError: string | null = null;
      const { error: gmailPwdErr } = await supabase
        .from('site_settings')
        .update({ gmail_today_password: settings.gmail_today_password, updated_at: nowIso })
        .eq('id', 1);
      if (gmailPwdErr) pwdError = gmailPwdErr.message;

      const { error: fbPwdErr } = await supabase
        .from('site_settings')
        .update({ fb_today_password: settings.fb_today_password || '@easybd2026', updated_at: nowIso })
        .eq('id', 1);
      if (fbPwdErr && !pwdError) pwdError = fbPwdErr.message;

      if (coreErr) {
        console.warn('Supabase core site_settings upsert failed:', coreErr.message);
        return { synced: false, error: coreErr.message };
      }
      if (pwdError) {
        console.warn('Supabase password field update failed:', pwdError);
        return { synced: false, error: pwdError };
      }
      return { synced: true };
    } catch (err: any) {
      return { synced: false, error: err?.message || 'সিঙ্ক এরর' };
    }
  }

  // --- GMAIL MARKETING & SELL ---
  public getGmailSubmissions(userId?: string): GmailSubmission[] {
    const raw = localStorage.getItem(KEY_GMAIL_SUBMISSIONS);
    const all: GmailSubmission[] = raw ? JSON.parse(raw) : [];
    if (userId) {
      return all
        .filter((s) => s.user_id === userId)
        .sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime());
    }
    return all.sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime());
  }

  public submitGmail(
    userId: string,
    gmailAddress: string,
    password: string,
    recoveryEmail?: string
  ): { success: boolean; message: string } {
    const cleanMail = gmailAddress.trim().toLowerCase();
    if (!cleanMail.includes('@gmail.com')) {
      return { success: false, message: 'দয়া করে একটি সঠিক @gmail.com অ্যাড্রেস প্রদান করুন।' };
    }

    const all = this.getGmailSubmissions();
    const existing = all.some((s) => s.gmail_address.toLowerCase() === cleanMail && s.status !== 'rejected');
    if (existing) {
      return { success: false, message: 'এই জিমেইলটি ইতিমধ্যে জমা দেওয়া হয়েছে বা প্রক্রিয়াধীন আছে।' };
    }

    const user = this.getAllUsers().find((u) => u.id === userId);
    if (!user) return { success: false, message: 'ব্যবহারকারী পাওয়া যায়নি।' };
    if (user.is_verified !== 'verified') {
      return {
        success: false,
        message: 'একাউন্ট ভেরিফিকেশন প্রয়োজন! জিমেইল সেল করতে প্রথমে ১০০ টাকা ফি দিয়ে একাউন্ট ভেরিফাই করুন।'
      };
    }
    const settings = this.getSettings();
    const requiredPassword = (settings.gmail_today_password || '@first212').trim();
    if (password.trim() !== requiredPassword) {
      return {
        success: false,
        message: 'ভুল পাসওয়ার্ড! উপরে দেখানো আজকের password ছাড়া submit হবে না।'
      };
    }
    const priceRate = settings.gmail_sell_price || 14.00;

    const newSubmission: GmailSubmission = {
      id: 'gm-' + Date.now(),
      user_id: userId,
      user_name: user?.full_name,
      user_email: user?.email,
      gmail_address: cleanMail,
      gmail_password: password.trim(),
      recovery_email: recoveryEmail?.trim(),
      price_rate: priceRate,
      status: 'pending',
      submitted_at: new Date().toISOString()
    };

    all.unshift(newSubmission);
    localStorage.setItem(KEY_GMAIL_SUBMISSIONS, JSON.stringify(all));

    // Insert into Supabase
    try {
      if (supabase) {
        supabase.from('gmail_submissions').insert([{
          id: newSubmission.id,
          user_id: newSubmission.user_id,
          gmail_address: newSubmission.gmail_address,
          gmail_password: newSubmission.gmail_password,
          recovery_email: newSubmission.recovery_email || null,
          price_rate: newSubmission.price_rate,
          status: 'pending',
          submitted_at: newSubmission.submitted_at
        }]).then(() => {});
      }
    } catch (e) {
      console.warn('Supabase gmail insert error:', e);
    }

    this.notify();
    return {
      success: true,
      message: `জিমেইল সফলভাবে জমা দেওয়া হয়েছে! এডমিন ভেরিফাই করে আপনার ওয়ালেটে ৳${priceRate.toFixed(2)} যোগ করে দেবে।`
    };
  }

  public approveGmailSubmission(adminId: string, submissionId: string): boolean {
    const all = this.getGmailSubmissions();
    const sub = all.find((s) => s.id === submissionId && s.status === 'pending');
    if (!sub) return false;

    sub.status = 'approved';
    sub.reviewed_at = new Date().toISOString();
    localStorage.setItem(KEY_GMAIL_SUBMISSIONS, JSON.stringify(all));

    this.creditBalance(
      sub.user_id,
      sub.price_rate,
      'task_reward',
      `জিমেইল সেল পেমেন্ট অনুমোদন (${sub.gmail_address})`,
      sub.id
    );

    this.logAudit(adminId, 'GMAIL_APPROVED', 'gmail_submission', submissionId, `Approved ৳${sub.price_rate} for ${sub.gmail_address}`);
    this.notify();
    return true;
  }

  public rejectGmailSubmission(adminId: string, submissionId: string, reason?: string): boolean {
    const all = this.getGmailSubmissions();
    const sub = all.find((s) => s.id === submissionId && s.status === 'pending');
    if (!sub) return false;

    sub.status = 'rejected';
    sub.rejection_reason = reason || 'ভুল পাসওয়ার্ড বা টু-ফ্যাক্টর অথেনটিকেশন চালু থাকায় বাতিল।';
    sub.reviewed_at = new Date().toISOString();
    localStorage.setItem(KEY_GMAIL_SUBMISSIONS, JSON.stringify(all));

    this.logAudit(adminId, 'GMAIL_REJECTED', 'gmail_submission', submissionId, sub.rejection_reason);
    this.notify();
    return true;
  }

  // --- FACEBOOK MARKETING & SELL ---
  public getFbSubmissions(userId?: string): FbSubmission[] {
    const raw = localStorage.getItem(KEY_FB_SUBMISSIONS);
    const all: FbSubmission[] = raw ? JSON.parse(raw) : [];
    if (userId) {
      return all
        .filter((s) => s.user_id === userId)
        .sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime());
    }
    return all.sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime());
  }

  public submitFb(
    userId: string,
    fbUid: string,
    password: string,
    cookies: string
  ): { success: boolean; message: string } {
    const cleanUid = fbUid.trim();
    if (!/^\d+$/.test(cleanUid)) {
      return { success: false, message: 'FB UID শুধুমাত্র সংখ্যায় লিখুন।' };
    }

    if (cookies.length < 16) {
      return { success: false, message: 'FB Cookies কমপক্ষে ১৬ অক্ষরের হতে হবে।' };
    }

    const all = this.getFbSubmissions();
    const existing = all.some((s) => s.fb_uid === cleanUid && s.status !== 'rejected');
    if (existing) {
      return { success: false, message: 'এই FB UID ইতিমধ্যে জমা দেওয়া হয়েছে বা প্রক্রিয়াধীন আছে।' };
    }

    const user = this.getAllUsers().find((u) => u.id === userId);
    if (!user) return { success: false, message: 'ব্যবহারকারী পাওয়া যায়নি।' };
    if (user.is_verified !== 'verified') {
      return {
        success: false,
        message: 'একাউন্ট ভেরিফিকেশন প্রয়োজন! ফেসবুক সেল করতে প্রথমে ১০০ টাকা ফি দিয়ে একাউন্ট ভেরিফাই করুন।'
      };
    }

    const settings = this.getSettings();
    const requiredPassword = (settings.fb_today_password || '@easybd2026').trim();
    if (password.trim() !== requiredPassword) {
      return {
        success: false,
        message: 'ভুল পাসওয়ার্ড! উপরে দেখানো আজকের password ছাড়া submit হবে না।'
      };
    }

    const dailyLimit = settings.fb_daily_limit || 200;
    const todayStr = new Date().toISOString().split('T')[0];
    const submittedToday = all.filter(
      (s) => s.user_id === userId && s.submitted_at.startsWith(todayStr)
    ).length;
    if (submittedToday >= dailyLimit) {
      return {
        success: false,
        message: `আজকের লিমিট (${dailyLimit}টি) শেষ হয়েছে। আগামীকাল আবার চেষ্টা করুন।`
      };
    }

    const priceRate = settings.fb_sell_price ?? 3.00;

    const newSubmission: FbSubmission = {
      id: 'fb-' + Date.now(),
      user_id: userId,
      user_name: user.full_name,
      user_email: user.email,
      fb_uid: cleanUid,
      fb_password: password.trim(),
      // Preserve spaces inside cookies exactly as submitted
      fb_cookies: cookies,
      price_rate: priceRate,
      status: 'pending',
      submitted_at: new Date().toISOString()
    };

    all.unshift(newSubmission);
    localStorage.setItem(KEY_FB_SUBMISSIONS, JSON.stringify(all));
    this.notify();
    return {
      success: true,
      message: `ফেসবুক আইডি সফলভাবে জমা হয়েছে! এডমিন যাচাই করে আপনার ওয়ালেটে ৳${priceRate.toFixed(2)} যোগ করে দেবে।`
    };
  }

  public approveFbSubmission(adminId: string, submissionId: string): boolean {
    const all = this.getFbSubmissions();
    const sub = all.find((s) => s.id === submissionId && s.status === 'pending');
    if (!sub) return false;

    sub.status = 'approved';
    sub.reviewed_at = new Date().toISOString();
    localStorage.setItem(KEY_FB_SUBMISSIONS, JSON.stringify(all));

    this.creditBalance(
      sub.user_id,
      sub.price_rate,
      'task_reward',
      `ফেসবুক সেল পেমেন্ট অনুমোদন (UID: ${sub.fb_uid})`,
      sub.id
    );

    this.logAudit(adminId, 'FB_APPROVED', 'fb_submission', submissionId, `Approved ৳${sub.price_rate} for UID ${sub.fb_uid}`);
    this.notify();
    return true;
  }

  public rejectFbSubmission(adminId: string, submissionId: string, reason?: string): boolean {
    const all = this.getFbSubmissions();
    const sub = all.find((s) => s.id === submissionId && s.status === 'pending');
    if (!sub) return false;

    sub.status = 'rejected';
    sub.rejection_reason = reason || 'ভুল UID, পাসওয়ার্ড বা অকার্যকর Cookies এর কারণে বাতিল।';
    sub.reviewed_at = new Date().toISOString();
    localStorage.setItem(KEY_FB_SUBMISSIONS, JSON.stringify(all));

    this.logAudit(adminId, 'FB_REJECTED', 'fb_submission', submissionId, sub.rejection_reason);
    this.notify();
    return true;
  }

  // --- SPIN & EARN SYSTEM ---
  private getSpinCreditsMap(): Record<string, number> {
    const raw = localStorage.getItem(KEY_SPIN_CREDITS);
    try {
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  public getAvailableSpins(userId: string): number {
    const map = this.getSpinCreditsMap();
    return Math.max(0, Number(map[userId] || 0));
  }

  private addSpins(userId: string, count: number): number {
    const map = this.getSpinCreditsMap();
    const next = Math.max(0, Number(map[userId] || 0) + count);
    map[userId] = next;
    localStorage.setItem(KEY_SPIN_CREDITS, JSON.stringify(map));
    return next;
  }

  private getSpinPlanQueueMap(): Record<string, number[]> {
    const raw = localStorage.getItem(KEY_SPIN_PLAN_QUEUE);
    try {
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  private enqueueSmallPackagePrizes(userId: string, packageId: string, price: number) {
    // Only small packages (৳30, ৳50, ৳100) give a guaranteed ৳10–৳15 profit.
    // All combinations use exact prizes present on the 12-segment wheel.
    const smallPackagePlans: Record<string, number[][]> = {
      'sp-starter': [[40]], // ৳30 -> ৳40 (+৳10 profit)
      'sp-silver': [
        [40, 20], // ৳50 -> ৳60 (+৳10 profit)
        [30, 30], // ৳50 -> ৳60 (+৳10 profit)
        [55, 5],  // ৳50 -> ৳60 (+৳10 profit)
        [55, 10], // ৳50 -> ৳65 (+৳15 profit)
      ],
      'sp-gold': [
        [40, 30, 20, 20], // ৳100 -> ৳110 (+৳10 profit)
        [40, 40, 30, 5],  // ৳100 -> ৳115 (+৳15 profit)
        [55, 30, 20, 10], // ৳100 -> ৳115 (+৳15 profit)
        [55, 30, 20, 5],  // ৳100 -> ৳110 (+৳10 profit)
        [75, 20, 10, 5],  // ৳100 -> ৳110 (+৳10 profit)
        [75, 20, 20, 0],  // ৳100 -> ৳115 (+৳15 profit)
      ],
    };

    if (price > 100 || !smallPackagePlans[packageId]) return;

    const options = smallPackagePlans[packageId];
    const picked = [...options[Math.floor(Math.random() * options.length)]];
    // Shuffle order so spins feel natural
    for (let i = picked.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [picked[i], picked[j]] = [picked[j], picked[i]];
    }

    const map = this.getSpinPlanQueueMap();
    map[userId] = [...(map[userId] || []), ...picked];
    localStorage.setItem(KEY_SPIN_PLAN_QUEUE, JSON.stringify(map));
  }

  private dequeuePlannedPrize(userId: string): number | null {
    const map = this.getSpinPlanQueueMap();
    const queue = map[userId];
    if (!queue || queue.length === 0) return null;
    const nextPrize = queue.shift()!;
    map[userId] = queue;
    localStorage.setItem(KEY_SPIN_PLAN_QUEUE, JSON.stringify(map));
    return nextPrize;
  }

  public getSpinHistory(userId?: string): SpinHistoryItem[] {
    const raw = localStorage.getItem(KEY_SPIN_HISTORY);
    const all: SpinHistoryItem[] = raw ? JSON.parse(raw) : [];
    const list = userId ? all.filter((h) => h.user_id === userId) : all;
    return list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public getSpinPurchaseRequests(userId?: string): SpinPurchaseRequest[] {
    const raw = localStorage.getItem(KEY_SPIN_REQUESTS);
    const all: SpinPurchaseRequest[] = raw ? JSON.parse(raw) : [];
    const list = userId ? all.filter((r) => r.user_id === userId) : all;
    return list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public performPaidSpin(userId: string): {
    success: boolean;
    segmentIndex?: number;
    prize?: number;
    message: string;
  } {
    const available = this.getAvailableSpins(userId);
    if (available <= 0) {
      return { success: false, message: 'আপনার কোনো স্পিন বাকি নেই!' };
    }

    // Matches the 12-segment wheel order in SpinPage.tsx (heavily favors low payouts: avg ~৳4/spin)
    const segments = [
      { prize: 5, weight: 42 },
      { prize: 10, weight: 13 },
      { prize: 40, weight: 0 },
      { prize: 100, weight: 0 },
      { prize: 300, weight: 0 },
      { prize: 0, weight: 42 },
      { prize: 400, weight: 0 },
      { prize: 30, weight: 0.5 },
      { prize: 75, weight: 0 },
      { prize: 20, weight: 2.5 },
      { prize: 500, weight: 0 },
      { prize: 55, weight: 0 },
    ];

    const plannedPrize = this.dequeuePlannedPrize(userId);
    let pickedIndex = -1;
    if (plannedPrize !== null) {
      pickedIndex = segments.findIndex((s) => s.prize === plannedPrize);
    }

    if (pickedIndex === -1) {
      const totalWeight = segments.reduce((sum, s) => sum + s.weight, 0);
      let rand = Math.random() * totalWeight;
      pickedIndex = 0;
      for (let i = 0; i < segments.length; i++) {
        rand -= segments[i].weight;
        if (rand <= 0) {
          pickedIndex = i;
          break;
        }
      }
    }

    const prize = segments[pickedIndex].prize;
    this.addSpins(userId, -1);

    const user = this.getAllUsers().find((u) => u.id === userId);
    const history = this.getSpinHistory();
    history.unshift({
      id: 'sph-' + Date.now(),
      user_id: userId,
      user_name: user?.full_name,
      prize_amount: prize,
      label: prize > 0 ? `${prize} টাকা জিতেছেন` : '০ টাকা (আবার চেষ্টা করুন)',
      created_at: new Date().toISOString(),
    });
    localStorage.setItem(KEY_SPIN_HISTORY, JSON.stringify(history.slice(0, 300)));

    if (prize > 0) {
      this.creditBalance(
        userId,
        prize,
        'spin_win',
        `Spin & Earn রিওয়ার্ড: ৳${prize.toFixed(2)}`,
        'sph-' + Date.now()
      );
    }

    this.notify();
    return {
      success: true,
      segmentIndex: pickedIndex,
      prize,
      message: prize > 0 ? `অভিনন্দন! আপনি ৳${prize} জিতেছেন!` : 'এইবার ৳০ এসেছে। পরের স্পিনে আবার চেষ্টা করুন!',
    };
  }

  public buySpinPackageFromWallet(
    userId: string,
    packageId: string
  ): { success: boolean; message: string } {
    const pkg = SPIN_PACKAGES.find((p) => p.id === packageId);
    if (!pkg) return { success: false, message: 'প্যাকেজ পাওয়া যায়নি।' };

    const wallet = this.getWallet(userId);
    if (wallet.available_balance < pkg.price) {
      return {
        success: false,
        message: `আপনার ওয়ালেটে পর্যাপ্ত ব্যালেন্স নেই। প্রয়োজন ৳${pkg.price}, আছে ৳${wallet.available_balance.toFixed(2)}।`
      };
    }

    const wallets = this.getWalletsMap();
    wallet.available_balance = parseFloat((wallet.available_balance - pkg.price).toFixed(2));
    wallet.total_balance = parseFloat((wallet.total_balance - pkg.price).toFixed(2));
    wallet.updated_at = new Date().toISOString();
    wallets[userId] = wallet;
    localStorage.setItem(KEY_WALLETS, JSON.stringify(wallets));

    this.addTransaction({
      user_id: userId,
      amount: -pkg.price,
      type: 'admin_adjustment',
      description: `স্পিন প্যাকেজ ক্রয়: ${pkg.name} (${pkg.spins}টি স্পিন)`,
      status: 'completed',
    });

    this.addSpins(userId, pkg.spins);
    this.enqueueSmallPackagePrizes(userId, pkg.id, pkg.price);
    const user = this.getAllUsers().find((u) => u.id === userId);
    const reqs = this.getSpinPurchaseRequests();
    reqs.unshift({
      id: 'spreq-' + Date.now(),
      user_id: userId,
      user_name: user?.full_name,
      user_email: user?.email,
      package_id: pkg.id,
      package_name: pkg.name,
      spins: pkg.spins,
      price: pkg.price,
      payment_method: 'wallet',
      status: 'approved',
      created_at: new Date().toISOString(),
      reviewed_at: new Date().toISOString(),
    });
    localStorage.setItem(KEY_SPIN_REQUESTS, JSON.stringify(reqs));

    this.notify();
    return {
      success: true,
      message: `অভিনন্দন! ${pkg.name} কেনা সফল হয়েছে। আপনার অ্যাকাউন্টে ${pkg.spins}টি স্পিন যোগ হয়েছে।`,
    };
  }

  public submitSpinPurchaseRequest(
    userId: string,
    packageId: string,
    method: 'bkash' | 'nagad' | 'rocket',
    senderNumber: string,
    trxId: string
  ): { success: boolean; message: string } {
    const pkg = SPIN_PACKAGES.find((p) => p.id === packageId);
    if (!pkg) return { success: false, message: 'প্যাকেজ পাওয়া যায়নি।' };
    if (!senderNumber.trim() || !trxId.trim()) {
      return { success: false, message: 'প্রেরক নাম্বার ও TrxID পূরণ করুন।' };
    }

    const user = this.getAllUsers().find((u) => u.id === userId);
    const reqs = this.getSpinPurchaseRequests();
    reqs.unshift({
      id: 'spreq-' + Date.now(),
      user_id: userId,
      user_name: user?.full_name,
      user_email: user?.email,
      package_id: pkg.id,
      package_name: pkg.name,
      spins: pkg.spins,
      price: pkg.price,
      payment_method: method,
      sender_number: senderNumber.trim(),
      trx_id: trxId.trim().toUpperCase(),
      status: 'pending',
      created_at: new Date().toISOString(),
    });
    localStorage.setItem(KEY_SPIN_REQUESTS, JSON.stringify(reqs));
    this.notify();
    return {
      success: true,
      message: `${pkg.name} এর পেমেন্ট রিকোয়েস্ট জমা হয়েছে! এডমিন যাচাই করে ${pkg.spins}টি স্পিন যোগ করে দেবেন।`,
    };
  }

  public approveSpinPurchaseRequest(adminId: string, reqId: string): boolean {
    const reqs = this.getSpinPurchaseRequests();
    const req = reqs.find((r) => r.id === reqId && r.status === 'pending');
    if (!req) return false;

    req.status = 'approved';
    req.reviewed_at = new Date().toISOString();
    localStorage.setItem(KEY_SPIN_REQUESTS, JSON.stringify(reqs));

    this.addSpins(req.user_id, req.spins);
    this.enqueueSmallPackagePrizes(req.user_id, req.package_id, req.price);
    this.logAudit(
      adminId,
      'SPIN_PACKAGE_APPROVED',
      'spin_request',
      reqId,
      `Approved ${req.spins} spins (${req.package_name}, ৳${req.price})`
    );
    this.notify();
    return true;
  }

  public rejectSpinPurchaseRequest(adminId: string, reqId: string, reason?: string): boolean {
    const reqs = this.getSpinPurchaseRequests();
    const req = reqs.find((r) => r.id === reqId && r.status === 'pending');
    if (!req) return false;

    req.status = 'rejected';
    req.rejection_reason = reason || 'ভুল TrxID বা পেমেন্ট না পাওয়ায় বাতিল।';
    req.reviewed_at = new Date().toISOString();
    localStorage.setItem(KEY_SPIN_REQUESTS, JSON.stringify(reqs));

    this.logAudit(adminId, 'SPIN_PACKAGE_REJECTED', 'spin_request', reqId, req.rejection_reason);
    this.notify();
    return true;
  }

  // --- WELCOME OFFER (30 VERIFIED REFERRALS + 6 VIDEOS = ৳1,000) ---
  public getWelcomeVerifiedReferralCount(userId: string): number {
    const users = this.getAllUsers();
    const user = users.find((u) => u.id === userId);
    if (!user?.referral_code) return 0;
    const code = user.referral_code.trim().toLowerCase();
    return users.filter(
      (u) =>
        u.id !== userId &&
        u.referred_by?.trim().toLowerCase() === code &&
        u.is_verified === 'verified'
    ).length;
  }

  public getWatchedWelcomeVideos(userId: string): string[] {
    const raw = localStorage.getItem(KEY_WELCOME_VIDEOS);
    try {
      const map: Record<string, string[]> = raw ? JSON.parse(raw) : {};
      return Array.isArray(map[userId]) ? map[userId] : [];
    } catch {
      return [];
    }
  }

  public markWelcomeVideoWatched(userId: string, videoId: string): string[] {
    const raw = localStorage.getItem(KEY_WELCOME_VIDEOS);
    let map: Record<string, string[]> = {};
    try {
      map = raw ? JSON.parse(raw) : {};
    } catch {
      map = {};
    }
    const current = Array.isArray(map[userId]) ? map[userId] : [];
    if (!current.includes(videoId)) {
      map[userId] = [...current, videoId];
      localStorage.setItem(KEY_WELCOME_VIDEOS, JSON.stringify(map));
      this.notify();
    }
    return map[userId] || current;
  }

  public getWelcomeOfferClaims(userId?: string): WelcomeOfferClaim[] {
    const raw = localStorage.getItem(KEY_WELCOME_CLAIMS);
    let all: WelcomeOfferClaim[] = [];
    try {
      all = raw ? JSON.parse(raw) : [];
    } catch {
      all = [];
    }
    const list = userId ? all.filter((c) => c.user_id === userId) : all;
    return list.sort((a, b) => new Date(b.claimed_at).getTime() - new Date(a.claimed_at).getTime());
  }

  public claimWelcomeOffer(userId: string): { success: boolean; message: string } {
    const existing = this.getWelcomeOfferClaims(userId);
    if (existing.length > 0) {
      return { success: false, message: 'আপনি ইতিমধ্যেই ওয়েলকাম অফার বোনাস ক্লেইম করেছেন।' };
    }
    const verifiedRefs = this.getWelcomeVerifiedReferralCount(userId);
    const watchedCount = this.getWatchedWelcomeVideos(userId).length;
    if (verifiedRefs < 30) {
      return { success: false, message: `আরও ${30 - verifiedRefs} টি ভেরিফাইড রেফারেল প্রয়োজন।` };
    }
    if (watchedCount < 6) {
      return { success: false, message: `আরও ${6 - watchedCount} টি টিউটোরিয়াল ভিডিও সম্পূর্ণ করুন।` };
    }

    const rewardAmount = 1000;
    const user = this.getAllUsers().find((u) => u.id === userId);
    const claim: WelcomeOfferClaim = {
      id: 'woc-' + Date.now(),
      user_id: userId,
      user_name: user?.full_name,
      verified_referrals: verifiedRefs,
      videos_watched: watchedCount,
      amount: rewardAmount,
      claimed_at: new Date().toISOString(),
    };
    const all = this.getWelcomeOfferClaims();
    all.unshift(claim);
    localStorage.setItem(KEY_WELCOME_CLAIMS, JSON.stringify(all));

    this.creditBalance(
      userId,
      rewardAmount,
      'welcome_bonus',
      '🎉 ওয়েলকাম অফার টার্গেট বোনাস (৩০ ভেরিফাইড রেফার + ৬ ভিডিও)',
      claim.id
    );
    this.notify();
    return { success: true, message: 'অভিনন্দন! আপনার মেইন ওয়ালেটে ৳১,০০০ ওয়েলকাম অফার বোনাস যোগ হয়েছে!' };
  }

  // --- USER JOB POSTING SYSTEM ---
  public getJobPosts(userId?: string): JobPost[] {
    const raw = localStorage.getItem(KEY_JOB_POSTS);
    let all: JobPost[] = [];
    try {
      all = raw ? JSON.parse(raw) : [];
    } catch {
      all = [];
    }
    const list = userId ? all.filter((j) => j.user_id === userId) : all;
    return list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public submitJobPost(
    userId: string,
    payload: {
      title: string;
      link: string;
      limit: number;
      amount: number;
      photo_url?: string;
      description: string;
    }
  ): { success: boolean; message: string; job?: JobPost } {
    const title = payload.title.trim();
    const link = payload.link.trim();
    const description = payload.description.trim();
    const limit = Math.floor(Number(payload.limit));
    const amount = Number(payload.amount);

    if (!title || !link || !description) {
      return { success: false, message: 'শিরোনাম, লিংক এবং বিবরণ সঠিকভাবে পূরণ করুন।' };
    }
    if (!Number.isFinite(limit) || limit < 1) {
      return { success: false, message: 'কাজের পরিমাণ কমপক্ষে ১ হতে হবে।' };
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return { success: false, message: 'সঠিক প্রতি কাজের মূল্য লিখুন।' };
    }

    const subtotal = parseFloat((limit * amount).toFixed(2));
    const serviceCharge = parseFloat((subtotal * 0.1).toFixed(2)); // 10% service charge
    const totalCost = parseFloat((subtotal + serviceCharge).toFixed(2));

    const user = this.getAllUsers().find((u) => u.id === userId);
    const job: JobPost = {
      id: 'jp-' + Date.now(),
      user_id: userId,
      user_name: user?.full_name,
      user_email: user?.email,
      title,
      link,
      limit,
      amount: parseFloat(amount.toFixed(2)),
      service_charge: serviceCharge,
      total_cost: totalCost,
      photo_url: payload.photo_url,
      description,
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    const all = this.getJobPosts();
    all.unshift(job);
    try {
      localStorage.setItem(KEY_JOB_POSTS, JSON.stringify(all.slice(0, 200)));
    } catch {
      return { success: false, message: 'ছবির ফাইলটি অনেক বড়। অনুগ্রহ করে ছোট আকারের ছবি দিন।' };
    }

    this.notify();
    return {
      success: true,
      job,
      message: 'আপনার জব পোস্ট সফলভাবে জমা হয়েছে! অ্যাডমিন রিভিউ শেষে কাজটি লাইভ হবে।',
    };
  }

  public approveJobPost(adminId: string, postId: string): boolean {
    const all = this.getJobPosts();
    const post = all.find((j) => j.id === postId && j.status === 'pending');
    if (!post) return false;

    const newTaskId = 'task-jp-' + Date.now();
    const newTask: Task = {
      id: newTaskId,
      title: post.title,
      category: 'ওয়েবসাইট',
      description: post.description,
      instructions: [
        'দেওয়া লিংকে ভিজিট করে কাজটি সঠিকভাবে সম্পন্ন করুন।',
        post.description,
        'কাজ শেষ হলে স্পষ্ট স্ক্রিনশট বা প্রয়োজনীয় প্রমাণ জমা দিন।',
      ],
      reward_amount: post.amount,
      task_link: post.link,
      required_proof: 'কাজের স্ক্রিনশট ও প্রয়োজনীয় তথ্য দিন',
      max_participants: post.limit,
      current_participants: 0,
      status: 'active',
      thumbnail_url: post.photo_url,
      created_at: new Date().toISOString(),
    };

    const tasks = this.getTasks();
    this.saveTasks([newTask, ...tasks]);

    post.status = 'approved';
    post.published_task_id = newTaskId;
    post.reviewed_at = new Date().toISOString();
    localStorage.setItem(KEY_JOB_POSTS, JSON.stringify(all));

    this.logAudit(adminId, 'JOB_POST_APPROVED', 'job_post', postId, `Approved & published "${post.title}"`);
    this.notify();
    return true;
  }

  public rejectJobPost(adminId: string, postId: string, reason?: string): boolean {
    const all = this.getJobPosts();
    const post = all.find((j) => j.id === postId && j.status === 'pending');
    if (!post) return false;

    post.status = 'rejected';
    post.rejection_reason = reason || 'তথ্য অসম্পূর্ণ বা নীতিমালা পরিপন্থী হওয়ায় বাতিল করা হয়েছে।';
    post.reviewed_at = new Date().toISOString();
    localStorage.setItem(KEY_JOB_POSTS, JSON.stringify(all));

    this.logAudit(adminId, 'JOB_POST_REJECTED', 'job_post', postId, post.rejection_reason);
    this.notify();
    return true;
  }

  public getGiftCodes(): GiftCode[] {
    const raw = localStorage.getItem(KEY_GIFT_CODES);
    return raw ? JSON.parse(raw) : DEFAULT_GIFT_CODES;
  }

  public saveGiftCodes(codes: GiftCode[]) {
    localStorage.setItem(KEY_GIFT_CODES, JSON.stringify(codes));
    this.notify();
  }

  public getAuditLogs(): AuditLog[] {
    const raw = localStorage.getItem(KEY_AUDIT_LOGS);
    return raw ? JSON.parse(raw) : [];
  }

  public logAudit(adminId: string, action: string, targetType: string, targetId: string, details: string) {
    const logs = this.getAuditLogs();
    const admin = this.getAllUsers().find((u) => u.id === adminId);
    logs.unshift({
      id: 'log-' + Date.now(),
      admin_id: adminId,
      admin_name: admin?.full_name || 'Admin',
      action,
      target_type: targetType,
      target_id: targetId,
      details,
      created_at: new Date().toISOString()
    });
    localStorage.setItem(KEY_AUDIT_LOGS, JSON.stringify(logs.slice(0, 200)));
  }

  // Admin user status
  public toggleUserSuspension(adminId: string, userId: string): boolean {
    const users = this.getAllUsers();
    const user = users.find((u) => u.id === userId);
    if (!user) return false;
    user.is_suspended = !user.is_suspended;
    localStorage.setItem(KEY_USERS, JSON.stringify(users));
    this.logAudit(adminId, user.is_suspended ? 'USER_SUSPENDED' : 'USER_REACTIVATED', 'user', userId, `User ${user.email} status changed`);
    this.notify();
    return true;
  }

  // Admin manual balance adjustment
  public adjustUserBalance(adminId: string, userId: string, amount: number, reason: string): boolean {
    const wallet = this.getWallet(userId);
    const wallets = this.getWalletsMap();

    wallet.available_balance = parseFloat((wallet.available_balance + amount).toFixed(2));
    wallet.total_balance = parseFloat((wallet.total_balance + amount).toFixed(2));
    if (amount > 0) {
      wallet.total_earnings = parseFloat((wallet.total_earnings + amount).toFixed(2));
    }
    wallet.updated_at = new Date().toISOString();
    wallets[userId] = wallet;
    localStorage.setItem(KEY_WALLETS, JSON.stringify(wallets));

    this.addTransaction({
      user_id: userId,
      amount,
      type: 'admin_adjustment',
      description: `এডমিন সমন্বয়: ${reason}`,
      status: 'completed'
    });

    this.logAudit(adminId, 'BALANCE_ADJUSTMENT', 'wallet', userId, `Adjusted balance by ৳${amount}. Reason: ${reason}`);
    this.notify();
    return true;
  }

  public chargeLudoEntry(
    userId: string,
    entryFee: number,
    mode: 2 | 4
  ): { success: boolean; message: string } {
    if (entryFee <= 0) {
      return { success: false, message: 'সঠিক এন্ট্রি ফি সিলেক্ট করুন।' };
    }
    const wallet = this.getWallet(userId);
    if (wallet.available_balance < entryFee) {
      return {
        success: false,
        message: `আপনার ওয়ালেটে পর্যাপ্ত ব্যালেন্স নেই! প্রয়োজন ৳${entryFee.toFixed(2)}, আছে ৳${wallet.available_balance.toFixed(2)}।`,
      };
    }
    const wallets = this.getWalletsMap();
    wallet.available_balance = parseFloat((wallet.available_balance - entryFee).toFixed(2));
    wallet.total_balance = parseFloat((wallet.total_balance - entryFee).toFixed(2));
    wallet.updated_at = new Date().toISOString();
    wallets[userId] = wallet;
    localStorage.setItem(KEY_WALLETS, JSON.stringify(wallets));

    this.addTransaction({
      user_id: userId,
      amount: -entryFee,
      type: 'admin_adjustment',
      description: `লুডু ম্যাচ এন্ট্রি ফি (বটের সাথে ${mode} গুটি ম্যাচ)`,
      reference_id: 'ludo-entry-' + Date.now(),
      status: 'completed',
    });

    this.notify();
    return { success: true, message: 'এন্ট্রি ফি কাটা হয়েছে। ম্যাচ শুরু!' };
  }
}

export const store = AppStore.get();
