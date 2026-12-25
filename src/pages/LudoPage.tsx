import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { store } from '../lib/store';

type PlayerSide = 'blue' | 'red'; // blue = User, red = Bot
type MatchMode = 2 | 4;
type GamePhase = 'menu' | 'playing' | 'won' | 'lost';

interface LudoStake {
  id: string;
  name: string;
  entryFee: number;
  prize: number;
  badge?: string;
}

interface LudoMatchHistory {
  id: string;
  user_id: string;
  mode: MatchMode;
  entry_fee: number;
  result: 'win' | 'loss';
  reward: number;
  created_at: string;
}

const KEY_LUDO_HISTORY = 'easy_earning_bd_ludo_history';

const LUDO_STAKES: LudoStake[] = [
  { id: 'st-5', name: 'স্টার্টার', entryFee: 5, prize: 9, badge: 'জনপ্রিয়' },
  { id: 'st-10', name: 'ব্রোঞ্জ', entryFee: 10, prize: 18, badge: 'সেরা ডিল' },
  { id: 'st-20', name: 'সিলভার', entryFee: 20, prize: 36 },
  { id: 'st-50', name: 'গোল্ড', entryFee: 50, prize: 90, badge: 'বড় জয়' },
];

// Exact 52-cell clockwise outer Ludo track starting at Blue's start (13, 6)
const MAIN_PATH: [number, number][] = [
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0],
  [6, 0], [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7],
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14],
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7],
  [14, 6],
];

const START_OFFSET: Record<PlayerSide, number> = {
  blue: 0,
  red: 26,
};

// Safe star squares on MAIN_PATH
const SAFE_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

// Home column cells (progress 51..55 -> final home 56 is center)
const HOME_COLUMNS: Record<PlayerSide, [number, number][]> = {
  blue: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
  red: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
};

// Token base coordinates (in cell centers on 15x15 grid)
const BASE_SLOTS: Record<PlayerSide, [number, number][]> = {
  blue: [[10.5, 1.5], [10.5, 3.5], [12.5, 1.5], [12.5, 3.5]],
  red: [[1.5, 10.5], [1.5, 12.5], [3.5, 10.5], [3.5, 12.5]],
};

const FINISH_SLOTS: Record<PlayerSide, [number, number][]> = {
  blue: [[7.8, 6.7], [7.8, 7.3], [8.2, 6.9], [8.2, 7.1]],
  red: [[6.2, 6.7], [6.2, 7.3], [5.8, 6.9], [5.8, 7.1]],
};

function readHistory(): LudoMatchHistory[] {
  try {
    const raw = localStorage.getItem(KEY_LUDO_HISTORY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveHistory(entries: LudoMatchHistory[]) {
  try {
    localStorage.setItem(KEY_LUDO_HISTORY, JSON.stringify(entries));
  } catch {}
}

function getMainIndex(side: PlayerSide, progress: number): number | null {
  if (progress < 0 || progress > 50) return null;
  return (START_OFFSET[side] + progress) % 52;
}

function getTokenGridCoord(side: PlayerSide, progress: number, slotIdx: number): [number, number] {
  if (progress === -1) return BASE_SLOTS[side][slotIdx];
  if (progress === 56) return FINISH_SLOTS[side][slotIdx];
  if (progress >= 51) {
    const [r, c] = HOME_COLUMNS[side][progress - 51];
    return [r + 0.5, c + 0.5];
  }
  const idx = getMainIndex(side, progress)!;
  const [r, c] = MAIN_PATH[idx];
  return [r + 0.5, c + 0.5];
}

function getMovableTokenIndices(tokens: number[], dice: number): number[] {
  const movable: number[] = [];
  tokens.forEach((p, idx) => {
    if (p === 56) return;
    if (p === -1) {
      if (dice === 6) movable.push(idx);
    } else if (p + dice <= 56) {
      movable.push(idx);
    }
  });
  return movable;
}

function chooseBotMove(own: number[], opp: number[], rolled: number, movable: number[]): number {
  let bestIdx = movable[0];
  let bestScore = -999;

  for (const idx of movable) {
    const cur = own[idx];
    const next = cur === -1 ? 0 : cur + rolled;
    let score = next;

    if (next === 56) score += 1000;
    if (cur === -1) score += 50;

    const nextMain = getMainIndex('red', next);
    if (nextMain !== null) {
      if (SAFE_INDICES.has(nextMain)) score += 35;
      else {
        const hitsPlayer = opp.some((p) => getMainIndex('blue', p) === nextMain);
        if (hitsPlayer) score += 500;
      }
    }

    if (next >= 51 && cur < 51) score += 80;

    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  }
  return bestIdx;
}

// Dice face dot positions (3x3 normalized)
const DICE_DOTS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[26, 26], [74, 74]],
  3: [[26, 26], [50, 50], [74, 74]],
  4: [[26, 26], [74, 26], [26, 74], [74, 74]],
  5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  6: [[26, 22], [74, 22], [26, 50], [74, 50], [26, 78], [74, 78]],
};

const DiceIcon: React.FC<{ value: number; rolling: boolean }> = ({ value, rolling }) => (
  <svg
    viewBox="0 0 100 100"
    className={`w-12 h-12 rounded-2xl bg-white shadow-md border-2 border-slate-200 transition-transform ${
      rolling ? 'animate-spin' : ''
    }`}
  >
    {(DICE_DOTS[value] || DICE_DOTS[1]).map(([cx, cy], i) => (
      <circle
        key={i}
        cx={cx}
        cy={cy}
        r={9}
        fill={value === 6 || value === 1 ? '#dc2626' : '#1e3a8a'}
      />
    ))}
  </svg>
);

export const LudoPage: React.FC = () => {
  const currentUser = store.getCurrentUser();
  const wallet = currentUser ? store.getWallet(currentUser.id) : null;

  const [mode, setMode] = useState<MatchMode>(2);
  const [selectedStakeId, setSelectedStakeId] = useState<string>(LUDO_STAKES[0].id);
  const [activeStake, setActiveStake] = useState<LudoStake>(LUDO_STAKES[0]);
  const [phase, setPhase] = useState<GamePhase>('menu');
  const [blueTokens, setBlueTokens] = useState<number[]>([-1, -1]);
  const [redTokens, setRedTokens] = useState<number[]>([-1, -1]);
  const [turn, setTurn] = useState<PlayerSide>('blue');
  const [dice, setDice] = useState<number>(6);
  const [rolling, setRolling] = useState(false);
  const [awaitingMove, setAwaitingMove] = useState(false);
  const [movableIds, setMovableIds] = useState<number[]>([]);
  const [statusMsg, setStatusMsg] = useState<string>('আপনার পালা! ছক্কা চালুন');
  const [entryError, setEntryError] = useState<string | null>(null);
  const [historyTick, setHistoryTick] = useState(0);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [lastReward, setLastReward] = useState<number>(0);

  // Imperative refs guarantee bot turns are NEVER cancelled by React re-renders
  const gameIdRef = useRef<number>(0);
  const timersRef = useRef<number[]>([]);
  const blueRef = useRef<number[]>([-1, -1]);
  const redRef = useRef<number[]>([-1, -1]);
  const activeStakeRef = useRef<LudoStake>(LUDO_STAKES[0]);
  const modeRef = useRef<MatchMode>(2);
  const claimedRef = useRef<boolean>(false);

  const selectedStake = useMemo(
    () => LUDO_STAKES.find((s) => s.id === selectedStakeId) || LUDO_STAKES[0],
    [selectedStakeId]
  );

  const userHistory = useMemo(() => {
    if (!currentUser) return [];
    return readHistory()
      .filter((h) => h.user_id === currentUser.id)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id, historyTick]);

  const totalWins = useMemo(() => userHistory.filter((h) => h.result === 'win').length, [userHistory]);
  const totalEarned = useMemo(
    () => userHistory.reduce((sum, h) => sum + (h.reward || 0), 0),
    [userHistory]
  );

  const cancelAllTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const schedule = (fn: () => void, ms: number, gId: number) => {
    const id = window.setTimeout(() => {
      if (gameIdRef.current !== gId) return;
      fn();
    }, ms);
    timersRef.current.push(id);
  };

  useEffect(() => {
    return () => {
      gameIdRef.current += 1;
      cancelAllTimers();
    };
  }, []);

  const finishMatch = (winner: PlayerSide, gId: number) => {
    if (gameIdRef.current !== gId || claimedRef.current) return;
    claimedRef.current = true;
    cancelAllTimers();
    setAwaitingMove(false);
    setMovableIds([]);
    setRolling(false);

    const stake = activeStakeRef.current;
    const matchMode = modeRef.current;
    let awarded = 0;

    if (winner === 'blue' && currentUser) {
      const ok = store.creditBalance(
        currentUser.id,
        stake.prize,
        'task_reward',
        `লুডু জয় পুরস্কার (এন্ট্রি ৳${stake.entryFee}, ${matchMode} গুটি ম্যাচ)`,
        'ludo-win-' + Date.now()
      );
      if (ok) awarded = stake.prize;
    }

    setLastReward(awarded);

    if (currentUser) {
      const all = readHistory();
      all.unshift({
        id: 'ludo-' + Date.now(),
        user_id: currentUser.id,
        mode: matchMode,
        entry_fee: stake.entryFee,
        result: winner === 'blue' ? 'win' : 'loss',
        reward: awarded,
        created_at: new Date().toISOString(),
      });
      saveHistory(all);
      setHistoryTick((t) => t + 1);
    }

    if (winner === 'blue') {
      setPhase('won');
      setStatusMsg('অভিনন্দন! আপনি বটকে হারিয়েছেন!');
      try {
        confetti({ particleCount: 95, spread: 75, origin: { y: 0.6 } });
      } catch {}
    } else {
      setPhase('lost');
      setStatusMsg('বট জিতে গেছে! আবার চেষ্টা করুন।');
    }
  };

  // Forward declaration via ref so applyMove and runBotTurn call each other cleanly
  const runBotTurn = (gId: number) => {
    if (gameIdRef.current !== gId) return;
    setTurn('red');
    setAwaitingMove(false);
    setMovableIds([]);
    setStatusMsg('বট ছক্কা চালছে...');

    schedule(() => {
      setRolling(true);
      const rolled = Math.floor(Math.random() * 6) + 1;

      schedule(() => {
        setDice(rolled);
        setRolling(false);
        const curRed = redRef.current;
        const curBlue = blueRef.current;
        const movable = getMovableTokenIndices(curRed, rolled);

        if (movable.length === 0) {
          setStatusMsg(`বটের ${rolled} পড়েছে — চাল নেই! আপনার পালা।`);
          schedule(() => {
            setTurn('blue');
            setStatusMsg('আপনার পালা! ছক্কা চালুন');
          }, 650, gId);
          return;
        }

        const chosen = chooseBotMove(curRed, curBlue, rolled, movable);
        setStatusMsg(`বট ${rolled} ফেলেছে! গুটি এগোচ্ছে...`);
        schedule(() => {
          applyMove('red', chosen, rolled, gId);
        }, 500, gId);
      }, 450, gId);
    }, 550, gId);
  };

  const applyMove = (side: PlayerSide, tokenIdx: number, rolled: number, gId: number) => {
    if (gameIdRef.current !== gId) return;

    const nextBlue = [...blueRef.current];
    const nextRed = [...redRef.current];
    const own = side === 'blue' ? nextBlue : nextRed;
    const opp = side === 'blue' ? nextRed : nextBlue;
    const oppSide: PlayerSide = side === 'blue' ? 'red' : 'blue';

    const curPos = own[tokenIdx];
    const newPos = curPos === -1 ? 0 : curPos + rolled;
    own[tokenIdx] = newPos;

    let captured = false;
    const finishedOne = newPos === 56;

    if (newPos >= 0 && newPos <= 50) {
      const landedMain = getMainIndex(side, newPos)!;
      if (!SAFE_INDICES.has(landedMain)) {
        for (let i = 0; i < opp.length; i++) {
          const oppMain = getMainIndex(oppSide, opp[i]);
          if (oppMain === landedMain) {
            opp[i] = -1;
            captured = true;
          }
        }
      }
    }

    blueRef.current = nextBlue;
    redRef.current = nextRed;
    setBlueTokens(nextBlue);
    setRedTokens(nextRed);
    setAwaitingMove(false);
    setMovableIds([]);

    if (own.every((p) => p === 56)) {
      finishMatch(side, gId);
      return;
    }

    const extraTurn = rolled === 6 || captured || finishedOne;
    if (extraTurn) {
      if (side === 'blue') {
        setTurn('blue');
        setStatusMsg(
          captured
            ? 'দারুণ! বটের গুটি কেটেছেন — আবার চালুন!'
            : finishedOne
            ? 'গুটি ঘরে পৌঁছেছে! বোনাস চাল!'
            : '৬ পড়েছে! আরেকবার ছক্কা চালুন!'
        );
      } else {
        setStatusMsg(
          captured
            ? 'বট আপনার গুটি কেটেছে! বট আবার চালবে...'
            : finishedOne
            ? 'বটের গুটি ঘরে পৌঁছেছে! বট আবার চালবে...'
            : 'বটের ৬ পড়েছে! বট আবার চালবে...'
        );
        schedule(() => runBotTurn(gId), 650, gId);
      }
    } else if (side === 'blue') {
      runBotTurn(gId);
    } else {
      setTurn('blue');
      setStatusMsg('আপনার পালা! ছক্কা চালুন');
    }
  };

  const handleStartPaidGame = () => {
    setEntryError(null);
    if (!currentUser) {
      setEntryError('লুডু খেলতে অনুগ্রহ করে আগে লগইন করুন।');
      return;
    }

    const charge = store.chargeLudoEntry(currentUser.id, selectedStake.entryFee, mode);
    if (!charge.success) {
      setEntryError(charge.message);
      return;
    }

    cancelAllTimers();
    gameIdRef.current += 1;
    claimedRef.current = false;

    const initial = Array(mode).fill(-1);
    blueRef.current = [...initial];
    redRef.current = [...initial];
    activeStakeRef.current = selectedStake;
    modeRef.current = mode;

    setActiveStake(selectedStake);
    setBlueTokens([...initial]);
    setRedTokens([...initial]);
    setTurn('blue');
    setDice(6);
    setRolling(false);
    setAwaitingMove(false);
    setMovableIds([]);
    setLastReward(0);
    setPhase('playing');
    setStatusMsg('ম্যাচ শুরু! ছক্কা চালতে বাটনে চাপ দিন (৬ পড়লে গুটি বের হবে)');
  };

  const handleExitToMenu = () => {
    gameIdRef.current += 1;
    cancelAllTimers();
    setRolling(false);
    setAwaitingMove(false);
    setMovableIds([]);
    setEntryError(null);
    setPhase('menu');
  };

  // Player rolls dice
  const handlePlayerRoll = () => {
    if (phase !== 'playing' || turn !== 'blue' || rolling || awaitingMove) return;
    const gId = gameIdRef.current;
    setRolling(true);
    setStatusMsg('ছক্কা ঘুরছে...');

    const rolled = Math.floor(Math.random() * 6) + 1;
    schedule(() => {
      setDice(rolled);
      setRolling(false);
      const movable = getMovableTokenIndices(blueRef.current, rolled);
      if (movable.length === 0) {
        setStatusMsg(`${rolled} পড়েছে — চালার মতো গুটি নেই। বটের পালা!`);
        schedule(() => runBotTurn(gId), 650, gId);
        return;
      }
      if (movable.length === 1) {
        setStatusMsg(`${rolled} পড়েছে! গুটি এগোচ্ছে...`);
        schedule(() => applyMove('blue', movable[0], rolled, gId), 380, gId);
      } else {
        setMovableIds(movable);
        setAwaitingMove(true);
        setStatusMsg(`${rolled} পড়েছে! ঝিলমিল করা গুটিতে ক্লিক করুন`);
      }
    }, 450, gId);
  };

  const handleSelectBlueToken = (idx: number) => {
    if (phase !== 'playing' || turn !== 'blue' || !awaitingMove || !movableIds.includes(idx)) return;
    applyMove('blue', idx, dice, gameIdRef.current);
  };

  const blueDone = blueTokens.filter((p) => p === 56).length;
  const redDone = redTokens.filter((p) => p === 56).length;

  const renderedTokens = useMemo(() => {
    const items: Array<{ side: PlayerSide; idx: number; x: number; y: number; movable: boolean }> = [];
    const coordCount = new Map<string, number>();
    const pushSide = (side: PlayerSide, arr: number[]) => {
      arr.forEach((p, idx) => {
        const [r, c] = getTokenGridCoord(side, p, idx);
        const key = `${r.toFixed(1)},${c.toFixed(1)}`;
        const count = coordCount.get(key) || 0;
        coordCount.set(key, count + 1);
        const jitterX = count === 0 ? 0 : count % 2 === 1 ? 0.16 : -0.16;
        const jitterY = count === 0 ? 0 : count > 1 ? 0.16 : -0.16;
        items.push({
          side,
          idx,
          x: (c + jitterX) * 20,
          y: (r + jitterY) * 20,
          movable: side === 'blue' && turn === 'blue' && awaitingMove && movableIds.includes(idx),
        });
      });
    };
    pushSide('red', redTokens);
    pushSide('blue', blueTokens);
    return items;
  }, [blueTokens, redTokens, turn, awaitingMove, movableIds]);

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

      {/* Header Stats Card */}
      <div className="bg-gradient-to-br from-[#1e3a8a] via-[#1d4ed8] to-[#2563eb] rounded-3xl p-4 sm:p-5 text-white shadow-lg">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-bold uppercase tracking-wide mb-1.5">
              <i className="fa-solid fa-dice text-amber-300"></i>
              Ludo vs Bot
            </span>
            <h1 className="text-lg sm:text-xl font-extrabold">লুডু খেলে জিতুন নগদ টাকা</h1>
            <p className="text-[11px] text-blue-100 mt-0.5">
              ওয়ালেট ব্যালেন্স: <strong className="text-amber-300">৳{(wallet?.available_balance || 0).toFixed(2)}</strong>
            </p>
          </div>
          <div className="text-right shrink-0 bg-white/10 border border-white/15 rounded-2xl px-3 py-2">
            <span className="text-[10px] text-blue-100 block font-semibold">মোট জয়</span>
            <span className="text-sm font-black text-amber-300">{totalWins} বার</span>
            <span className="text-[10px] text-emerald-300 font-bold block">
              +৳{totalEarned.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Menu / Entry Fee Selection Card */}
      {phase === 'menu' && (
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="text-center space-y-1">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center text-2xl mb-1.5">
              <i className="fa-solid fa-dice"></i>
            </div>
            <h2 className="text-base font-extrabold text-slate-900">এন্ট্রি ফি সিলেক্ট করে ম্যাচ শুরু করুন</h2>
            <p className="text-xs text-slate-500">
              আপনি (নীল গুটি) বনাম বট (লাল গুটি) — জিতলেই পুরস্কার সরাসরি মেইন ওয়ালেটে!
            </p>
          </div>

          {/* Entry Fee Packages */}
          <div className="space-y-2">
            <label className="text-[11px] font-extrabold text-slate-700 block">১. এন্ট্রি ফি ও পুরস্কার বেছে নিন:</label>
            <div className="grid grid-cols-2 gap-2.5">
              {LUDO_STAKES.map((st) => {
                const active = st.id === selectedStakeId;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setSelectedStakeId(st.id);
                      setEntryError(null);
                    }}
                    className={`relative p-3 rounded-2xl border-2 text-left transition-all ${
                      active
                        ? 'border-blue-600 bg-blue-50 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-blue-200'
                    }`}
                  >
                    {st.badge && (
                      <span className="absolute -top-2 right-2 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black">
                        {st.badge}
                      </span>
                    )}
                    <span className="text-[11px] font-extrabold text-slate-800 block">{st.name}</span>
                    <span className="text-sm font-black text-blue-900 block mt-0.5">
                      এন্ট্রি: ৳{st.entryFee}
                    </span>
                    <span className="text-[11px] font-bold text-emerald-700 block">
                      জিতলে: ৳{st.prize}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Match Mode */}
          <div className="space-y-2">
            <label className="text-[11px] font-extrabold text-slate-700 block">২. খেলার ধরন বেছে নিন:</label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMode(2)}
                className={`p-3 rounded-2xl border-2 text-left transition-all ${
                  mode === 2
                    ? 'border-blue-600 bg-blue-50 text-blue-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-blue-200'
                }`}
              >
                <span className="text-xs font-extrabold block">দ্রুত ম্যাচ (২ গুটি)</span>
                <span className="text-[10px] text-slate-500 block mt-0.5">সহজ ও দ্রুত • ~২ মিনিট</span>
              </button>
              <button
                type="button"
                onClick={() => setMode(4)}
                className={`p-3 rounded-2xl border-2 text-left transition-all ${
                  mode === 4
                    ? 'border-blue-600 bg-blue-50 text-blue-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-blue-200'
                }`}
              >
                <span className="text-xs font-extrabold block">ক্লাসিক ম্যাচ (৪ গুটি)</span>
                <span className="text-[10px] text-slate-500 block mt-0.5">সম্পূর্ণ চ্যালেঞ্জ</span>
              </button>
            </div>
          </div>

          {entryError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>{entryError}</span>
              <a
                href="/add-money.html"
                className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold shrink-0 text-center"
              >
                অ্যাড মানি করুন
              </a>
            </div>
          )}

          <button
            type="button"
            onClick={handleStartPaidGame}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#1e3a8a] to-[#2563eb] hover:from-blue-900 hover:to-blue-700 text-white font-extrabold text-sm shadow-md active:scale-[0.99] transition-all flex items-center justify-center gap-2"
          >
            <i className="fa-solid fa-play"></i>
            <span>৳{selectedStake.entryFee} দিয়ে খেলা শুরু করুন (জিতলে ৳{selectedStake.prize})</span>
          </button>
        </div>
      )}

      {/* Active Game Board */}
      {phase !== 'menu' && (
        <div className="space-y-3">
          {/* Active Stake Badge */}
          <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-2xl px-3.5 py-2 text-xs">
            <span className="font-bold text-amber-900">
              এন্ট্রি ফি: <strong>৳{activeStake.entryFee}</strong>
            </span>
            <span className="font-extrabold text-emerald-700">
              জিতলে পাবেন: ৳{activeStake.prize}
            </span>
          </div>

          {/* Scoreboard Strip */}
          <div className="grid grid-cols-2 gap-2.5">
            <div
              className={`p-2.5 rounded-2xl border-2 flex items-center justify-between transition-all ${
                turn === 'blue' && phase === 'playing'
                  ? 'bg-blue-50 border-blue-600 shadow-sm'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-black shrink-0">
                  <i className="fa-solid fa-user"></i>
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold text-blue-900 truncate">আপনি (নীল)</p>
                  <p className="text-[10px] text-slate-500 font-bold">
                    ঘরে: {blueDone}/{mode}
                  </p>
                </div>
              </div>
              {turn === 'blue' && phase === 'playing' && (
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-ping shrink-0" />
              )}
            </div>

            <div
              className={`p-2.5 rounded-2xl border-2 flex items-center justify-between transition-all ${
                turn === 'red' && phase === 'playing'
                  ? 'bg-rose-50 border-rose-500 shadow-sm'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs font-black shrink-0">
                  <i className="fa-solid fa-robot"></i>
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold text-rose-800 truncate">বট (লাল)</p>
                  <p className="text-[10px] text-slate-500 font-bold">
                    ঘরে: {redDone}/{mode}
                  </p>
                </div>
              </div>
              {turn === 'red' && phase === 'playing' && (
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping shrink-0" />
              )}
            </div>
          </div>

          {/* 15x15 SVG Ludo Board */}
          <div className="bg-white rounded-3xl p-2 sm:p-3 border border-slate-200 shadow-md">
            <svg viewBox="0 0 300 300" className="w-full max-w-[420px] mx-auto block select-none rounded-xl overflow-hidden border-2 border-slate-800 bg-white">
              {/* Outer Path Grid Cells */}
              {MAIN_PATH.map(([r, c], idx) => {
                let fill = '#ffffff';
                if (idx === 0) fill = '#bfdbfe';
                else if (idx === 26) fill = '#fecaca';
                else if (idx === 13) fill = '#bbf7d0';
                else if (idx === 39) fill = '#fef08a';
                return (
                  <g key={`p-${idx}`}>
                    <rect
                      x={c * 20}
                      y={r * 20}
                      width={20}
                      height={20}
                      fill={fill}
                      stroke="#94a3b8"
                      strokeWidth={0.7}
                    />
                    {SAFE_INDICES.has(idx) && (
                      <text
                        x={c * 20 + 10}
                        y={r * 20 + 14}
                        textAnchor="middle"
                        fontSize={11}
                        fill={idx === 0 ? '#1d4ed8' : idx === 26 ? '#dc2626' : '#64748b'}
                        fontWeight="bold"
                      >
                        ★
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Home Columns */}
              {HOME_COLUMNS.blue.map(([r, c], i) => (
                <rect key={`hb-${i}`} x={c * 20} y={r * 20} width={20} height={20} fill="#60a5fa" stroke="#1d4ed8" strokeWidth={0.7} />
              ))}
              {HOME_COLUMNS.red.map(([r, c], i) => (
                <rect key={`hr-${i}`} x={c * 20} y={r * 20} width={20} height={20} fill="#f87171" stroke="#b91c1c" strokeWidth={0.7} />
              ))}
              {[1, 2, 3, 4, 5].map((c) => (
                <rect key={`hg-${c}`} x={c * 20} y={140} width={20} height={20} fill="#e2e8f0" stroke="#cbd5e1" strokeWidth={0.7} />
              ))}
              {[9, 10, 11, 12, 13].map((c) => (
                <rect key={`hy-${c}`} x={c * 20} y={140} width={20} height={20} fill="#e2e8f0" stroke="#cbd5e1" strokeWidth={0.7} />
              ))}

              {/* 4 Corner Bases */}
              <rect x={0} y={0} width={120} height={120} fill="#e2e8f0" stroke="#475569" strokeWidth={1.2} />
              <rect x={18} y={18} width={84} height={84} rx={10} fill="#f8fafc" stroke="#94a3b8" strokeWidth={1} />
              <text x={60} y={64} textAnchor="middle" fontSize={10} fill="#64748b" fontWeight="bold">
                লুডু
              </text>

              <rect x={180} y={0} width={120} height={120} fill="#dc2626" stroke="#7f1d1d" strokeWidth={1.2} />
              <rect x={196} y={16} width={88} height={88} rx={10} fill="#fff1f2" stroke="#fca5a5" strokeWidth={1.2} />
              {BASE_SLOTS.red.map(([r, c], i) => (
                <circle key={`bsr-${i}`} cx={c * 20} cy={r * 20} r={11} fill="#fee2e2" stroke="#ef4444" strokeWidth={1.2} />
              ))}

              <rect x={0} y={180} width={120} height={120} fill="#1d4ed8" stroke="#1e3a8a" strokeWidth={1.2} />
              <rect x={16} y={196} width={88} height={88} rx={10} fill="#eff6ff" stroke="#93c5fd" strokeWidth={1.2} />
              {BASE_SLOTS.blue.map(([r, c], i) => (
                <circle key={`bsb-${i}`} cx={c * 20} cy={r * 20} r={11} fill="#dbeafe" stroke="#2563eb" strokeWidth={1.2} />
              ))}

              <rect x={180} y={180} width={120} height={120} fill="#e2e8f0" stroke="#475569" strokeWidth={1.2} />
              <rect x={198} y={198} width={84} height={84} rx={10} fill="#f8fafc" stroke="#94a3b8" strokeWidth={1} />
              <text x={240} y={244} textAnchor="middle" fontSize={10} fill="#047857" fontWeight="bold">
                জয় ৳{activeStake.prize}
              </text>

              {/* Center Finish Zone */}
              <polygon points="120,120 180,120 150,150" fill="#dc2626" />
              <polygon points="120,180 180,180 150,150" fill="#1d4ed8" />
              <polygon points="120,120 120,180 150,150" fill="#cbd5e1" />
              <polygon points="180,120 180,180 150,150" fill="#cbd5e1" />
              <circle cx={150} cy={150} r={9} fill="#fef08a" stroke="#ca8a04" strokeWidth={1.2} />
              <text x={150} y={153.5} textAnchor="middle" fontSize={9} fontWeight="bold" fill="#854d0e">
                ★
              </text>

              {/* Tokens */}
              {renderedTokens.map((tk) => {
                const isBlue = tk.side === 'blue';
                return (
                  <g
                    key={`${tk.side}-${tk.idx}`}
                    onClick={() => isBlue && handleSelectBlueToken(tk.idx)}
                    style={{ cursor: tk.movable ? 'pointer' : 'default' }}
                  >
                    {tk.movable && (
                      <circle
                        cx={tk.x}
                        cy={tk.y}
                        r={11.5}
                        fill="none"
                        stroke="#facc15"
                        strokeWidth={2.5}
                        className="animate-ping"
                      />
                    )}
                    <circle
                      cx={tk.x}
                      cy={tk.y}
                      r={tk.movable ? 9.5 : 8}
                      fill={isBlue ? '#2563eb' : '#dc2626'}
                      stroke={tk.movable ? '#fef08a' : '#ffffff'}
                      strokeWidth={tk.movable ? 2.4 : 1.8}
                    />
                    <circle cx={tk.x} cy={tk.y} r={3.2} fill="#ffffff" opacity={0.9} />
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Controls & Status Bar */}
          <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <DiceIcon value={dice} rolling={rolling} />
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900 leading-snug">{statusMsg}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {turn === 'blue' ? '৬ পড়লে বের হবে ও বোনাস চাল পাবেন' : 'বট স্বয়ংক্রিয়ভাবে খেলছে...'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handlePlayerRoll}
              disabled={phase !== 'playing' || turn !== 'blue' || rolling || awaitingMove}
              className="px-4 py-3 rounded-xl bg-gradient-to-r from-[#1e3a8a] to-[#2563eb] hover:from-blue-900 hover:to-blue-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-extrabold shadow-sm active:scale-95 transition-all shrink-0"
            >
              {rolling ? 'ঘুরছে...' : 'ছক্কা চালুন'}
            </button>
          </div>

          <div className="flex items-center justify-end px-1">
            <button
              type="button"
              onClick={handleExitToMenu}
              className="text-[11px] font-bold text-slate-500 hover:text-rose-600 flex items-center gap-1"
            >
              <i className="fa-solid fa-arrow-right-from-bracket"></i> ম্যাচ ছেড়ে মেন্যুতে যান
            </button>
          </div>
        </div>
      )}

      {/* Win / Loss Result Modal */}
      {(phase === 'won' || phase === 'lost') && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 text-center shadow-2xl border border-slate-200 space-y-4">
            <div
              className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center text-4xl ${
                phase === 'won' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'
              }`}
            >
              <i className={`fa-solid ${phase === 'won' ? 'fa-trophy' : 'fa-face-frown'}`}></i>
            </div>

            <div className="space-y-1">
              <h2 className="text-xl font-black text-slate-900">
                {phase === 'won' ? 'অভিনন্দন! আপনি জিতেছেন!' : 'বট জিতে গেছে!'}
              </h2>
              {phase === 'won' ? (
                <p className="text-sm font-extrabold text-emerald-600">
                  +৳{lastReward.toFixed(2)} আপনার মেইন ওয়ালেটে যোগ হয়েছে!
                </p>
              ) : (
                <p className="text-xs text-slate-500">
                  এন্ট্রি ফি ৳{activeStake.entryFee} কাটা হয়েছে। আরেকবার খেলে জিতে নিন ৳{activeStake.prize}!
                </p>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleExitToMenu}
                className="flex-1 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold shadow-sm"
              >
                <i className="fa-solid fa-rotate-right mr-1"></i> নতুন ম্যাচ খেলুন
              </button>
              <a
                href="/dashboard.html"
                className="flex-1 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold flex items-center justify-center"
              >
                ড্যাশবোর্ড
              </a>
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[80vh]">
            <div className="p-4 bg-[#1e3a8a] text-white flex items-center justify-between">
              <h3 className="text-sm font-extrabold flex items-center gap-2">
                <i className="fa-solid fa-clock-rotate-left"></i>
                লুডু ম্যাচ হিস্ট্রি ({userHistory.length})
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
                <p className="text-xs text-slate-400 text-center py-8">এখনো কোনো ম্যাচ খেলেননি।</p>
              ) : (
                userHistory.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        {h.result === 'win' ? 'জয়ী' : 'পরাজিত'} • {h.mode} গুটি • এন্ট্রি ৳{h.entry_fee || 5}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {new Date(h.created_at).toLocaleString('bn-BD')}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-extrabold ${
                        h.reward > 0 ? 'text-emerald-600' : 'text-rose-500'
                      }`}
                    >
                      {h.reward > 0 ? `+৳${h.reward.toFixed(2)}` : `-৳${h.entry_fee || 5}`}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Rules Card */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs space-y-2">
        <h3 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
          <i className="fa-solid fa-circle-info text-blue-700"></i>
          খেলার নিয়মাবলী
        </h3>
        <ul className="text-[11px] text-slate-600 space-y-1 list-disc list-inside leading-relaxed">
          <li>ম্যাচ শুরু করতে মেইন ওয়ালেট থেকে নির্বাচিত <strong>এন্ট্রি ফি</strong> (৳৫ / ৳১০ / ৳২০ / ৳৫০) কাটা হবে।</li>
          <li><strong>৬ পড়লে</strong> ঘর থেকে গুটি বের হবে এবং আরেকবার চালার সুযোগ পাবেন।</li>
          <li><strong>★ স্টার ঘর</strong> নিরাপদ — এখানে কেউ কারও গুটি কাটতে পারবে না।</li>
          <li>বটকে হারালেই পুরো পুরস্কার (<strong>৳৯ / ৳১৮ / ৳৩৬ / ৳৯০</strong>) সাথে সাথে মেইন ওয়ালেটে যোগ হবে।</li>
        </ul>
      </div>
    </div>
  );
};
