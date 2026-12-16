import React from 'react';
import { Maximize2, Minimize2, Music, Settings, Volume2, VolumeX } from 'lucide-react';
import type { EventSettings, SoundConfig } from '../types';

export type StageGameType = 'box' | 'wheel';

interface HeaderProps {
  settings: EventSettings;
  sound: SoundConfig;
  availableCount: number;
  totalCount: number;
  isFullscreen: boolean;
  activeGame: StageGameType;
  onChangeGame: (game: StageGameType) => void;
  onToggleMute: () => void;
  onToggleBgm: () => void;
  onToggleFullscreen: () => void;
  onOpenAdmin: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  sound,
  availableCount,
  totalCount,
  isFullscreen,
  activeGame,
  onChangeGame,
  onToggleMute,
  onToggleBgm,
  onToggleFullscreen,
  onOpenAdmin,
}) => {
  return (
    <header className="relative z-20 w-full px-8 md:px-14 pt-7 pb-2 flex flex-col items-center">
      {/* Top Bar: Hotel Logo Left, Subtle Operator Controls Right */}
      <div className="w-full flex items-center justify-between mb-1">
        <div className="flex items-center gap-3 min-w-[160px] pt-3 pl-2">
          <img
            src={settings.logoUrl || '/aston-logo.png'}
            alt={settings.eventName}
            className="h-10 md:h-12 w-auto object-contain drop-shadow-[0_0_12px_rgba(212,175,55,0.35)]"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/aston-logo.png';
            }}
          />
        </div>

        {/* Center Top Emblem */}
        <div className="hidden md:flex items-center gap-3 text-xs tracking-[0.35em] uppercase text-[#F5D76E]/80 font-montserrat">
          <span className="h-[1px] w-10 bg-gradient-to-r from-transparent to-[#D4AF37]" />
          <span>{settings.eventName}</span>
          <span className="h-[1px] w-10 bg-gradient-to-l from-transparent to-[#D4AF37]" />
        </div>

        {/* Discrete Operator Controls (Low opacity until hovered so stage stays clean) */}
        <div className="flex items-center gap-2 opacity-55 hover:opacity-100 transition-opacity duration-300">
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
      </div>

      {/* Main Gatsby Title Block */}
      <div className="text-center flex flex-col items-center">
        <div className="flex items-center gap-3 mb-0.5">
          <span className="h-[1px] w-8 md:w-16 bg-gradient-to-r from-transparent via-[#D4AF37] to-[#F5D76E]" />
          <span className="font-playfair italic text-xs md:text-sm tracking-[0.28em] text-[#F5D76E] uppercase">
            {settings.eventSubtitle} • {settings.eventYear}
          </span>
          <span className="h-[1px] w-8 md:w-16 bg-gradient-to-l from-transparent via-[#D4AF37] to-[#F5D76E]" />
        </div>

        <h1 className="font-cinzel font-extrabold text-3xl sm:text-4xl md:text-5xl lg:text-6xl tracking-[0.16em] animate-shimmer-gold drop-shadow-[0_4px_24px_rgba(212,175,55,0.35)]">
          {settings.eventTitle}
        </h1>

        {/* Lucky Box / Lucky Wheel Menu Switcher & Available Indicator */}
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3 md:gap-4">
          <div className="inline-flex items-center p-1 rounded-sm border border-[#D4AF37]/50 bg-[#0B0B0D]/85 shadow-[0_0_20px_rgba(212,175,55,0.18)]">
            <button
              onClick={() => onChangeGame('box')}
              className={`px-4 py-1 font-cinzel font-bold text-xs md:text-sm tracking-[0.25em] uppercase transition-all cursor-pointer ${
                activeGame === 'box'
                  ? 'bg-gradient-to-r from-[#BF953F] via-[#F5D76E] to-[#AA771C] text-[#0B0B0D] shadow-[0_0_15px_rgba(245,215,110,0.5)]'
                  : 'text-[#F5D76E]/70 hover:text-[#F5D76E]'
              }`}
            >
              LUCKY BOX
            </button>
            <button
              onClick={() => onChangeGame('wheel')}
              className={`px-4 py-1 font-cinzel font-bold text-xs md:text-sm tracking-[0.25em] uppercase transition-all cursor-pointer ${
                activeGame === 'wheel'
                  ? 'bg-gradient-to-r from-[#BF953F] via-[#F5D76E] to-[#AA771C] text-[#0B0B0D] shadow-[0_0_15px_rgba(245,215,110,0.5)]'
                  : 'text-[#F5D76E]/70 hover:text-[#F5D76E]'
              }`}
            >
              LUCKY WHEEL
            </button>
          </div>

          <div className="flex items-center gap-2 px-3.5 py-1 rounded-full border border-[#D4AF37]/30 bg-black/50 backdrop-blur-sm text-xs md:text-sm font-montserrat">
            <span className="w-2 h-2 rounded-full bg-[#F5D76E] animate-pulse shadow-[0_0_8px_#F5D76E]" />
            <span className="text-white/80">
              Hadiah Tersedia:{' '}
              <strong className="text-[#F5D76E] font-semibold">
                {availableCount}
              </strong>{' '}
              <span className="text-white/45">/ {totalCount}</span>
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
