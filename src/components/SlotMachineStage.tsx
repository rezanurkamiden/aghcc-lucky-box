import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  ArrowDownAZ,
  ArrowRight,
  Crown,
  ListChecks,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import type { EventSettings, Participant } from '../types';
import { audioEngine } from '../utils/audioEngine';

interface SlotItem {
  index: number;
  label: string;
}

interface SlotMachineStageProps {
  settings: EventSettings;
  slotWonIndices: number[];
  participants: Participant[];
  onUpdateSlotText: (text: string) => void;
  onUpdateSlotDuration: (seconds: number) => void;
  onResetSlotWon: () => void;
  onWin: (itemIndex: number, itemLabel: string, winnerParticipant: Participant | null) => void;
  onRequestReset: () => void;
  onShowNotice: (msg: string) => void;
}

const SPIN_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-';

export const SlotMachineStage: React.FC<SlotMachineStageProps> = ({
  settings,
  slotWonIndices,
  participants,
  onUpdateSlotText,
  onUpdateSlotDuration,
  onResetSlotWon,
  onWin,
  onRequestReset,
  onShowNotice,
}) => {
  const [isSpinning, setIsSpinning] = useState(false);
  const [remainingSec, setRemainingSec] = useState<number | null>(null);
  const [leverPulled, setLeverPulled] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<'entri' | 'hasil'>('entri');
  const [bulbPhase, setBulbPhase] = useState(0);

  // For character-reel mode (codes/numbers <= 12 chars) using continuous vertical tape strips
  const [idleChars, setIdleChars] = useState<string[]>(['G', 'A', 'T', 'S', 'B', 'Y']);
  const [reelStrips, setReelStrips] = useState<string[][] | null>(null);
  const [reelDurations, setReelDurations] = useState<number[]>([]);
  const [lockedCount, setLockedCount] = useState<number>(6);
  const [spinSeq, setSpinSeq] = useState<number>(0);

  // For wide-drum mode (longer names > 12 chars)
  const [drumTriple, setDrumTriple] = useState<[string, string, string]>([
    '---',
    'READY TO SPIN',
    '---',
  ]);

  const [winnerData, setWinnerData] = useState<{
    label: string;
    participant: Participant | null;
  } | null>(null);

  const timersRef = useRef<number[]>([]);

  const allItems = useMemo<SlotItem[]>(() => {
    return settings.slotItemsText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((label, index) => ({ index, label }));
  }, [settings.slotItemsText]);

  const availableItems = useMemo(
    () => allItems.filter((item) => !slotWonIndices.includes(item.index)),
    [allItems, slotWonIndices]
  );

  const wonItems = useMemo(
    () => allItems.filter((item) => slotWonIndices.includes(item.index)),
    [allItems, slotWonIndices]
  );

  const maxLen = useMemo(
    () => Math.max(3, ...availableItems.map((i) => i.label.length)),
    [availableItems]
  );
  const useCharReels = maxLen <= 12;

  // Sync initial display when idle & items change
  useEffect(() => {
    if (isSpinning || winnerData) return;
    setReelStrips(null);
    if (availableItems.length === 0) {
      setIdleChars(['D', 'O', 'N', 'E']);
      setLockedCount(4);
      setDrumTriple(['---', 'SEMUA TERUNDI', '---']);
      return;
    }
    if (useCharReels) {
      const sample = availableItems[0].label.padEnd(maxLen, ' ').split('');
      setIdleChars(sample.map((c) => (c === ' ' ? '•' : c)));
      setLockedCount(sample.length);
    } else {
      const prev = availableItems[availableItems.length - 1]?.label || '---';
      const curr = availableItems[0]?.label || '---';
      const next = availableItems[1]?.label || availableItems[0]?.label || '---';
      setDrumTriple([prev, curr, next]);
    }
  }, [availableItems, isSpinning, maxLen, useCharReels, winnerData]);

  // Chasing marquee bulbs
  useEffect(() => {
    const id = window.setInterval(
      () => setBulbPhase((p) => (p + 1) % 2),
      isSpinning ? 140 : 550
    );
    return () => clearInterval(id);
  }, [isSpinning]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  const handleShuffleEntries = () => {
    const arr = allItems.map((i) => i.label);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    onUpdateSlotText(arr.join('\n'));
  };

  const handleSortEntries = () => {
    const arr = [...allItems.map((i) => i.label)].sort((a, b) => a.localeCompare(b));
    onUpdateSlotText(arr.join('\n'));
  };

  const fireJackpotCelebration = (picked: SlotItem, participant: Participant | null) => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
    setIsSpinning(false);
    setRemainingSec(null);
    audioEngine.playWinner();
    audioEngine.playConfetti();
    const colors = ['#D4AF37', '#F5D76E', '#FFF3B0', '#FFFFFF', '#AA771C'];
    confetti({ particleCount: 130, spread: 90, origin: { y: 0.5 }, colors, zIndex: 100 });
    window.setTimeout(() => {
      confetti({
        particleCount: 75,
        angle: 60,
        spread: 65,
        origin: { x: 0.12, y: 0.6 },
        colors,
        zIndex: 100,
      });
      confetti({
        particleCount: 75,
        angle: 120,
        spread: 65,
        origin: { x: 0.88, y: 0.6 },
        colors,
        zIndex: 100,
      });
    }, 260);
    setWinnerData({ label: picked.label, participant });
    onWin(picked.index, picked.label, participant);
  };

  const handleSpin = () => {
    if (isSpinning || winnerData) return;

    if (availableItems.length === 0) {
      onShowNotice('Semua nomor/entri Slot Machine telah terundi! Tekan RESET untuk mengulang.');
      return;
    }

    let chosenParticipant: Participant | null = null;
    if (settings.drawMode === 'participant') {
      const eligible = participants.filter((p) => !p.hasWon);
      if (eligible.length === 0) {
        onShowNotice('Tidak ada peserta yang tersisa! Tambahkan peserta di Admin Panel.');
        return;
      }
      chosenParticipant = eligible[Math.floor(Math.random() * eligible.length)];
    }

    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];

    const picked = availableItems[Math.floor(Math.random() * availableItems.length)];

    // Pull lever animation
    setLeverPulled(true);
    const leverTimer = window.setTimeout(() => setLeverPulled(false), 550);
    timersRef.current.push(leverTimer);

    setIsSpinning(true);

    const totalSec = Math.max(5, Math.min(60, settings.slotDuration || 20));
    setRemainingSec(totalSec);
    const countdownInterval = window.setInterval(() => {
      setRemainingSec((prev) => (prev !== null && prev > 1 ? prev - 1 : prev));
    }, 1000);
    timersRef.current.push(countdownInterval);

    if (useCharReels) {
      const targetArr = picked.label.padEnd(maxLen, ' ').split('');
      const reelCount = targetArr.length;
      setLockedCount(0);

      // Dramatic Grand Prize spin duration (5–60s) with intense slow-down on final digits
      const baseSec = totalSec * 0.34;
      const extraWindowSec = totalSec - baseSec;

      const durations: number[] = [];
      const strips: string[][] = targetArr.map((targetChar, r) => {
        const ratio = reelCount > 1 ? r / (reelCount - 1) : 1;
        // Exponential curve so final 2-3 reels take noticeably longer and crawl slowly at the end
        const dur = Number((baseSec + extraWindowSec * Math.pow(ratio, 2.0)).toFixed(2));
        durations.push(dur);

        // Strip length scales with reel duration so high-speed spinning stays lively even at 60s
        const midLen = Math.max(22, Math.round(dur * 4.5) + r * 4);
        const finalDisplay = targetChar === ' ' ? ' ' : targetChar;
        const startChar = idleChars[r] ?? '•';
        const mids = Array.from({ length: midLen }, () =>
          SPIN_CHARS[Math.floor(Math.random() * SPIN_CHARS.length)]
        );
        return [finalDisplay, ...mids, startChar];
      });

      setReelDurations(durations);
      setReelStrips(strips);
      setSpinSeq((s) => s + 1);

      // Sound ticks while reels are rolling (slowing down gradually)
      const totalMs = totalSec * 1000;
      const startTime = performance.now();
      let isDone = false;
      const runSoundTicks = () => {
        if (isDone) return;
        const elapsed = performance.now() - startTime;
        const progress = Math.min(1, elapsed / totalMs);
        audioEngine.playShuffleTick(progress);
        const delay = Math.round(75 + Math.pow(progress, 2.2) * 280);
        const tTick = window.setTimeout(runSoundTicks, delay);
        timersRef.current.push(tTick);
      };
      runSoundTicks();

      // Lock sound & state synced to each reel's exact stop duration
      durations.forEach((durSec, r) => {
        const tId = window.setTimeout(() => {
          setLockedCount((prev) => Math.max(prev, r + 1));
          audioEngine.playSlotStop(r);

          if (r === reelCount - 1) {
            isDone = true;
            setIdleChars(targetArr.map((c) => (c === ' ' ? ' ' : c)));
            const winDelay = window.setTimeout(
              () => fireJackpotCelebration(picked, chosenParticipant),
              650
            );
            timersRef.current.push(winDelay);
          }
        }, Math.round(durSec * 1000));
        timersRef.current.push(tId);
      });
    } else {
      // Wide casino drum mode for longer names
      const totalMs = totalSec * 1000;
      const startTime = performance.now();
      let idxCursor = 0;

      const step = () => {
        const elapsed = performance.now() - startTime;
        const progress = Math.min(1, elapsed / totalMs);

        if (progress >= 1) {
          const prevLabel =
            availableItems[(availableItems.indexOf(picked) - 1 + availableItems.length) % availableItems.length]
              ?.label || '★';
          const nextLabel =
            availableItems[(availableItems.indexOf(picked) + 1) % availableItems.length]?.label ||
            '★';
          setDrumTriple([prevLabel, picked.label, nextLabel]);
          audioEngine.playSlotStop(2);
          const winDelay = window.setTimeout(
            () => fireJackpotCelebration(picked, chosenParticipant),
            420
          );
          timersRef.current.push(winDelay);
          return;
        }

        idxCursor = (idxCursor + 1) % availableItems.length;
        const prev =
          availableItems[(idxCursor - 1 + availableItems.length) % availableItems.length].label;
        const curr = availableItems[idxCursor].label;
        const next = availableItems[(idxCursor + 1) % availableItems.length].label;
        setDrumTriple([prev, curr, next]);
        audioEngine.playShuffleTick(progress);

        const intensity = progress < 0.6 ? 1 : Math.max(0.12, 1 - (progress - 0.6) / 0.4);
        const delay = Math.round(320 - intensity * 260);
        const tId = window.setTimeout(step, delay);
        timersRef.current.push(tId);
      };

      step();
    }
  };

  const marqueeBulbs = useMemo(() => Array.from({ length: 18 }, (_, i) => i), []);

  return (
    <div className="relative flex-1 w-full flex flex-col items-center justify-center px-4 sm:px-8 py-3">
      {/* Classic Black & Gold Casino Machine + Lever */}
      <div className="relative flex items-center justify-center w-full max-w-4xl">
        {/* Main Jackpot Cabinet */}
        <div className="relative w-full rounded-3xl border-4 border-[#D4AF37] bg-gradient-to-b from-[#1C1810] via-[#0E1017] to-[#08080A] p-4 sm:p-7 shadow-[0_0_80px_rgba(212,175,55,0.35),inset_0_0_40px_rgba(0,0,0,0.85)]">
          {/* Top Marquee Arch */}
          <div className="relative mb-5 py-2.5 px-6 rounded-2xl border-2 border-[#F5D76E]/70 bg-gradient-to-r from-[#0B0B0D] via-[#261E0C] to-[#0B0B0D] text-center shadow-[0_0_30px_rgba(212,175,55,0.25)]">
            <div className="flex items-center justify-center gap-3">
              <Crown className="w-5 h-5 text-[#F5D76E]" />
              <span className="font-cinzel font-extrabold text-base sm:text-xl tracking-[0.35em] animate-shimmer-gold uppercase">
                GRANDPRIZE DRAW
              </span>
              <Crown className="w-5 h-5 text-[#F5D76E]" />
              {isSpinning && remainingSec !== null && (
                <span className="ml-2 px-2.5 py-0.5 rounded-full border border-[#F5D76E]/70 bg-[#D4AF37]/20 font-montserrat font-bold text-xs text-[#F5D76E] tabular-nums">
                  {remainingSec}s
                </span>
              )}
            </div>

            {/* Chasing Golden Bulbs */}
            <div className="mt-2 flex items-center justify-between px-2">
              {marqueeBulbs.map((b) => {
                const lit = b % 2 === bulbPhase;
                return (
                  <span
                    key={b}
                    className={`w-2 h-2 rounded-full transition-all duration-150 ${
                      lit
                        ? 'bg-[#FFF3B0] shadow-[0_0_10px_#F5D76E]'
                        : 'bg-[#D4AF37]/25'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Recessed Reels Display Window */}
          <div className="relative rounded-2xl border-2 border-[#D4AF37]/80 bg-gradient-to-b from-black via-[#12151F] to-black p-4 sm:p-7 shadow-[inset_0_12px_35px_rgba(0,0,0,0.95),inset_0_-12px_35px_rgba(0,0,0,0.95)] overflow-hidden">
            {/* Horizontal Center Golden Payline */}
            <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px] bg-gradient-to-r from-[#D4AF37]/20 via-[#F5D76E]/80 to-[#D4AF37]/20 pointer-events-none z-20" />

            {useCharReels ? (
              <div className="relative z-10 flex items-center justify-center gap-1.5 sm:gap-3 flex-wrap sm:flex-nowrap">
                {idleChars.map((idleCh, idx) => {
                  const strip = reelStrips?.[idx];
                  const isLocked = idx < lockedCount;
                  const cellCount = strip ? strip.length : 1;
                  const startPercent =
                    cellCount > 1 ? `-${((cellCount - 1) / cellCount) * 100}%` : '0%';

                  return (
                    <div
                      key={idx}
                      className={`relative w-11 h-20 sm:w-16 sm:h-28 md:w-20 md:h-32 rounded-xl border-2 shadow-inner overflow-hidden ${
                        isLocked && !isSpinning
                          ? 'border-[#F5D76E] bg-gradient-to-b from-[#1E1A10] via-[#0E1118] to-[#1E1A10] shadow-[0_0_20px_rgba(212,175,55,0.28)]'
                          : isLocked
                          ? 'border-[#F5D76E] bg-gradient-to-b from-[#2A220F] via-[#10131B] to-[#2A220F] shadow-[0_0_25px_rgba(245,215,110,0.55)]'
                          : 'border-[#D4AF37]/40 bg-gradient-to-b from-[#090A0E] via-[#151A26] to-[#090A0E]'
                      }`}
                    >
                      {/* Top & Bottom cylindrical drum shading */}
                      <div className="absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-black/85 to-transparent pointer-events-none z-20" />
                      <div className="absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-black/85 to-transparent pointer-events-none z-20" />

                      {strip ? (
                        <motion.div
                          key={`strip-${spinSeq}-${idx}`}
                          initial={{ y: startPercent }}
                          animate={{ y: '0%' }}
                          transition={{
                            duration: reelDurations[idx] || 4,
                            ease: [0.08, 0.9, 0.14, 1],
                          }}
                          style={{ height: `${cellCount * 100}%` }}
                          className="w-full flex flex-col"
                        >
                          {strip.map((ch, cIdx) => (
                            <div
                              key={cIdx}
                              style={{ height: `${100 / cellCount}%` }}
                              className="w-full flex items-center justify-center shrink-0"
                            >
                              <span
                                className={`font-cinzel font-extrabold text-2xl sm:text-4xl md:text-5xl select-none ${
                                  cIdx === 0 && isLocked ? 'text-[#F5D76E]' : 'text-white/90'
                                }`}
                              >
                                {ch}
                              </span>
                            </div>
                          ))}
                        </motion.div>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <span className="font-cinzel font-extrabold text-2xl sm:text-4xl md:text-5xl text-[#F5D76E] select-none">
                            {idleCh}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              /* 3-Row Classic Casino Drum for Long Names */
              <div className="relative z-10 flex flex-col items-center justify-center space-y-2 py-2">
                <div className="text-sm sm:text-lg font-montserrat text-white/30 tracking-wider truncate max-w-full">
                  {drumTriple[0]}
                </div>
                <div className="w-full py-4 px-4 rounded-xl border-2 border-[#F5D76E] bg-gradient-to-r from-[#1A150A] via-[#261E0D] to-[#1A150A] text-center shadow-[0_0_30px_rgba(212,175,55,0.35)]">
                  <span className="font-cinzel font-extrabold text-2xl sm:text-4xl text-[#F5D76E] tracking-wide">
                    {drumTriple[1]}
                  </span>
                </div>
                <div className="text-sm sm:text-lg font-montserrat text-white/30 tracking-wider truncate max-w-full">
                  {drumTriple[2]}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Cabinet Controls */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <button
              onClick={handleSpin}
              disabled={isSpinning || availableItems.length === 0}
              className="flex items-center gap-3 px-9 py-3.5 rounded-full bg-gradient-to-r from-[#BF953F] via-[#F5D76E] to-[#AA771C] text-[#0B0B0D] font-cinzel font-extrabold text-base sm:text-lg tracking-[0.22em] uppercase shadow-[0_0_30px_rgba(212,175,55,0.6)] hover:shadow-[0_0_45px_rgba(245,215,110,0.9)] hover:scale-[1.03] active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none transition-all cursor-pointer"
            >
              <Sparkles className="w-5 h-5" />
              <span>{isSpinning ? 'SPINNING...' : 'SPIN GRANDPRIZE'}</span>
            </button>

            <button
              onClick={onRequestReset}
              disabled={isSpinning}
              className="flex items-center gap-2 px-5 py-3.5 rounded-full border border-[#D4AF37]/45 bg-[#0B0B0D]/75 text-[#F5D76E] hover:bg-[#D4AF37]/15 hover:border-[#F5D76E] font-montserrat font-semibold text-xs sm:text-sm tracking-[0.18em] uppercase disabled:opacity-40 transition-all cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>RESET</span>
            </button>

            <button
              onClick={() => setIsEditorOpen(true)}
              disabled={isSpinning}
              className="flex items-center gap-2 px-5 py-3.5 rounded-full border border-[#D4AF37]/45 bg-[#0B0B0D]/75 text-[#F5D76E] hover:bg-[#D4AF37]/15 hover:border-[#F5D76E] font-montserrat font-semibold text-xs sm:text-sm tracking-[0.15em] uppercase disabled:opacity-40 transition-all cursor-pointer"
            >
              <ListChecks className="w-4 h-4" />
              <span>Entri ({availableItems.length})</span>
            </button>
          </div>
        </div>

        {/* Classic Casino Lever on Right Side (Desktop/Tablet) */}
        <div className="hidden md:flex flex-col items-center ml-3">
          <div className="w-5 h-24 rounded-r-xl border-y-2 border-r-2 border-[#D4AF37] bg-gradient-to-b from-[#2A220F] to-[#0B0B0D] flex items-center justify-center">
            <motion.button
              onClick={handleSpin}
              disabled={isSpinning || availableItems.length === 0}
              animate={leverPulled ? { y: 46, scaleY: 0.7 } : { y: -38, scaleY: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              title="Tarik Tuas Jackpot!"
              className="relative flex flex-col items-center cursor-pointer disabled:opacity-45"
            >
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#FFF3B0] via-[#D4AF37] to-[#8A6D1C] border-2 border-white/60 shadow-[0_0_20px_rgba(245,215,110,0.85)]" />
              <div className="w-2.5 h-16 bg-gradient-to-r from-[#8A6D1C] via-[#F5D76E] to-[#8A6D1C] rounded-b" />
            </motion.button>
          </div>
        </div>
      </div>

      {/* Slide-Over Entri & Hasil Drawer for Slot Machine */}
      <AnimatePresence>
        {isEditorOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end"
            onClick={() => setIsEditorOpen(false)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 260, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md h-full bg-[#0E1118] border-l border-[#D4AF37]/45 p-5 flex flex-col shadow-[0_0_60px_rgba(0,0,0,0.8)]"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setEditorTab('entri')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold tracking-wider uppercase transition-all cursor-pointer ${
                      editorTab === 'entri'
                        ? 'bg-[#D4AF37] text-[#0B0B0D]'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    Entri ({allItems.length})
                  </button>
                  <button
                    onClick={() => setEditorTab('hasil')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold tracking-wider uppercase transition-all cursor-pointer ${
                      editorTab === 'hasil'
                        ? 'bg-[#D4AF37] text-[#0B0B0D]'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    Hasil ({wonItems.length})
                  </button>
                </div>
                <button
                  onClick={() => setIsEditorOpen(false)}
                  className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {editorTab === 'entri' ? (
                <div className="flex-1 flex flex-col min-h-0">
                  <div className="flex items-center gap-2 mb-3">
                    <button
                      onClick={handleShuffleEntries}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#F5D76E] text-xs font-semibold hover:bg-[#D4AF37]/20 cursor-pointer"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      <span>Acak</span>
                    </button>
                    <button
                      onClick={handleSortEntries}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#F5D76E] text-xs font-semibold hover:bg-[#D4AF37]/20 cursor-pointer"
                    >
                      <ArrowDownAZ className="w-3.5 h-3.5" />
                      <span>Urutkan</span>
                    </button>
                  </div>

                  <textarea
                    value={settings.slotItemsText}
                    onChange={(e) => onUpdateSlotText(e.target.value)}
                    placeholder="Masukkan nomor undian, kode kupon, atau nomor meja (1 per baris atau pisah koma)..."
                    className="flex-1 w-full p-3.5 rounded-xl bg-black/60 border border-[#D4AF37]/35 text-sm text-white leading-relaxed focus:outline-none focus:border-[#F5D76E] resize-none"
                  />

                  <div className="mt-3 pt-3 border-t border-white/10">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-white/70">Durasi Putaran Grand Prize</span>
                      <span className="font-bold text-[#F5D76E]">
                        {settings.slotDuration || 20} Detik
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={60}
                      step={5}
                      value={settings.slotDuration || 20}
                      onChange={(e) => onUpdateSlotDuration(Number(e.target.value))}
                      className="w-full accent-[#D4AF37]"
                    />
                  </div>

                  <p className="mt-2 text-[11px] text-white/50">
                    Tips: Ketik atau paste daftar nomor undian / kode kupon / nomor meja (1 per baris atau pisah koma).
                  </p>
                </div>
              ) : (
                <div className="flex-1 flex flex-col min-h-0">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs text-white/60">
                      Nomor yang sudah keluar di Slot Machine:
                    </span>
                    {wonItems.length > 0 && (
                      <button
                        onClick={onResetSlotWon}
                        className="text-xs text-[#F5D76E] hover:underline cursor-pointer"
                      >
                        Reset Hasil
                      </button>
                    )}
                  </div>
                  <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                    {wonItems.length === 0 ? (
                      <p className="text-xs text-white/40 text-center py-8">
                        Belum ada nomor yang keluar.
                      </p>
                    ) : (
                      wonItems.map((item, idx) => (
                        <div
                          key={`${item.index}-${idx}`}
                          className="px-3.5 py-2.5 rounded-lg bg-[#D4AF37]/10 border border-[#D4AF37]/30 text-sm text-[#F5D76E] font-medium"
                        >
                          {idx + 1}. {item.label}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Jackpot Winner Modal */}
      <AnimatePresence>
        {winnerData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 backdrop-blur-lg p-4 overflow-hidden"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
              className="absolute w-[900px] h-[900px] rounded-full opacity-40 pointer-events-none"
              style={{
                background:
                  'conic-gradient(from 0deg, transparent 0deg, rgba(245,215,110,0.28) 15deg, transparent 30deg, rgba(212,175,55,0.22) 60deg, transparent 75deg, rgba(245,215,110,0.28) 120deg, transparent 135deg, rgba(212,175,55,0.22) 180deg, transparent 195deg)',
              }}
            />

            <motion.div
              initial={{ scale: 0.6, opacity: 0, y: 25 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 175, damping: 16 }}
              className="relative w-full max-w-2xl rounded-3xl border-2 border-[#F5D76E] bg-gradient-to-b from-[#211B10] via-[#10131B] to-[#0B0B0D] p-6 sm:p-11 text-center shadow-[0_0_110px_rgba(245,215,110,0.5)]"
            >
              <div className="flex items-center justify-center gap-3 mb-3">
                <span className="h-[1px] w-14 bg-gradient-to-r from-transparent to-[#F5D76E]" />
                <Trophy className="w-8 h-8 text-[#F5D76E]" />
                <span className="h-[1px] w-14 bg-gradient-to-l from-transparent to-[#F5D76E]" />
              </div>

              <h2 className="font-cinzel font-extrabold text-xl sm:text-3xl md:text-4xl animate-shimmer-gold tracking-[0.12em] sm:tracking-[0.16em] mb-5">
                CONGRATULATIONS
              </h2>

              <div className="mx-auto mb-6 py-5 px-6 rounded-2xl border border-[#F5D76E]/60 bg-gradient-to-r from-[#D4AF37]/10 via-[#F5D76E]/20 to-[#D4AF37]/10">
                <span className="text-[11px] uppercase tracking-[0.28em] text-[#F5D76E]/80 block mb-1">
                  YOU ARE WINNER
                </span>
                <h3 className="font-cinzel font-extrabold text-3xl sm:text-5xl text-white tracking-wider">
                  {winnerData.label}
                </h3>
              </div>

              {settings.drawMode === 'participant' && winnerData.participant && (
                <div className="mx-auto max-w-md mb-7 py-4 px-6 rounded-xl border border-[#F5D76E]/50 bg-black/50">
                  <div className="flex items-center justify-center gap-2 text-xs tracking-[0.25em] uppercase text-[#F5D76E] mb-1">
                    <UserCheck className="w-4 h-4" />
                    <span>PEMENANG BERUNTUNG</span>
                  </div>
                  <p className="font-cinzel font-bold text-2xl sm:text-3xl text-white">
                    {winnerData.participant.name}
                  </p>
                  {winnerData.participant.department && (
                    <p className="text-xs text-[#F5D76E]/80 mt-0.5">
                      {winnerData.participant.department}
                    </p>
                  )}
                </div>
              )}

              <button
                onClick={() => setWinnerData(null)}
                className="inline-flex items-center gap-3 px-9 py-3.5 rounded-full bg-gradient-to-r from-[#BF953F] via-[#FFF3B0] to-[#AA771C] text-[#0B0B0D] font-cinzel font-extrabold text-sm sm:text-base tracking-[0.22em] uppercase shadow-[0_0_35px_rgba(245,215,110,0.7)] hover:brightness-110 transition-all cursor-pointer"
              >
                <Sparkles className="w-5 h-5" />
                <span>NEXT DRAW</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
