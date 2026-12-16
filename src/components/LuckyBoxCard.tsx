import React from 'react';
import { motion } from 'framer-motion';
import { Crown, Sparkles, CheckCircle2 } from 'lucide-react';
import type { LuckyBox } from '../types';

interface LuckyBoxCardProps {
  box: LuckyBox;
  slotNumber: number;
  index: number;
  isShuffling: boolean;
  shuffleIntensity: number; // 0 to 1
  isSelected: boolean;
  isDimmed: boolean;
  onSelectOpen: (box: LuckyBox, slotNumber: number) => void;
  compact?: boolean;
}

export const LuckyBoxCard: React.FC<LuckyBoxCardProps> = ({
  box,
  slotNumber,
  index,
  isShuffling,
  shuffleIntensity,
  isSelected,
  isDimmed,
  onSelectOpen,
  compact = false,
}) => {
  const isWon = box.status === 'won';
  const canOpen = !isWon && !isShuffling && !isDimmed;

  return (
    <motion.div
      layout
      layoutId={box.id}
      transition={{
        layout: {
          type: 'spring',
          stiffness: isShuffling ? 260 + shuffleIntensity * 220 : 180,
          damping: isShuffling ? 22 : 24,
        },
      }}
      animate={
        isSelected
          ? {
              scale: 1.08,
              y: -8,
              rotate: 0,
              opacity: 1,
              zIndex: 30,
            }
          : isDimmed
          ? {
              scale: 0.93,
              y: 0,
              rotate: 0,
              opacity: 0.32,
              zIndex: 1,
            }
          : isShuffling
          ? {
              scale: [1, 1.04 + shuffleIntensity * 0.05, 0.97, 1],
              rotate: [
                0,
                (index % 2 === 0 ? 1 : -1) * (2.5 + shuffleIntensity * 4.5),
                (index % 2 === 0 ? -1 : 1) * (2 + shuffleIntensity * 3.5),
                0,
              ],
              opacity: isWon ? 0.35 : 1,
              zIndex: 10,
            }
          : {
              scale: 1,
              y: isWon ? 0 : [0, -5, 0],
              rotate: 0,
              opacity: isWon ? 0.42 : 1,
              zIndex: 5,
            }
      }
      whileHover={
        !isShuffling && !isWon && !isDimmed
          ? {
              scale: isSelected ? 1.11 : 1.05,
              y: -10,
              transition: { duration: 0.25 },
            }
          : undefined
      }
      onClick={() => {
        if (canOpen) {
          onSelectOpen(box, slotNumber);
        }
      }}
      className={`relative w-full group perspective-1200 select-none ${
        canOpen ? 'cursor-pointer' : 'cursor-default'
      } ${isShuffling && !isWon ? 'shuffle-blur' : ''}`}
      style={{
        transitionProperty: 'filter',
      }}
    >
      {/* Golden Spotlight & Halo for Selected Box */}
      {isSelected && (
        <>
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: [0.65, 1, 0.65], scale: [1, 1.09, 1] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -inset-3 rounded-2xl bg-gradient-to-r from-[#D4AF37]/50 via-[#F5D76E]/70 to-[#D4AF37]/50 blur-xl pointer-events-none"
          />
          <div className="absolute -inset-1 rounded-xl border-2 border-[#F5D76E] shadow-[0_0_35px_rgba(245,215,110,0.85)] pointer-events-none" />
        </>
      )}

      {/* Golden Light Trail Ring during Shuffle */}
      {isShuffling && !isWon && (
        <div
          className="absolute -inset-1 rounded-xl border border-[#F5D76E]/60 pointer-events-none"
          style={{
            boxShadow: `0 0 ${12 + shuffleIntensity * 22}px rgba(212, 175, 55, ${
              0.35 + shuffleIntensity * 0.45
            })`,
          }}
        />
      )}

      {/* Main 3D Art Deco Gift Box Container */}
      <div
        className={`relative w-full ${
          compact ? 'h-28 sm:h-32 md:h-36' : 'h-32 sm:h-36 md:h-44'
        } rounded-xl overflow-hidden preserve-3d transition-all duration-300 ${
          isWon
            ? 'bg-gradient-to-b from-[#141720] to-[#0A0B0E] border border-white/10'
            : isSelected
            ? 'bg-gradient-to-b from-[#231D10] via-[#151822] to-[#0B0B0D] border-2 border-[#F5D76E]'
            : 'bg-gradient-to-b from-[#181D2B] via-[#10131B] to-[#0B0B0D] border border-[#D4AF37]/45 group-hover:border-[#F5D76E] group-hover:shadow-[0_10px_30px_rgba(212,175,55,0.28)]'
        }`}
      >
        {/* Art Deco Diamond Grid Subtle Pattern */}
        <div
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 0%, rgba(245,215,110,0.45), transparent 65%), repeating-linear-gradient(45deg, rgba(212,175,55,0.12) 0px, rgba(212,175,55,0.12) 1px, transparent 1px, transparent 14px)',
          }}
        />

        {/* Box Lid Top Section */}
        <div
          className={`relative z-10 w-full h-7 sm:h-8 border-b flex items-center justify-center ${
            isWon
              ? 'bg-[#1A1D26]/70 border-white/10'
              : 'bg-gradient-to-r from-[#8A6D1C]/50 via-[#D4AF37]/40 to-[#8A6D1C]/50 border-[#F5D76E]/50'
          }`}
        >
          {/* Art Deco Bow / Crown Ornament */}
          <div className="flex items-center gap-1.5">
            <span className="h-[1px] w-5 bg-[#F5D76E]/60" />
            <Crown
              className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                isWon ? 'text-white/25' : 'text-[#F5D76E] drop-shadow-[0_0_6px_rgba(245,215,110,0.8)]'
              }`}
            />
            <span className="h-[1px] w-5 bg-[#F5D76E]/60" />
          </div>
        </div>

        {/* Vertical Golden Ribbon */}
        <div
          className={`absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-5 sm:w-6 pointer-events-none ${
            isWon
              ? 'bg-white/5'
              : 'bg-gradient-to-r from-[#AA771C]/20 via-[#F5D76E]/25 to-[#AA771C]/20 border-x border-[#D4AF37]/30'
          }`}
        />

        {/* Horizontal Golden Ribbon */}
        <div
          className={`absolute left-0 right-0 top-[56%] -translate-y-1/2 h-4 sm:h-5 pointer-events-none ${
            isWon
              ? 'bg-white/5'
              : 'bg-gradient-to-b from-[#AA771C]/20 via-[#F5D76E]/25 to-[#AA771C]/20 border-y border-[#D4AF37]/30'
          }`}
        />

        {/* Center Medallion (Emblem stays on box while fixed slot number sits above box) */}
        <div className="relative z-10 h-[calc(100%-2rem)] flex flex-col items-center justify-center p-2">
          <div
            className={`relative flex items-center justify-center ${
              compact ? 'w-12 h-12 sm:w-14 sm:h-14' : 'w-14 h-14 sm:w-16 sm:h-16'
            } rounded-full border-2 shadow-inner ${
              isWon
                ? 'bg-[#0B0B0D]/90 border-white/15 text-white/30'
                : isSelected
                ? 'bg-gradient-to-br from-[#F5D76E] via-[#D4AF37] to-[#8A6D1C] border-white text-[#0B0B0D] shadow-[0_0_25px_rgba(245,215,110,0.9)]'
                : 'bg-gradient-to-br from-[#161B28] to-[#0B0B0D] border-[#D4AF37] text-[#F5D76E] shadow-[0_0_15px_rgba(212,175,55,0.3)] group-hover:border-[#F5D76E]'
            }`}
          >
            <Crown className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>

          {/* Status / Selected Label */}
          {isWon ? (
            <div className="mt-1.5 flex items-center gap-1 px-2 py-0.5 rounded bg-black/60 border border-white/10 text-[10px] tracking-widest uppercase text-white/45">
              <CheckCircle2 className="w-3 h-3 text-[#D4AF37]/50" />
              <span>WON</span>
            </div>
          ) : isSelected ? (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-1.5 flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F5D76E] text-[#0B0B0D] font-bold text-[10px] sm:text-xs tracking-[0.2em] uppercase shadow-[0_0_15px_rgba(245,215,110,0.8)]"
            >
              <Sparkles className="w-3 h-3" />
              <span>READY TO OPEN</span>
            </motion.div>
          ) : (
            <span className="mt-1.5 font-cinzel text-[10px] sm:text-xs tracking-[0.22em] text-[#D4AF37]/75 group-hover:text-[#F5D76E] transition-colors uppercase">
              LUCKY BOX
            </span>
          )}
        </div>

        {/* Art Deco Corner Brackets inside card */}
        {!isWon && (
          <>
            <span className="absolute bottom-1.5 left-1.5 w-2.5 h-2.5 border-b border-l border-[#D4AF37]/60" />
            <span className="absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b border-r border-[#D4AF37]/60" />
          </>
        )}
      </div>
    </motion.div>
  );
};
