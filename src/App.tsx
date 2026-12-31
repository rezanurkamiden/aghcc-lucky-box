import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LayoutGroup, motion } from 'framer-motion';
import { Gift, RotateCcw, Shuffle, Sparkles } from 'lucide-react';
import type {
  AppState,
  DrawHistoryItem,
  DrawStage,
  EventSettings,
  LuckyBox,
  Participant,
  SoundConfig,
} from './types';
import { loadAppState, saveAppState } from './utils/storage';
import { audioEngine } from './utils/audioEngine';
import { ArtDecoBackground } from './components/ArtDecoBackground';
import { Header, type StageGameType } from './components/Header';
import { LuckyBoxCard } from './components/LuckyBoxCard';
import { LuckyWheelStage } from './components/LuckyWheelStage';
import { SlotMachineStage } from './components/SlotMachineStage';
import { OpenBoxModal } from './components/OpenBoxModal';
import { ConfirmResetModal } from './components/ConfirmResetModal';
import { AdminPanel } from './components/AdminPanel';

function getGridClass(count: number): string {
  if (count <= 4) return 'grid-cols-2 sm:grid-cols-4 max-w-4xl';
  if (count <= 6) return 'grid-cols-2 sm:grid-cols-3 max-w-4xl';
  if (count <= 8) return 'grid-cols-2 sm:grid-cols-4 max-w-5xl';
  if (count === 9) return 'grid-cols-3 max-w-4xl';
  if (count <= 12) return 'grid-cols-3 sm:grid-cols-4 max-w-5xl';
  if (count <= 16) return 'grid-cols-4 max-w-5xl';
  if (count <= 20) return 'grid-cols-4 sm:grid-cols-5 max-w-6xl';
  return 'grid-cols-4 sm:grid-cols-6 max-w-7xl';
}

export function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [stageBoxIds, setStageBoxIds] = useState<string[]>(() =>
    loadAppState().boxes.map((b) => b.id)
  );
  const [activeGame, setActiveGame] = useState<StageGameType>('box');
  const [stage, setStage] = useState<DrawStage>('idle');
  const [shuffleIntensity, setShuffleIntensity] = useState<number>(0);
  const [selectedBoxId, setSelectedBoxId] = useState<string | null>(null);
  const [openedSlotNumber, setOpenedSlotNumber] = useState<number | null>(null);
  const [openedIsTryAgain, setOpenedIsTryAgain] = useState<boolean>(false);
  const [currentWinnerParticipant, setCurrentWinnerParticipant] = useState<Participant | null>(
    null
  );
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [stageNotice, setStageNotice] = useState<string | null>(null);

  const shuffleTimeoutRef = useRef<number | null>(null);
  const isShufflingRef = useRef(false);

  // Persist state to LocalStorage & sync audio engine
  useEffect(() => {
    saveAppState(state);
    audioEngine.updateConfig(state.sound);
  }, [state]);

  // Keep stageBoxIds synced with Admin box additions/deletions without altering Admin order
  useEffect(() => {
    setStageBoxIds((prev) => {
      const currentIds = new Set(state.boxes.map((b) => b.id));
      const kept = prev.filter((id) => currentIds.has(id));
      const keptSet = new Set(kept);
      const added = state.boxes.filter((b) => !keptSet.has(b.id)).map((b) => b.id);
      return [...kept, ...added];
    });
  }, [state.boxes]);

  const displayBoxes = useMemo(() => {
    const boxMap = new Map(state.boxes.map((b) => [b.id, b]));
    return stageBoxIds.map((id) => boxMap.get(id)).filter((b): b is LuckyBox => Boolean(b));
  }, [stageBoxIds, state.boxes]);

  // Cleanup shuffle timer on unmount
  useEffect(() => {
    return () => {
      if (shuffleTimeoutRef.current !== null) {
        clearTimeout(shuffleTimeoutRef.current);
      }
      audioEngine.stopBGM();
    };
  }, []);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  const showNotice = useCallback((msg: string) => {
    setStageNotice(msg);
    window.setTimeout(() => setStageNotice(null), 3500);
  }, []);

  const playableBoxes = useMemo(
    () => state.boxes.filter((b) => b.status === 'available' || b.status === 'try_again'),
    [state.boxes]
  );

  const selectedBox = useMemo(
    () => state.boxes.find((b) => b.id === selectedBoxId) || null,
    [state.boxes, selectedBoxId]
  );

  // --- SHUFFLE LOGIC (Accelerate -> Peak -> Decelerate -> Select Random) ---
  const handleShuffle = useCallback(() => {
    if (isShufflingRef.current || stage === 'opening' || stage === 'winner') return;

    if (playableBoxes.length === 0) {
      showNotice('Semua kotak telah dibuka! Tekan RESET untuk memulai ulang.');
      return;
    }

    if (
      state.settings.drawMode === 'participant' &&
      state.participants.filter((p) => !p.hasWon).length === 0
    ) {
      showNotice('Tidak ada peserta yang tersisa! Tambahkan peserta di Admin Panel.');
      return;
    }

    isShufflingRef.current = true;
    setSelectedBoxId(null);
    setCurrentWinnerParticipant(null);
    setStage('shuffling');

    const totalMs = Math.max(5, Math.min(15, state.settings.shuffleDuration)) * 1000;
    const startTime = performance.now();

    const step = () => {
      const elapsed = performance.now() - startTime;
      const progress = Math.min(1, elapsed / totalMs);

      if (progress >= 1) {
        // Final guaranteed derangement (Sattolo's algorithm) so EVERY box moves to a new position
        // without touching state.boxes (Admin settings stay 100% intact)
        setStageBoxIds((prev) => {
          if (prev.length <= 1) return prev;
          const copy = [...prev];
          for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * i);
            [copy[i], copy[j]] = [copy[j], copy[i]];
          }
          return copy;
        });

        isShufflingRef.current = false;
        setShuffleIntensity(0);
        setSelectedBoxId(null);
        setStage('idle');
        audioEngine.playSelected();
        return;
      }

      // Intensity curve: ramp up smoothly (0..0.3), stay high (0.3..0.65), slow down (0.65..1)
      let intensity = 1;
      if (progress < 0.25) {
        intensity = 0.25 + (progress / 0.25) * 0.75;
      } else if (progress > 0.65) {
        intensity = Math.max(0.15, 1 - ((progress - 0.65) / 0.35) * 0.85);
      }
      setShuffleIntensity(intensity);

      // Visually permute stageBoxIds in all directions (Admin state.boxes stays untouched!)
      setStageBoxIds((prev) => {
        if (prev.length <= 1) return prev;
        const copy = [...prev];
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * i);
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
      });

      audioEngine.playShuffleTick(progress);

      // Interval: slower at start/end (~360ms), fast in the middle (~120ms)
      const nextDelay = Math.round(380 - intensity * 245);
      shuffleTimeoutRef.current = window.setTimeout(step, nextDelay);
    };

    step();
  }, [playableBoxes.length, showNotice, stage, state.participants, state.settings.drawMode, state.settings.shuffleDuration]);

  // --- OPEN SELECTED BOX ---
  const handleOpenBox = useCallback(
    (boxToOpen?: LuckyBox, slotNum?: number) => {
      const target = boxToOpen || selectedBox;
      if (!target || target.status === 'won' || stage === 'shuffling' || stage === 'opening') {
        return;
      }

      const isTryAgain = target.status === 'try_again';
      const displayBoxNumber =
        slotNum ??
        (displayBoxes.findIndex((b) => b.id === target.id) + 1 || target.boxNumber);

      let chosenParticipant: Participant | null = null;
      if (!isTryAgain && state.settings.drawMode === 'participant') {
        const eligible = state.participants.filter((p) => !p.hasWon);
        if (eligible.length === 0) {
          showNotice('Tidak ada peserta yang tersisa! Tambahkan peserta di Admin Panel.');
          return;
        }
        chosenParticipant = eligible[Math.floor(Math.random() * eligible.length)];
      }

      setSelectedBoxId(target.id);
      setOpenedSlotNumber(displayBoxNumber);
      setOpenedIsTryAgain(isTryAgain);
      setCurrentWinnerParticipant(chosenParticipant);
      setStage('opening');

      // Record open in state so it cannot be drawn again in this round
      const nowIso = new Date().toISOString();
      const historyEntry: DrawHistoryItem = {
        id: `hist-${Date.now()}`,
        timestamp: nowIso,
        boxNumber: displayBoxNumber,
        prizeName: isTryAgain ? 'Try Again' : target.prizeName,
        prizeImage: isTryAgain ? undefined : target.prizeImage,
        winnerName: chosenParticipant?.name,
        drawMode: state.settings.drawMode,
      };

      setState((prev) => ({
        ...prev,
        boxes: prev.boxes.map((b) =>
          b.id === target.id
            ? { ...b, status: 'won', wasTryAgain: isTryAgain || b.wasTryAgain }
            : b
        ),
        participants: chosenParticipant
          ? prev.participants.map((p) =>
              p.id === chosenParticipant!.id
                ? {
                    ...p,
                    hasWon: true,
                    wonAt: nowIso,
                    wonPrize: target.prizeName,
                    wonBoxNumber: displayBoxNumber,
                  }
                : p
            )
          : prev.participants,
        history: [historyEntry, ...prev.history],
      }));
    },
    [displayBoxes, selectedBox, showNotice, stage, state.participants, state.settings.drawMode]
  );

  const handleWheelWin = useCallback(
    (itemIndex: number, itemLabel: string, chosenParticipant: Participant | null) => {
      const nowIso = new Date().toISOString();
      const historyEntry: DrawHistoryItem = {
        id: `hist-${Date.now()}`,
        timestamp: nowIso,
        boxNumber: itemIndex + 1,
        prizeName: itemLabel,
        winnerName: chosenParticipant?.name,
        drawMode: state.settings.drawMode,
      };

      setState((prev) => ({
        ...prev,
        wheelWonIndices: [...prev.wheelWonIndices, itemIndex],
        participants: chosenParticipant
          ? prev.participants.map((p) =>
              p.id === chosenParticipant.id
                ? {
                    ...p,
                    hasWon: true,
                    wonAt: nowIso,
                    wonPrize: itemLabel,
                    wonBoxNumber: itemIndex + 1,
                  }
                : p
            )
          : prev.participants,
        history: [historyEntry, ...prev.history],
      }));
    },
    [state.settings.drawMode]
  );

  const handleSlotWin = useCallback(
    (itemIndex: number, itemLabel: string, chosenParticipant: Participant | null) => {
      const nowIso = new Date().toISOString();
      const historyEntry: DrawHistoryItem = {
        id: `hist-${Date.now()}`,
        timestamp: nowIso,
        boxNumber: itemIndex + 1,
        prizeName: itemLabel,
        winnerName: chosenParticipant?.name,
        drawMode: state.settings.drawMode,
      };

      setState((prev) => ({
        ...prev,
        slotWonIndices: [...prev.slotWonIndices, itemIndex],
        participants: chosenParticipant
          ? prev.participants.map((p) =>
              p.id === chosenParticipant.id
                ? {
                    ...p,
                    hasWon: true,
                    wonAt: nowIso,
                    wonPrize: itemLabel,
                    wonBoxNumber: itemIndex + 1,
                  }
                : p
            )
          : prev.participants,
        history: [historyEntry, ...prev.history],
      }));
    },
    [state.settings.drawMode]
  );

  const handleNextDraw = useCallback(() => {
    setSelectedBoxId(null);
    setOpenedIsTryAgain(false);
    setCurrentWinnerParticipant(null);
    setStage('idle');
  }, []);

  const handleConfirmReset = useCallback(() => {
    setState((prev) => {
      setStageBoxIds(prev.boxes.map((b) => b.id));
      return {
        ...prev,
        boxes: prev.boxes.map((b) => ({
          ...b,
          status: b.wasTryAgain ? ('try_again' as const) : ('available' as const),
          wasTryAgain: false,
        })),
        participants: prev.participants.map((p) => ({
          ...p,
          hasWon: false,
          wonAt: undefined,
          wonPrize: undefined,
          wonBoxNumber: undefined,
        })),
        wheelWonIndices: [],
        slotWonIndices: [],
      };
    });
    setSelectedBoxId(null);
    setOpenedIsTryAgain(false);
    setCurrentWinnerParticipant(null);
    setStage('idle');
    setIsResetModalOpen(false);
    showNotice('Seluruh Lucky Box & status peserta telah di-reset.');
  }, [showNotice]);

  // --- KEYBOARD SHORTCUTS ---
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Ignore shortcuts while typing in Admin inputs
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Escape' && isAdminOpen) {
          setIsAdminOpen(false);
        }
        return;
      }

      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setIsAdminOpen((prev) => !prev);
        return;
      }

      if (e.key === 'Escape') {
        if (isAdminOpen) setIsAdminOpen(false);
        else if (isResetModalOpen) setIsResetModalOpen(false);
        else if (stage === 'opening' || stage === 'winner') handleNextDraw();
        else if (stage === 'selected') {
          setSelectedBoxId(null);
          setStage('idle');
        }
        return;
      }

      if (isAdminOpen || isResetModalOpen) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (stage === 'idle' || stage === 'selected') {
          handleShuffle();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (stage === 'selected' && selectedBox) {
          handleOpenBox(selectedBox);
        } else if (stage === 'opening' || stage === 'winner') {
          handleNextDraw();
        }
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        if (stage !== 'shuffling' && stage !== 'opening') {
          setIsResetModalOpen(true);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleNextDraw,
    handleOpenBox,
    handleShuffle,
    isAdminOpen,
    isResetModalOpen,
    selectedBox,
    stage,
    toggleFullscreen,
  ]);

  // --- STATE UPDATERS FOR ADMIN ---
  const handleUpdateBoxes = (boxes: LuckyBox[]) => setState((prev) => ({ ...prev, boxes }));
  const handleUpdateParticipants = (participants: Participant[]) =>
    setState((prev) => ({ ...prev, participants }));
  const handleUpdateSettings = (settings: EventSettings) =>
    setState((prev) => ({ ...prev, settings }));
  const handleUpdateSound = (sound: SoundConfig) => setState((prev) => ({ ...prev, sound }));
  const handleClearHistory = () => setState((prev) => ({ ...prev, history: [] }));

  const compactBoxes = state.boxes.length > 12;

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between overflow-hidden select-none">
      {/* Luxury Art Deco Animated Background */}
      <ArtDecoBackground
        dimmed={stage === 'selected'}
        intense={stage === 'shuffling' || stage === 'opening'}
      />

      {/* Stage Notification Toast */}
      {stageNotice && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-40 px-5 py-2.5 rounded-full border border-[#F5D76E]/70 bg-[#0B0B0D]/90 text-[#F5D76E] text-xs sm:text-sm font-medium shadow-[0_0_25px_rgba(212,175,55,0.4)]">
          {stageNotice}
        </div>
      )}

      {activeGame === 'wheel' ? (
        <LuckyWheelStage
          settings={state.settings}
          sound={state.sound}
          isFullscreen={isFullscreen}
          wheelWonIndices={state.wheelWonIndices}
          participants={state.participants}
          onChangeGame={(game) => {
            if (stage === 'shuffling' || stage === 'opening') return;
            setActiveGame(game);
            setSelectedBoxId(null);
            setStage('idle');
          }}
          onUpdateWheelText={(text) =>
            setState((prev) => ({
              ...prev,
              settings: { ...prev.settings, wheelItemsText: text },
              wheelWonIndices: [],
            }))
          }
          onUpdateWheelDuration={(seconds) =>
            setState((prev) => ({
              ...prev,
              settings: { ...prev.settings, wheelDuration: seconds },
            }))
          }
          onResetWheelWon={() => setState((prev) => ({ ...prev, wheelWonIndices: [] }))}
          onToggleMute={() =>
            handleUpdateSound({ ...state.sound, muted: !state.sound.muted })
          }
          onToggleBgm={() =>
            handleUpdateSound({ ...state.sound, bgmEnabled: !state.sound.bgmEnabled })
          }
          onToggleFullscreen={toggleFullscreen}
          onOpenAdmin={() => setIsAdminOpen(true)}
          onWin={handleWheelWin}
          onRequestReset={() => setIsResetModalOpen(true)}
          onShowNotice={showNotice}
        />
      ) : (
        <>
          {/* Header */}
          <Header
            settings={state.settings}
            sound={state.sound}
            isFullscreen={isFullscreen}
            activeGame={activeGame}
            onChangeGame={(game) => {
              if (stage === 'shuffling' || stage === 'opening') return;
              setActiveGame(game);
              setSelectedBoxId(null);
              setStage('idle');
            }}
            onToggleMute={() =>
              handleUpdateSound({ ...state.sound, muted: !state.sound.muted })
            }
            onToggleBgm={() =>
              handleUpdateSound({ ...state.sound, bgmEnabled: !state.sound.bgmEnabled })
            }
            onToggleFullscreen={toggleFullscreen}
            onOpenAdmin={() => setIsAdminOpen(true)}
          />
          {activeGame === 'slot' ? (
            <SlotMachineStage
              settings={state.settings}
              slotWonIndices={state.slotWonIndices}
              participants={state.participants}
              onUpdateSlotText={(text) =>
                setState((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, slotItemsText: text },
                  slotWonIndices: [],
                }))
              }
              onUpdateSlotDuration={(seconds) =>
                setState((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, slotDuration: seconds },
                }))
              }
              onResetSlotWon={() => setState((prev) => ({ ...prev, slotWonIndices: [] }))}
              onWin={handleSlotWin}
              onRequestReset={() => setIsResetModalOpen(true)}
              onShowNotice={showNotice}
            />
          ) : (
            <>
              {/* Main Lucky Box Grid Stage */}
          <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-8 py-3">
            {/* Selected Banner */}
            {stage === 'selected' && selectedBox && (
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-3 px-6 py-1.5 rounded-full border border-[#F5D76E] bg-[#0B0B0D]/80 text-[#F5D76E] font-cinzel text-xs sm:text-sm tracking-[0.3em] uppercase shadow-[0_0_25px_rgba(245,215,110,0.45)]"
              >
                SELECTED • BOX #{selectedBox.boxNumber} • READY TO OPEN
              </motion.div>
            )}

            <LayoutGroup>
              <div
                className={`w-full mx-auto grid gap-3 sm:gap-4 md:gap-5 ${getGridClass(
                  displayBoxes.length
                )}`}
              >
                {displayBoxes.map((box, index) => (
                  <div key={`slot-${index}`} className="flex flex-col items-center gap-1.5">
                    {/* Fixed Slot Number Above Box (never moves during shuffle) */}
                    <div className="px-3 py-0.5 rounded-full border border-[#D4AF37]/50 bg-[#0B0B0D]/80 shadow-[0_0_12px_rgba(212,175,55,0.2)]">
                      <span className="font-cinzel font-bold text-xs sm:text-sm tracking-[0.2em] text-[#F5D76E]">
                        #{index + 1}
                      </span>
                    </div>

                    <LuckyBoxCard
                      key={box.id}
                      box={box}
                      slotNumber={index + 1}
                      index={index}
                      isShuffling={stage === 'shuffling'}
                      shuffleIntensity={shuffleIntensity}
                      isSelected={stage === 'selected' && selectedBoxId === box.id}
                      isDimmed={stage === 'selected' && selectedBoxId !== box.id}
                      onSelectOpen={handleOpenBox}
                      compact={compactBoxes}
                    />
                  </div>
                ))}
              </div>
            </LayoutGroup>
          </main>

          {/* Bottom Stage Controls */}
          <footer className="relative z-20 pb-5 pt-2 px-4 flex flex-col items-center gap-2.5">
            <div className="flex flex-wrap items-center justify-center gap-4">
              {stage === 'selected' && selectedBox ? (
                <motion.button
                  initial={{ scale: 0.9 }}
                  animate={{ scale: [1, 1.04, 1] }}
                  transition={{ duration: 1.4, repeat: Infinity }}
                  onClick={() => handleOpenBox(selectedBox)}
                  className="flex items-center gap-3 px-9 py-3.5 rounded-full bg-gradient-to-r from-[#BF953F] via-[#FFF3B0] to-[#AA771C] text-[#0B0B0D] font-cinzel font-extrabold text-base sm:text-lg tracking-[0.22em] uppercase shadow-[0_0_40px_rgba(245,215,110,0.85)] hover:brightness-110 transition-all cursor-pointer"
                >
                  <Gift className="w-5 h-5" />
                  <span>OPEN BOX #{selectedBox.boxNumber}</span>
                  <Sparkles className="w-5 h-5" />
                </motion.button>
              ) : (
                <button
                  onClick={handleShuffle}
                  disabled={stage === 'shuffling' || playableBoxes.length === 0}
                  className="flex items-center gap-3 px-9 py-3.5 rounded-full bg-gradient-to-r from-[#BF953F] via-[#F5D76E] to-[#AA771C] text-[#0B0B0D] font-cinzel font-extrabold text-base sm:text-lg tracking-[0.25em] uppercase shadow-[0_0_30px_rgba(212,175,55,0.55)] hover:shadow-[0_0_45px_rgba(245,215,110,0.85)] hover:scale-[1.03] active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none transition-all cursor-pointer"
                >
                  <Shuffle className="w-5 h-5" />
                  <span>{stage === 'shuffling' ? 'SHUFFLING...' : 'SHUFFLE'}</span>
                </button>
              )}

              <button
                onClick={() => setIsResetModalOpen(true)}
                disabled={stage === 'shuffling' || stage === 'opening'}
                className="flex items-center gap-2 px-5 py-3.5 rounded-full border border-[#D4AF37]/45 bg-[#0B0B0D]/75 text-[#F5D76E] hover:bg-[#D4AF37]/15 hover:border-[#F5D76E] font-montserrat font-semibold text-xs sm:text-sm tracking-[0.18em] uppercase disabled:opacity-40 transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>RESET</span>
              </button>
            </div>

            {/* Subtle Keyboard Shortcuts Legend for Operator */}
            <div className="hidden sm:flex items-center gap-4 text-[10px] tracking-[0.2em] uppercase text-white/30 font-montserrat">
              <span>SPACE: Shuffle</span>
              <span>•</span>
              <span>KLIK KOTAK: Buka Hadiah</span>
              <span>•</span>
              <span>F: Fullscreen</span>
              <span>•</span>
              <span>R: Reset</span>
              <span>•</span>
                <span>CTRL+SHIFT+A: Admin</span>
              </div>
            </footer>
            </>
          )}
        </>
      )}

      {/* Dramatic 3D Box Opening & Winner / Try Again Display */}
      <OpenBoxModal
        box={
          selectedBox
            ? { ...selectedBox, boxNumber: openedSlotNumber ?? selectedBox.boxNumber }
            : null
        }
        winnerParticipant={currentWinnerParticipant}
        drawMode={state.settings.drawMode}
        isTryAgain={openedIsTryAgain}
        isOpen={stage === 'opening' || stage === 'winner'}
        onNextDraw={handleNextDraw}
      />

      {/* Reset Confirmation Dialog */}
      <ConfirmResetModal
        isOpen={isResetModalOpen}
        onConfirm={handleConfirmReset}
        onCancel={() => setIsResetModalOpen(false)}
      />

      {/* Separate Admin Control Panel */}
      <AdminPanel
        isOpen={isAdminOpen}
        state={state}
        onClose={() => setIsAdminOpen(false)}
        onUpdateBoxes={handleUpdateBoxes}
        onUpdateParticipants={handleUpdateParticipants}
        onUpdateSettings={handleUpdateSettings}
        onUpdateSound={handleUpdateSound}
        onResetWheelWon={() => setState((prev) => ({ ...prev, wheelWonIndices: [] }))}
        onResetSlotWon={() => setState((prev) => ({ ...prev, slotWonIndices: [] }))}
        onClearHistory={handleClearHistory}
      />
    </div>
  );
}

export default App;
