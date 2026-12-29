import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  ArrowDownAZ,
  ArrowRight,
  Crown,
  ListChecks,
  Maximize2,
  Minimize2,
  Music,
  RotateCcw,
  Settings,
  Shuffle,
  Sparkles,
  Trophy,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { EventSettings, Participant, SoundConfig } from '../types';
import type { StageGameType } from './Header';
import { audioEngine } from '../utils/audioEngine';

interface WheelItem {
  index: number;
  label: string;
}

interface LuckyWheelStageProps {
  settings: EventSettings;
  sound: SoundConfig;
  isFullscreen: boolean;
  wheelWonIndices: number[];
  participants: Participant[];
  onChangeGame: (game: StageGameType) => void;
  onUpdateWheelText: (text: string) => void;
  onUpdateWheelDuration: (seconds: number) => void;
  onResetWheelWon: () => void;
  onToggleMute: () => void;
  onToggleBgm: () => void;
  onToggleFullscreen: () => void;
  onOpenAdmin: () => void;
  onWin: (itemIndex: number, itemLabel: string, winnerParticipant: Participant | null) => void;
  onRequestReset: () => void;
  onShowNotice: (msg: string) => void;
}

const SEGMENT_COLORS = [
  { bg: '#141824', text: '#F5D76E' },
  { bg: '#2A210D', text: '#FFFFFF' },
  { bg: '#0E1119', text: '#D4AF37' },
  { bg: '#3B2D10', text: '#FFF3B0' },
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArcSegment(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    'M',
    cx,
    cy,
    'L',
    start.x,
    start.y,
    'A',
    r,
    r,
    0,
    largeArcFlag,
    0,
    end.x,
    end.y,
    'Z',
  ].join(' ');
}

export const LuckyWheelStage: React.FC<LuckyWheelStageProps> = ({
  settings,
  sound,
  isFullscreen,
  wheelWonIndices,
  participants,
  onChangeGame,
  onUpdateWheelText,
  onUpdateWheelDuration,
  onResetWheelWon,
  onToggleMute,
  onToggleBgm,
  onToggleFullscreen,
  onOpenAdmin,
  onWin,
  onRequestReset,
  onShowNotice,
}) => {
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<'entri' | 'hasil'>('entri');
  const [winnerData, setWinnerData] = useState<{
    label: string;
    participant: Participant | null;
  } | null>(null);

  const animFrameRef = useRef<number | null>(null);
  const currentRotRef = useRef(0);

  const allItems = useMemo<WheelItem[]>(() => {
    return settings.wheelItemsText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((label, index) => ({ index, label }));
  }, [settings.wheelItemsText]);

  const wonItems = useMemo(
    () => allItems.filter((item) => wheelWonIndices.includes(item.index)),
    [allItems, wheelWonIndices]
  );

  const handleShuffleEntries = () => {
    const arr = allItems.map((i) => i.label);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    onUpdateWheelText(arr.join('\n'));
  };

  const handleSortEntries = () => {
    const arr = [...allItems.map((i) => i.label)].sort((a, b) => a.localeCompare(b));
    onUpdateWheelText(arr.join('\n'));
  };

  const availableItems = useMemo(
    () => allItems.filter((item) => !wheelWonIndices.includes(item.index)),
    [allItems, wheelWonIndices]
  );

  const count = availableItems.length;
  const sliceAngle = count > 0 ? 360 / count : 360;

  // Gentle slow idle rotation until SPIN is pressed
  useEffect(() => {
    if (isSpinning || winnerData || count === 0) return;

    let idleFrameId: number;
    let lastTime = performance.now();
    const degPerSecond = 12; // slow, elegant stage rotation

    const tickIdle = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      const next = currentRotRef.current + degPerSecond * dt;
      currentRotRef.current = next;
      setRotation(next);
      idleFrameId = requestAnimationFrame(tickIdle);
    };

    idleFrameId = requestAnimationFrame(tickIdle);
    return () => cancelAnimationFrame(idleFrameId);
  }, [isSpinning, winnerData, count]);

  const handleSpin = () => {
    if (isSpinning || winnerData) return;

    if (availableItems.length === 0) {
      onShowNotice('Semua item Lucky Wheel telah terundi! Tekan RESET untuk memulai ulang.');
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

    const pickedIdx = Math.floor(Math.random() * availableItems.length);
    const pickedItem = availableItems[pickedIdx];

    const targetCenter = pickedIdx * sliceAngle + sliceAngle / 2;
    const desiredMod = (360 - targetCenter + 360) % 360;
    const currentMod = ((currentRotRef.current % 360) + 360) % 360;
    const deltaMod = (desiredMod - currentMod + 360) % 360;

    const durationSec = Math.max(5, Math.min(60, settings.wheelDuration || 15));
    const extraSpins = (Math.max(6, Math.round(durationSec * 1.1)) + Math.floor(Math.random() * 4)) * 360;
    const jitter = (Math.random() - 0.5) * Math.min(sliceAngle * 0.45, 10);
    const startRot = currentRotRef.current;
    const targetRot = startRot + extraSpins + deltaMod + jitter;

    setIsSpinning(true);
    const durationMs = durationSec * 1000;
    const startTime = performance.now();
    let lastSegmentBoundary = Math.floor(startRot / sliceAngle);

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 4.2);
      const nextRot = startRot + (targetRot - startRot) * eased;

      currentRotRef.current = nextRot;
      setRotation(nextRot);

      const currentBoundary = Math.floor(nextRot / sliceAngle);
      if (currentBoundary !== lastSegmentBoundary) {
        lastSegmentBoundary = currentBoundary;
        audioEngine.playShuffleTick(t);
      }

      if (t < 1) {
        animFrameRef.current = requestAnimationFrame(animate);
      } else {
        setIsSpinning(false);
        audioEngine.playWinner();
        audioEngine.playConfetti();
        const colors = ['#D4AF37', '#F5D76E', '#FFF3B0', '#FFFFFF', '#AA771C'];
        confetti({
          particleCount: 140,
          spread: 95,
          origin: { y: 0.52 },
          colors,
          zIndex: 100,
        });
        window.setTimeout(() => {
          confetti({
            particleCount: 85,
            angle: 60,
            spread: 70,
            origin: { x: 0.1, y: 0.65 },
            colors,
            zIndex: 100,
          });
          confetti({
            particleCount: 85,
            angle: 120,
            spread: 70,
            origin: { x: 0.9, y: 0.65 },
            colors,
            zIndex: 100,
          });
        }, 300);
        window.setTimeout(() => {
          audioEngine.playConfetti();
          confetti({
            particleCount: 100,
            spread: 120,
            startVelocity: 45,
            origin: { y: 0.35 },
            colors,
            zIndex: 100,
          });
        }, 700);
        setWinnerData({ label: pickedItem.label, participant: chosenParticipant });
        onWin(pickedItem.index, pickedItem.label, chosenParticipant);
      }
    };

    animFrameRef.current = requestAnimationFrame(animate);
  };

  const handleNextSpin = () => {
    setWinnerData(null);
  };

  const rimDots = useMemo(() => Array.from({ length: 24 }, (_, i) => i * 15), []);

  return (
    <div className="relative z-10 flex-1 w-full flex flex-col justify-between px-8 md:px-16 py-7">
      {/* Top-right discrete Operator Controls */}
      <div className="fixed top-7 right-8 md:right-12 z-30 flex items-center gap-2 opacity-55 hover:opacity-100 transition-opacity duration-300">
        <button
          onClick={onToggleBgm}
          title={sound.bgmEnabled ? 'Matikan Musik Latar' : 'Nyalakan Musik Latar'}
          className={`p-2 rounded-full border transition-all cursor-pointer ${
            sound.bgmEnabled && !sound.muted
              ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#F5D76E]'
              : 'border-white/15 bg-black/40 text-white/60 hover:text-white hover:border-[#D4AF37]/50'
          }`}
        >
          <Music className="w-4 h-4" />
        </button>

        <button
          onClick={onToggleMute}
          title={sound.muted ? 'Unmute Audio' : 'Mute Audio'}
          className="p-2 rounded-full border border-white/15 bg-black/40 text-white/75 hover:text-[#F5D76E] hover:border-[#D4AF37]/50 transition-all cursor-pointer"
        >
          {sound.muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          onClick={onToggleFullscreen}
          title="Fullscreen (F)"
          className="p-2 rounded-full border border-white/15 bg-black/40 text-white/75 hover:text-[#F5D76E] hover:border-[#D4AF37]/50 transition-all cursor-pointer"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        <button
          onClick={onOpenAdmin}
          title="Admin Panel (Ctrl+Shift+A)"
          className="p-2 rounded-full border border-white/15 bg-black/40 text-white/75 hover:text-[#F5D76E] hover:border-[#D4AF37]/50 transition-all cursor-pointer"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      {/* Main 2-Column Split Stage */}
      <div className="flex-1 w-full max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-6">
        {/* LEFT COLUMN: Title, Subtitle, Logo, Menu Switcher & Controls */}
        <div className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left pt-4 pl-2 space-y-5">
          {/* Hotel Logo */}
          <img
            src={settings.logoUrl || '/aston-logo.png'}
            alt={settings.eventName}
            className="h-12 md:h-16 w-auto object-contain drop-shadow-[0_0_14px_rgba(212,175,55,0.4)]"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/aston-logo.png';
            }}
          />

          <div className="space-y-2">
            <div className="flex items-center justify-center lg:justify-start gap-3">
              <span className="h-[1px] w-8 bg-gradient-to-r from-transparent to-[#F5D76E] lg:hidden" />
              <span className="font-playfair italic text-xs md:text-base tracking-[0.28em] text-[#F5D76E] uppercase">
                {settings.eventSubtitle} • {settings.eventYear}
              </span>
              <span className="h-[1px] w-12 bg-gradient-to-r from-[#F5D76E] to-transparent" />
            </div>

            <h1 className="font-cinzel font-extrabold text-4xl sm:text-5xl xl:text-6xl leading-tight tracking-[0.14em] animate-shimmer-gold drop-shadow-[0_4px_24px_rgba(212,175,55,0.35)]">
              {settings.eventTitle}
            </h1>

            <p className="text-xs md:text-sm tracking-[0.25em] uppercase text-white/55 font-montserrat">
              {settings.eventName}
            </p>
          </div>

          {/* Menu Switcher */}
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3">
            <div className="inline-flex items-center p-1 rounded-sm border border-[#D4AF37]/50 bg-[#0B0B0D]/85 shadow-[0_0_20px_rgba(212,175,55,0.18)]">
              <button
                onClick={() => !isSpinning && onChangeGame('box')}
                className="px-3.5 py-1.5 font-cinzel font-bold text-xs md:text-sm tracking-[0.2em] uppercase text-[#F5D76E]/70 hover:text-[#F5D76E] transition-all cursor-pointer"
              >
                LUCKY BOX
              </button>
              <button
                onClick={() => onChangeGame('wheel')}
                className="px-3.5 py-1.5 font-cinzel font-bold text-xs md:text-sm tracking-[0.2em] uppercase bg-gradient-to-r from-[#BF953F] via-[#F5D76E] to-[#AA771C] text-[#0B0B0D] shadow-[0_0_15px_rgba(245,215,110,0.5)] cursor-pointer"
              >
                LUCKY WHEEL
              </button>
              <button
                onClick={() => !isSpinning && onChangeGame('slot')}
                className="px-3.5 py-1.5 font-cinzel font-bold text-xs md:text-sm tracking-[0.2em] uppercase text-[#F5D76E]/70 hover:text-[#F5D76E] transition-all cursor-pointer"
              >
                SLOT MACHINE
              </button>
            </div>
          </div>

          {/* Spin & Reset Action Buttons */}
          <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-4">
            <button
              onClick={handleSpin}
              disabled={isSpinning || count === 0}
              className="flex items-center gap-3 px-9 py-4 rounded-full bg-gradient-to-r from-[#BF953F] via-[#F5D76E] to-[#AA771C] text-[#0B0B0D] font-cinzel font-extrabold text-base sm:text-lg tracking-[0.24em] uppercase shadow-[0_0_35px_rgba(212,175,55,0.6)] hover:shadow-[0_0_50px_rgba(245,215,110,0.9)] hover:scale-[1.03] active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none transition-all cursor-pointer"
            >
              <Sparkles className="w-5 h-5" />
              <span>{isSpinning ? 'SPINNING...' : 'SPIN WHEEL'}</span>
            </button>

            <button
              onClick={onRequestReset}
              disabled={isSpinning}
              className="flex items-center gap-2 px-6 py-4 rounded-full border border-[#D4AF37]/45 bg-[#0B0B0D]/75 text-[#F5D76E] hover:bg-[#D4AF37]/15 hover:border-[#F5D76E] font-montserrat font-semibold text-xs sm:text-sm tracking-[0.18em] uppercase disabled:opacity-40 transition-all cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>RESET</span>
            </button>

            <button
              onClick={() => setIsEditorOpen(true)}
              disabled={isSpinning}
              className="flex items-center gap-2 px-5 py-4 rounded-full border border-[#D4AF37]/45 bg-[#0B0B0D]/75 text-[#F5D76E] hover:bg-[#D4AF37]/15 hover:border-[#F5D76E] font-montserrat font-semibold text-xs sm:text-sm tracking-[0.15em] uppercase disabled:opacity-40 transition-all cursor-pointer"
            >
              <ListChecks className="w-4 h-4" />
              <span>Entri ({count})</span>
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: Enlarged Centerpiece Lucky Wheel */}
        <div className="lg:col-span-7 flex items-center justify-center">
          <div className="relative flex items-center justify-center">
            {/* Golden Ambient Halo */}
            <div
              className={`absolute -inset-10 rounded-full pointer-events-none transition-opacity duration-500 ${
                isSpinning ? 'opacity-95' : 'opacity-55'
              }`}
              style={{
                background:
                  'radial-gradient(circle, rgba(245,215,110,0.32) 0%, rgba(212,175,55,0.12) 50%, transparent 72%)',
              }}
            />

            {/* Top Art Deco Pointer */}
            <div className="absolute -top-6 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center">
              <div className="w-0 h-0 border-l-[18px] border-r-[18px] border-t-[34px] border-l-transparent border-r-transparent border-t-[#F5D76E] drop-shadow-[0_4px_16px_rgba(245,215,110,0.95)]" />
            </div>

            {/* Enlarged Rotating Wheel SVG */}
            <div className="relative w-[330px] h-[330px] sm:w-[460px] sm:h-[460px] lg:w-[560px] lg:h-[560px] xl:w-[630px] xl:h-[630px] rounded-full p-3 bg-gradient-to-br from-[#BF953F] via-[#F5D76E] to-[#8A6D1C] shadow-[0_0_75px_rgba(212,175,55,0.48)]">
              <svg
                viewBox="0 0 400 400"
                className="w-full h-full rounded-full bg-[#0B0B0D]"
                style={{ transform: `rotate(${rotation}deg)` }}
              >
                {count === 0 ? (
                  <g>
                    <circle cx="200" cy="200" r="192" fill="#10131B" stroke="#D4AF37" strokeWidth="2" />
                    <text
                      x="200"
                      y="200"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#F5D76E"
                      fontSize="15"
                      fontFamily="Cinzel, serif"
                    >
                      SEMUA ITEM TERUNDI
                    </text>
                  </g>
                ) : count === 1 ? (
                  <g>
                    <circle cx="200" cy="200" r="190" fill="#181D2B" stroke="#D4AF37" strokeWidth="2" />
                    <text
                      x="200"
                      y="110"
                      textAnchor="middle"
                      fill="#F5D76E"
                      fontSize="16"
                      fontWeight="700"
                      fontFamily="Montserrat, sans-serif"
                    >
                      {availableItems[0].label}
                    </text>
                  </g>
                ) : (
                  availableItems.map((item, idx) => {
                    const startAngle = idx * sliceAngle;
                    const endAngle = startAngle + sliceAngle;
                    const midAngle = startAngle + sliceAngle / 2;
                    const palette = SEGMENT_COLORS[idx % SEGMENT_COLORS.length];
                    const maxChars = count > 80 ? 22 : count > 30 ? 20 : 18;
                    const label =
                      item.label.length > maxChars
                        ? item.label.slice(0, maxChars - 1) + '…'
                        : item.label;
                    const dynamicFontSize = Math.min(
                      13,
                      Math.max(3.4, (780 / count) * 0.62)
                    );
                    const strokeW = count > 80 ? 0.35 : count > 30 ? 0.75 : 1.5;

                    return (
                      <g key={`${item.index}-${item.label}`}>
                        <path
                          d={describeArcSegment(200, 200, 190, startAngle, endAngle)}
                          fill={palette.bg}
                          stroke="#D4AF37"
                          strokeWidth={strokeW}
                        />
                        <g transform={`rotate(${midAngle} 200 200)`}>
                          <text
                            x="200"
                            y="22"
                            textAnchor="start"
                            dominantBaseline="central"
                            fill={palette.text}
                            fontSize={dynamicFontSize}
                            fontWeight="600"
                            fontFamily="Montserrat, sans-serif"
                            transform="rotate(90 200 22)"
                            style={{ letterSpacing: count > 60 ? '0.01em' : '0.04em' }}
                          >
                            {label}
                          </text>
                        </g>
                      </g>
                    );
                  })
                )}

                {rimDots.map((deg, i) => {
                  const pt = polarToCartesian(200, 200, 194, deg);
                  return (
                    <circle
                      key={i}
                      cx={pt.x}
                      cy={pt.y}
                      r="3"
                      fill={i % 2 === 0 ? '#FFF3B0' : '#D4AF37'}
                    />
                  );
                })}
              </svg>

              {/* Center Gatsby Hub */}
              <button
                onClick={handleSpin}
                disabled={isSpinning || count === 0}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-[#F5D76E] bg-gradient-to-br from-[#231D10] via-[#10131B] to-[#0B0B0D] flex flex-col items-center justify-center shadow-[0_0_35px_rgba(245,215,110,0.85)] hover:scale-105 active:scale-95 transition-transform cursor-pointer disabled:opacity-50"
              >
                <Crown className="w-7 h-7 text-[#F5D76E] mb-0.5" />
                <span className="font-cinzel font-extrabold text-xs tracking-[0.22em] text-[#F5D76E]">
                  {isSpinning ? '...' : 'SPIN'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Slide-Over Entri & Hasil Drawer (Wheel-of-Names style) */}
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
              {/* Drawer Header + Entri / Hasil Tabs */}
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
                    value={settings.wheelItemsText}
                    onChange={(e) => onUpdateWheelText(e.target.value)}
                    placeholder="Masukkan 1 nama/hadiah per baris (atau pisahkan dengan koma)..."
                    className="flex-1 w-full p-3.5 rounded-xl bg-black/60 border border-[#D4AF37]/35 text-sm text-white leading-relaxed focus:outline-none focus:border-[#F5D76E] resize-none"
                  />

                  <div className="mt-3 pt-3 border-t border-white/10">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-white/70">Durasi Putaran Roda</span>
                      <span className="font-bold text-[#F5D76E]">
                        {settings.wheelDuration || 15} Detik
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={60}
                      step={5}
                      value={settings.wheelDuration || 15}
                      onChange={(e) => onUpdateWheelDuration(Number(e.target.value))}
                      className="w-full accent-[#D4AF37]"
                    />
                  </div>

                  <p className="mt-2 text-[11px] text-white/50">
                    Tips: Ketik atau paste daftar (1 per baris atau pisah koma). Perubahan langsung tampil di roda.
                  </p>
                </div>
              ) : (
                <div className="flex-1 flex flex-col min-h-0">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs text-white/60">
                      Item yang sudah terpilih di Lucky Wheel:
                    </span>
                    {wonItems.length > 0 && (
                      <button
                        onClick={onResetWheelWon}
                        className="text-xs text-[#F5D76E] hover:underline cursor-pointer"
                      >
                        Reset Hasil
                      </button>
                    )}
                  </div>
                  <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                    {wonItems.length === 0 ? (
                      <p className="text-xs text-white/40 text-center py-8">
                        Belum ada hasil putaran.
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

      {/* Grand Prize Winner Modal for Lucky Wheel */}
      <AnimatePresence>
        {winnerData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 backdrop-blur-lg p-4 overflow-hidden"
          >
            {/* Rotating Golden Spotlight Rays */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
              className="absolute w-[950px] h-[950px] rounded-full opacity-45 pointer-events-none"
              style={{
                background:
                  'conic-gradient(from 0deg, transparent 0deg, rgba(245,215,110,0.28) 15deg, transparent 30deg, rgba(212,175,55,0.22) 60deg, transparent 75deg, rgba(245,215,110,0.28) 120deg, transparent 135deg, rgba(212,175,55,0.22) 180deg, transparent 195deg, rgba(245,215,110,0.28) 240deg, transparent 255deg, rgba(212,175,55,0.22) 300deg, transparent 315deg)',
              }}
            />

            <motion.div
              initial={{ scale: 0.55, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 170, damping: 16 }}
              className="relative w-full max-w-2xl rounded-3xl border-2 border-[#F5D76E] bg-gradient-to-b from-[#211B10] via-[#10131B] to-[#0B0B0D] p-8 sm:p-12 text-center shadow-[0_0_120px_rgba(245,215,110,0.55)]"
            >
              {/* Inner Art Deco Border */}
              <div className="absolute inset-3 rounded-2xl border border-[#D4AF37]/35 pointer-events-none" />

              {/* Grand Prize Crown + Trophy */}
              <motion.div
                initial={{ y: -12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.15 }}
                className="flex items-center justify-center gap-3 mb-3"
              >
                <span className="h-[1px] w-16 sm:w-24 bg-gradient-to-r from-transparent to-[#F5D76E]" />
                <div className="p-3 rounded-full border border-[#F5D76E]/70 bg-gradient-to-br from-[#F5D76E]/25 to-black shadow-[0_0_30px_rgba(245,215,110,0.65)]">
                  <Crown className="w-9 h-9 text-[#F5D76E]" />
                </div>
                <span className="h-[1px] w-16 sm:w-24 bg-gradient-to-l from-transparent to-[#F5D76E]" />
              </motion.div>

              <p className="font-playfair italic text-xs sm:text-sm tracking-[0.38em] uppercase text-[#F5D76E] mb-1">
                CONGRATULATIONS • GRAND PRIZE
              </p>

              <motion.h2
                initial={{ letterSpacing: '0.12em' }}
                animate={{ letterSpacing: '0.28em' }}
                transition={{ duration: 0.8 }}
                className="font-cinzel font-extrabold text-4xl sm:text-6xl animate-shimmer-gold mb-6 drop-shadow-[0_4px_24px_rgba(245,215,110,0.6)]"
              >
                WINNER!
              </motion.h2>

              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.25 }}
                className="mx-auto mb-6 py-6 px-6 rounded-2xl border border-[#F5D76E]/60 bg-gradient-to-r from-[#D4AF37]/10 via-[#F5D76E]/20 to-[#D4AF37]/10 shadow-[0_0_45px_rgba(212,175,55,0.28)]"
              >
                <div className="flex items-center justify-center gap-2 text-xs tracking-[0.3em] uppercase text-[#F5D76E]/80 mb-2">
                  <Trophy className="w-4 h-4" />
                  <span>HADIAH / PEMENANG GRAND PRIZE</span>
                </div>
                <h3 className="font-cinzel font-extrabold text-3xl sm:text-5xl text-white tracking-wide drop-shadow-[0_2px_18px_rgba(245,215,110,0.55)]">
                  {winnerData.label}
                </h3>
              </motion.div>

              {settings.drawMode === 'participant' && winnerData.participant && (
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="mx-auto max-w-md mb-7 py-4 px-6 rounded-xl border border-[#F5D76E]/50 bg-black/50"
                >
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
                </motion.div>
              )}

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleNextSpin}
                className="relative z-10 inline-flex items-center gap-3 px-10 py-4 rounded-full bg-gradient-to-r from-[#BF953F] via-[#FFF3B0] to-[#AA771C] text-[#0B0B0D] font-cinzel font-extrabold text-sm sm:text-base tracking-[0.25em] uppercase shadow-[0_0_40px_rgba(245,215,110,0.75)] hover:brightness-110 transition-all cursor-pointer"
              >
                <Sparkles className="w-5 h-5" />
                <span>NEXT DRAW</span>
                <ArrowRight className="w-5 h-5" />
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
