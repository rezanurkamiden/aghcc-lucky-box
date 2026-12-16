import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { ArrowRight, Crown, Gift, RotateCcw, Sparkles, Trophy, UserCheck } from 'lucide-react';
import type { DrawMode, LuckyBox, Participant } from '../types';
import { audioEngine } from '../utils/audioEngine';

interface OpenBoxModalProps {
  box: LuckyBox | null;
  winnerParticipant: Participant | null;
  drawMode: DrawMode;
  isTryAgain?: boolean;
  isOpen: boolean;
  onNextDraw: () => void;
}

type RevealPhase = 'zoom' | 'shake' | 'lid-open' | 'flash' | 'winner';

export const OpenBoxModal: React.FC<OpenBoxModalProps> = ({
  box,
  winnerParticipant,
  drawMode,
  isTryAgain = false,
  isOpen,
  onNextDraw,
}) => {
  const [phase, setPhase] = useState<RevealPhase>('zoom');

  useEffect(() => {
    if (!isOpen || !box) {
      setPhase('zoom');
      return;
    }

    setPhase('zoom');
    audioEngine.playOpening();

    const t1 = window.setTimeout(() => setPhase('shake'), 450);
    const t2 = window.setTimeout(() => setPhase('lid-open'), 1350);
    const t3 = window.setTimeout(() => {
      setPhase('flash');
      if (!isTryAgain) {
        audioEngine.playConfetti();
        // Gold & Champagne Confetti Burst!
        const colors = ['#D4AF37', '#F5D76E', '#FFF3B0', '#FFFFFF', '#AA771C'];
        confetti({
          particleCount: 110,
          spread: 85,
          origin: { y: 0.52 },
          colors,
          zIndex: 100,
        });
        window.setTimeout(() => {
          confetti({
            particleCount: 65,
            angle: 60,
            spread: 60,
            origin: { x: 0.15, y: 0.6 },
            colors,
            zIndex: 100,
          });
          confetti({
            particleCount: 65,
            angle: 120,
            spread: 60,
            origin: { x: 0.85, y: 0.6 },
            colors,
            zIndex: 100,
          });
        }, 240);
      }
    }, 2050);

    const t4 = window.setTimeout(() => {
      setPhase('winner');
      if (isTryAgain) {
        audioEngine.playTryAgain();
      } else {
        audioEngine.playWinner();
      }
    }, 2400);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [isOpen, box, isTryAgain]);

  if (!isOpen || !box) return null;

  const showWinner = phase === 'winner';

  return (
    <AnimatePresence>
      <motion.div
        key="open-box-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 overflow-hidden"
      >
        {/* Golden Radial Spotlight Behind Center */}
        <motion.div
          animate={{
            scale: phase === 'lid-open' || phase === 'flash' || showWinner ? [1, 1.35, 1.15] : 0.6,
            opacity: phase === 'zoom' ? 0.2 : phase === 'shake' ? 0.55 : 0.9,
          }}
          transition={{ duration: 0.8 }}
          className="absolute w-[680px] h-[680px] rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(245,215,110,0.45) 0%, rgba(212,175,55,0.18) 38%, transparent 72%)',
          }}
        />

        {/* Bright Light Flash on Reveal */}
        <AnimatePresence>
          {phase === 'flash' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.92, 0] }}
              transition={{ duration: 0.55 }}
              className="fixed inset-0 bg-gradient-to-b from-[#FFF9D6] via-[#F5D76E] to-[#D4AF37] pointer-events-none z-50"
            />
          )}
        </AnimatePresence>

        {/* Stage 1-3: 3D Box Zoom, Vibrate & Lid Open */}
        {!showWinner ? (
          <motion.div
            initial={{ scale: 0.45, opacity: 0, y: 40 }}
            animate={
              phase === 'zoom'
                ? { scale: 1.05, opacity: 1, y: 0 }
                : phase === 'shake'
                ? {
                    scale: [1.05, 1.12, 1.08],
                    x: [-8, 8, -10, 10, -6, 6, 0],
                    rotate: [-3, 3, -4, 4, -2, 2, 0],
                    transition: { duration: 0.75, repeat: Infinity },
                  }
                : {
                    scale: 1.15,
                    y: 12,
                    x: 0,
                    rotate: 0,
                  }
            }
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="relative flex flex-col items-center perspective-1200"
          >
            {/* Golden Light Emanating From Inside Box */}
            {(phase === 'shake' || phase === 'lid-open' || phase === 'flash') && (
              <motion.div
                initial={{ opacity: 0, scaleY: 0.2 }}
                animate={{ opacity: 1, scaleY: 1.5 }}
                transition={{ duration: 0.6 }}
                className="absolute -top-28 w-56 h-56 pointer-events-none"
                style={{
                  background:
                    'conic-gradient(from 160deg at 50% 100%, transparent 0deg, rgba(245,215,110,0.85) 20deg, rgba(255,255,255,0.95) 25deg, rgba(245,215,110,0.85) 30deg, transparent 50deg)',
                  filter: 'blur(6px)',
                }}
              />
            )}

            {/* 3D Box Lid */}
            <motion.div
              animate={
                phase === 'lid-open' || phase === 'flash'
                  ? {
                      rotateX: -120,
                      y: -48,
                      opacity: 0.25,
                    }
                  : { rotateX: 0, y: 0, opacity: 1 }
              }
              transition={{ duration: 0.65, ease: 'easeOut' }}
              style={{ transformOrigin: 'top center' }}
              className="relative z-20 w-64 sm:w-72 h-16 rounded-t-xl border-2 border-[#F5D76E] bg-gradient-to-r from-[#8A6D1C] via-[#D4AF37] to-[#8A6D1C] shadow-[0_0_35px_rgba(245,215,110,0.6)] flex items-center justify-center"
            >
              <Crown className="w-8 h-8 text-[#0B0B0D] drop-shadow-[0_1px_4px_rgba(255,255,255,0.6)]" />
            </motion.div>

            {/* 3D Box Base */}
            <div className="relative z-10 w-60 sm:w-68 h-48 sm:h-52 rounded-b-2xl border-2 border-[#D4AF37] bg-gradient-to-b from-[#1A2030] via-[#10131B] to-[#0B0B0D] shadow-[0_25px_70px_rgba(212,175,55,0.45)] flex flex-col items-center justify-center overflow-hidden">
              <div className="absolute inset-y-0 w-10 bg-gradient-to-r from-[#AA771C]/30 via-[#F5D76E]/45 to-[#AA771C]/30 border-x border-[#F5D76E]/40" />
              <div className="relative z-10 w-24 h-24 rounded-full border-2 border-[#F5D76E] bg-[#0B0B0D]/90 flex items-center justify-center shadow-[0_0_30px_rgba(245,215,110,0.7)]">
                <span className="font-cinzel font-extrabold text-4xl text-[#F5D76E]">
                  {box.boxNumber}
                </span>
              </div>
              <p className="relative z-10 mt-3 font-cinzel text-xs tracking-[0.35em] text-[#F5D76E] uppercase">
                OPENING BOX #{box.boxNumber}...
              </p>
            </div>
          </motion.div>
        ) : isTryAgain ? (
          /* Stage 4B: TRY AGAIN DISPLAY */
          <motion.div
            initial={{ scale: 0.7, opacity: 0, y: 20 }}
            animate={{
              scale: 1,
              opacity: 1,
              y: 0,
              x: [0, -14, 14, -10, 10, -5, 5, 0],
            }}
            transition={{
              scale: { type: 'spring', stiffness: 180, damping: 18 },
              x: { duration: 0.7, delay: 0.1 },
            }}
            className="relative z-30 w-full max-w-xl rounded-2xl border-2 border-rose-400/75 bg-gradient-to-b from-[#24131B] via-[#131118] to-[#0B0B0D] p-7 sm:p-10 text-center shadow-[0_0_80px_rgba(244,63,94,0.3)]"
          >
            <div className="flex items-center justify-center gap-3 mb-3">
              <span className="h-[1px] w-12 sm:w-20 bg-gradient-to-r from-transparent to-rose-400" />
              <RotateCcw className="w-8 h-8 text-rose-300 animate-spin" style={{ animationDuration: '3s' }} />
              <span className="h-[1px] w-12 sm:w-20 bg-gradient-to-l from-transparent to-rose-400" />
            </div>

            <h2 className="font-cinzel font-extrabold text-3xl sm:text-5xl text-rose-300 tracking-[0.22em] drop-shadow-[0_2px_20px_rgba(244,63,94,0.5)] mb-2">
              TRY AGAIN!
            </h2>

            <p className="font-montserrat text-xs sm:text-sm tracking-[0.3em] uppercase text-[#F5D76E]/80 mb-6">
              LUCKY BOX #{box.boxNumber}
            </p>

            <div className="mx-auto mb-6 w-24 h-24 rounded-full border-2 border-rose-400/60 bg-rose-500/15 flex items-center justify-center shadow-[0_0_30px_rgba(244,63,94,0.25)]">
              <RotateCcw className="w-11 h-11 text-rose-300" />
            </div>

            <h3 className="font-playfair font-bold text-xl sm:text-2xl text-white mb-2">
              Belum Beruntung Kali Ini!
            </h3>
            <p className="text-sm text-white/65 mb-7 font-montserrat">
              Jangan menyerah — silakan pilih kotak keberuntungan lainnya.
            </p>

            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              onClick={onNextDraw}
              className="inline-flex items-center gap-3 px-8 py-3.5 rounded-full bg-gradient-to-r from-[#BF953F] via-[#F5D76E] to-[#AA771C] text-[#0B0B0D] font-montserrat font-bold text-sm sm:text-base tracking-[0.22em] uppercase shadow-[0_0_30px_rgba(245,215,110,0.55)] hover:brightness-110 transition-all cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
              <span>COBA LAGI</span>
              <ArrowRight className="w-5 h-5" />
            </motion.button>

            <p className="mt-3 text-[11px] text-white/40 tracking-widest uppercase">
              Tekan ENTER atau ESC untuk melanjutkan
            </p>
          </motion.div>
        ) : (
          /* Stage 4: WINNER DISPLAY */
          <motion.div
            initial={{ scale: 0.65, opacity: 0, y: 25 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 180, damping: 18 }}
            className="relative z-30 w-full max-w-2xl rounded-2xl border-2 border-[#F5D76E] bg-gradient-to-b from-[#161B29] via-[#10131B] to-[#0B0B0D] p-6 sm:p-10 text-center shadow-[0_0_90px_rgba(212,175,55,0.45)]"
          >
            {/* Art Deco Top Ornament */}
            <div className="flex items-center justify-center gap-3 mb-3">
              <span className="h-[1px] w-12 sm:w-20 bg-gradient-to-r from-transparent to-[#F5D76E]" />
              <Trophy className="w-8 h-8 text-[#F5D76E] drop-shadow-[0_0_15px_rgba(245,215,110,0.9)]" />
              <span className="h-[1px] w-12 sm:w-20 bg-gradient-to-l from-transparent to-[#F5D76E]" />
            </div>

            <motion.h2
              initial={{ letterSpacing: '0.15em' }}
              animate={{ letterSpacing: '0.32em' }}
              transition={{ duration: 0.7 }}
              className="font-cinzel font-extrabold text-3xl sm:text-5xl animate-shimmer-gold mb-2"
            >
              WINNER!
            </motion.h2>

            <p className="font-montserrat text-xs sm:text-sm tracking-[0.3em] uppercase text-[#F5D76E]/80 mb-6">
              LUCKY BOX #{box.boxNumber}
            </p>

            {/* Prize Image if available */}
            {box.prizeImage ? (
              <motion.div
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.15 }}
                className="mx-auto mb-5 w-40 h-40 sm:w-48 sm:h-48 rounded-xl border border-[#D4AF37]/60 bg-black/50 p-2 flex items-center justify-center overflow-hidden shadow-[0_0_30px_rgba(212,175,55,0.25)]"
              >
                <img
                  src={box.prizeImage}
                  alt={box.prizeName}
                  className="max-w-full max-h-full object-contain rounded-lg"
                />
              </motion.div>
            ) : (
              <motion.div
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.15 }}
                className="mx-auto mb-5 w-24 h-24 rounded-full border-2 border-[#D4AF37]/70 bg-gradient-to-br from-[#D4AF37]/20 to-black flex items-center justify-center shadow-[0_0_35px_rgba(212,175,55,0.3)]"
              >
                <Gift className="w-12 h-12 text-[#F5D76E]" />
              </motion.div>
            )}

            {/* Prize Name */}
            <motion.div
              initial={{ y: 15, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.25 }}
              className="mb-6"
            >
              <span className="text-[11px] uppercase tracking-[0.28em] text-white/50 block mb-1">
                HADIAH UTAMA
              </span>
              <h3 className="font-playfair font-bold text-2xl sm:text-4xl text-white drop-shadow-[0_2px_16px_rgba(245,215,110,0.45)]">
                {box.prizeName}
              </h3>
            </motion.div>

            {/* Winner Participant Name (Mode 2: Participant Draw) */}
            {drawMode === 'participant' && winnerParticipant && (
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="mx-auto max-w-md mb-7 py-4 px-6 rounded-xl border border-[#F5D76E]/50 bg-gradient-to-r from-[#D4AF37]/10 via-[#F5D76E]/20 to-[#D4AF37]/10 shadow-[0_0_25px_rgba(212,175,55,0.2)]"
              >
                <div className="flex items-center justify-center gap-2 text-xs tracking-[0.25em] uppercase text-[#F5D76E] mb-1">
                  <UserCheck className="w-4 h-4" />
                  <span>PEMENANG BERUNTUNG</span>
                </div>
                <p className="font-cinzel font-bold text-2xl sm:text-3xl text-white tracking-wide">
                  {winnerParticipant.name}
                </p>
                {winnerParticipant.department && (
                  <p className="text-xs sm:text-sm text-[#F5D76E]/80 mt-0.5 font-montserrat">
                    {winnerParticipant.department}
                  </p>
                )}
              </motion.div>
            )}

            {/* Next Draw Button */}
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              onClick={onNextDraw}
              className="inline-flex items-center gap-3 px-8 py-3.5 rounded-full bg-gradient-to-r from-[#BF953F] via-[#F5D76E] to-[#AA771C] text-[#0B0B0D] font-montserrat font-bold text-sm sm:text-base tracking-[0.22em] uppercase shadow-[0_0_30px_rgba(245,215,110,0.65)] hover:shadow-[0_0_45px_rgba(245,215,110,0.9)] transition-all cursor-pointer"
            >
              <Sparkles className="w-5 h-5" />
              <span>NEXT DRAW</span>
              <ArrowRight className="w-5 h-5" />
            </motion.button>

            <p className="mt-3 text-[11px] text-white/40 tracking-widest uppercase">
              Tekan ENTER atau ESC untuk melanjutkan
            </p>
          </motion.div>
        )}
      </motion.div>
    </AnimatePresence>
  );
};
