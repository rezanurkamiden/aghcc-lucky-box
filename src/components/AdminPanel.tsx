import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  Download,
  FileSpreadsheet,
  Gift,
  History,
  ImagePlus,
  Music,
  Plus,
  RotateCcw,
  Settings,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import type {
  AppState,
  DrawMode,
  EventSettings,
  LuckyBox,
  Participant,
  SoundConfig,
  SoundKey,
} from '../types';
import { DEFAULT_PRIZES, DEFAULT_SETTINGS } from '../utils/storage';
import {
  exportHistoryToCSV,
  exportHistoryToExcel,
  importParticipantsFromFile,
} from '../utils/exportImport';

interface AdminPanelProps {
  isOpen: boolean;
  state: AppState;
  onClose: () => void;
  onUpdateBoxes: (boxes: LuckyBox[]) => void;
  onUpdateParticipants: (participants: Participant[]) => void;
  onUpdateSettings: (settings: EventSettings) => void;
  onUpdateSound: (sound: SoundConfig) => void;
  onResetWheelWon: () => void;
  onResetSlotWon: () => void;
  onClearHistory: () => void;
}

type AdminTab = 'boxes' | 'participants' | 'settings' | 'history';

const SOUND_LABELS: { key: SoundKey; label: string }[] = [
  { key: 'bgm', label: 'Background Music (Jazz / Gatsby)' },
  { key: 'shuffle', label: 'Shuffle Sound (Suspense)' },
  { key: 'selected', label: 'Selected Sound (Chime)' },
  { key: 'opening', label: 'Opening Box Sound (Reveal)' },
  { key: 'winner', label: 'Winner Sound (Fanfare)' },
  { key: 'confetti', label: 'Confetti Pop Sound' },
  { key: 'tryAgain', label: 'Try Again Sound (Zonk / Coba Lagi)' },
];

export const AdminPanel: React.FC<AdminPanelProps> = ({
  isOpen,
  state,
  onClose,
  onUpdateBoxes,
  onUpdateParticipants,
  onUpdateSettings,
  onUpdateSound,
  onResetWheelWon,
  onResetSlotWon,
  onClearHistory,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('boxes');
  const [targetBoxCount, setTargetBoxCount] = useState<number>(state.boxes.length);
  const [newParticipantName, setNewParticipantName] = useState('');
  const [newParticipantDept, setNewParticipantDept] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  // --- LUCKY BOX HANDLERS ---
  const handleAddBox = () => {
    const nextNumber =
      state.boxes.length > 0 ? Math.max(...state.boxes.map((b) => b.boxNumber)) + 1 : 1;
    const newBox: LuckyBox = {
      id: `box-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      boxNumber: nextNumber,
      prizeName: DEFAULT_PRIZES[(nextNumber - 1) % DEFAULT_PRIZES.length],
      status: 'available',
    };
    const updated = [...state.boxes, newBox];
    onUpdateBoxes(updated);
    setTargetBoxCount(updated.length);
  };

  const handleDeleteBox = (id: string) => {
    const updated = state.boxes.filter((b) => b.id !== id);
    onUpdateBoxes(updated);
    setTargetBoxCount(updated.length);
  };

  const handleApplyBoxCount = (count: number) => {
    const safeCount = Math.max(1, Math.min(100, count));
    setTargetBoxCount(safeCount);
    const current = [...state.boxes];
    if (safeCount === current.length) return;

    if (safeCount < current.length) {
      onUpdateBoxes(current.slice(0, safeCount));
    } else {
      const additions: LuckyBox[] = [];
      let maxNum = current.length > 0 ? Math.max(...current.map((b) => b.boxNumber)) : 0;
      for (let i = current.length; i < safeCount; i++) {
        maxNum++;
        additions.push({
          id: `box-${Date.now()}-${i}`,
          boxNumber: maxNum,
          prizeName: DEFAULT_PRIZES[i % DEFAULT_PRIZES.length],
          status: 'available',
        });
      }
      onUpdateBoxes([...current, ...additions]);
    }
  };

  const handleMoveBox = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= state.boxes.length) return;
    const copy = [...state.boxes];
    [copy[index], copy[targetIdx]] = [copy[targetIdx], copy[index]];
    onUpdateBoxes(copy);
  };

  const handleUpdateBoxField = (id: string, patch: Partial<LuckyBox>) => {
    onUpdateBoxes(state.boxes.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const handlePrizeImageUpload = (id: string, file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleUpdateBoxField(id, { prizeImage: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  // --- PARTICIPANT HANDLERS ---
  const handleAddParticipant = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newParticipantName.trim();
    if (!trimmed) return;
    const newP: Participant = {
      id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      department: newParticipantDept.trim() || undefined,
      hasWon: false,
    };
    onUpdateParticipants([...state.participants, newP]);
    setNewParticipantName('');
    setNewParticipantDept('');
  };

  const handleImportParticipants = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await importParticipantsFromFile(file);
      if (imported.length === 0) {
        setImportStatus('Tidak ada data peserta yang ditemukan di file tersebut.');
        return;
      }
      const existingNames = new Set(state.participants.map((p) => p.name.toLowerCase()));
      const uniqueNew = imported.filter((p) => !existingNames.has(p.name.toLowerCase()));
      onUpdateParticipants([...state.participants, ...uniqueNew]);
      setImportStatus(`Berhasil mengimpor ${uniqueNew.length} peserta baru (${imported.length - uniqueNew.length} duplikat dilewati).`);
    } catch {
      setImportStatus('Gagal membaca file. Pastikan format CSV atau Excel (.xlsx / .xls) valid.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleLogoUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateSettings({ ...state.settings, logoUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCustomAudioUpload = (key: SoundKey, file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateSound({
          ...state.sound,
          customAudio: { ...state.sound.customAudio, [key]: reader.result },
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const eligibleParticipants = state.participants.filter((p) => !p.hasWon);
  const wonParticipants = state.participants.filter((p) => p.hasWon);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-6"
    >
      <div className="w-full max-w-6xl h-[92vh] rounded-2xl border border-[#D4AF37]/50 bg-[#0E1118] shadow-[0_0_80px_rgba(212,175,55,0.25)] flex flex-col overflow-hidden">
        {/* Top Admin Header */}
        <div className="px-6 py-4 border-b border-[#D4AF37]/25 bg-gradient-to-r from-[#0B0B0D] via-[#151A28] to-[#0B0B0D] flex items-center justify-between">
          <div>
            <h2 className="font-cinzel font-bold text-xl sm:text-2xl text-[#F5D76E] tracking-wider">
              ADMIN CONTROL PANEL
            </h2>
            <p className="text-xs text-white/55 font-montserrat">
              Kelola Lucky Box, Peserta, Pengaturan Acara & Riwayat Undian
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#F5D76E] hover:bg-[#D4AF37]/20 text-xs font-semibold tracking-wider uppercase cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Tutup (ESC)</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 pt-3 border-b border-white/10 bg-[#0B0B0D]/60 flex gap-2 overflow-x-auto">
          {[
            { id: 'boxes', label: `Lucky Boxes (${state.boxes.length})`, icon: Gift },
            { id: 'participants', label: `Peserta (${eligibleParticipants.length}/${state.participants.length})`, icon: Users },
            { id: 'settings', label: 'Event & Audio Settings', icon: Settings },
            { id: 'history', label: `History (${state.history.length})`, icon: History },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as AdminTab)}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-[#F5D76E] text-[#F5D76E] bg-[#D4AF37]/10'
                    : 'border-transparent text-white/55 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* TAB A: MANAGE LUCKY BOX */}
          {activeTab === 'boxes' && (
            <div className="space-y-5">
              {/* Box Count Controls */}
              <div className="p-4 rounded-xl border border-[#D4AF37]/30 bg-[#131722] flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs uppercase tracking-wider text-white/70 mr-2">
                    Jumlah Kotak Cepat:
                  </span>
                  {[6, 9, 12, 16].map((preset) => (
                    <button
                      key={preset}
                      onClick={() => handleApplyBoxCount(preset)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                        state.boxes.length === preset
                          ? 'bg-[#D4AF37] text-[#0B0B0D] border-[#F5D76E]'
                          : 'border-white/15 text-white/75 hover:border-[#D4AF37]/60'
                      }`}
                    >
                      {preset} Boxes
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={targetBoxCount}
                    onChange={(e) => setTargetBoxCount(Number(e.target.value))}
                    className="w-20 px-3 py-1.5 rounded-lg bg-black/60 border border-white/20 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                  />
                  <button
                    onClick={() => handleApplyBoxCount(targetBoxCount)}
                    className="px-3.5 py-1.5 rounded-lg bg-[#D4AF37]/20 border border-[#D4AF37]/60 text-[#F5D76E] text-xs font-semibold hover:bg-[#D4AF37]/30 cursor-pointer"
                  >
                    Terapkan Jumlah
                  </button>
                  <button
                    onClick={handleAddBox}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#BF953F] to-[#D4AF37] text-[#0B0B0D] text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Kotak</span>
                  </button>
                </div>
              </div>

              {/* Box List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {state.boxes.map((box, index) => (
                  <div
                    key={box.id}
                    className="p-3.5 rounded-xl border border-white/10 bg-[#121622] flex items-center gap-3"
                  >
                    {/* Reorder & Box Number */}
                    <div className="flex flex-col items-center gap-1">
                      <button
                        onClick={() => handleMoveBox(index, -1)}
                        disabled={index === 0}
                        className="p-1 text-white/40 hover:text-[#F5D76E] disabled:opacity-20 cursor-pointer"
                        title="Pindah Atas"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        value={box.boxNumber}
                        onChange={(e) =>
                          handleUpdateBoxField(box.id, { boxNumber: Number(e.target.value) || 1 })
                        }
                        className="w-11 text-center py-1 rounded bg-black/60 border border-[#D4AF37]/40 font-cinzel font-bold text-sm text-[#F5D76E]"
                        title="Nomor Kotak"
                      />
                      <button
                        onClick={() => handleMoveBox(index, 1)}
                        disabled={index === state.boxes.length - 1}
                        className="p-1 text-white/40 hover:text-[#F5D76E] disabled:opacity-20 cursor-pointer"
                        title="Pindah Bawah"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Prize Image Preview / Upload */}
                    <label className="relative w-14 h-14 rounded-lg border border-white/15 bg-black/50 flex items-center justify-center overflow-hidden shrink-0 cursor-pointer hover:border-[#D4AF37]">
                      {box.prizeImage ? (
                        <img
                          src={box.prizeImage}
                          alt={box.prizeName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImagePlus className="w-5 h-5 text-white/35" />
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handlePrizeImageUpload(box.id, f);
                        }}
                      />
                    </label>

                    {/* Prize Name & Status */}
                    <div className="flex-1 min-w-0 space-y-2">
                      <input
                        type="text"
                        value={box.prizeName}
                        onChange={(e) => handleUpdateBoxField(box.id, { prizeName: e.target.value })}
                        placeholder="Nama Hadiah..."
                        className="w-full px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                      />
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(
                          [
                            {
                              val: 'available',
                              label: 'Available',
                              cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50',
                            },
                            {
                              val: 'try_again',
                              label: 'Try Again',
                              cls: 'bg-rose-500/20 text-rose-300 border-rose-500/50',
                            },
                            {
                              val: 'won',
                              label: 'Won',
                              cls: 'bg-amber-500/20 text-amber-300 border-amber-500/50',
                            },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.val}
                            onClick={() =>
                              handleUpdateBoxField(box.id, {
                                status: opt.val,
                                wasTryAgain: opt.val === 'try_again',
                              })
                            }
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wider border transition-all cursor-pointer ${
                              box.status === opt.val
                                ? opt.cls
                                : 'bg-black/30 text-white/40 border-white/10 hover:text-white/75'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                        {box.prizeImage && (
                          <button
                            onClick={() => handleUpdateBoxField(box.id, { prizeImage: undefined })}
                            className="ml-1 text-[11px] text-red-400 hover:underline cursor-pointer"
                          >
                            Hapus Foto
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Delete Box */}
                    <button
                      onClick={() => handleDeleteBox(box.id)}
                      className="p-2 text-white/40 hover:text-red-400 transition-colors cursor-pointer"
                      title="Hapus Kotak"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB B: MANAGE PARTICIPANTS */}
          {activeTab === 'participants' && (
            <div className="space-y-5">
              {/* Manual Add + CSV/Excel Import */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <form
                  onSubmit={handleAddParticipant}
                  className="p-4 rounded-xl border border-[#D4AF37]/30 bg-[#131722] space-y-3"
                >
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#F5D76E]">
                    Tambah Peserta Manual
                  </h3>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={newParticipantName}
                      onChange={(e) => setNewParticipantName(e.target.value)}
                      placeholder="Nama Peserta..."
                      className="flex-1 px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                    />
                    <input
                      type="text"
                      value={newParticipantDept}
                      onChange={(e) => setNewParticipantDept(e.target.value)}
                      placeholder="Meja / Divisi (opsional)"
                      className="sm:w-44 px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                    />
                    <button
                      type="submit"
                      className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-[#BF953F] to-[#D4AF37] text-[#0B0B0D] text-xs font-bold uppercase cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Tambah</span>
                    </button>
                  </div>
                </form>

                <div className="p-4 rounded-xl border border-[#D4AF37]/30 bg-[#131722] flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#F5D76E] mb-1">
                      Import Peserta (CSV / Excel)
                    </h3>
                    <p className="text-xs text-white/55">
                      Unggah file <code>.csv</code>, <code>.xlsx</code>, atau <code>.xls</code> dengan kolom{' '}
                      <strong>Nama</strong> dan opsional <strong>Meja/Divisi</strong>.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#D4AF37]/20 border border-[#D4AF37]/60 text-[#F5D76E] text-xs font-semibold hover:bg-[#D4AF37]/30 cursor-pointer">
                      <Upload className="w-4 h-4" />
                      <span>Pilih File CSV / Excel</span>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".csv,.xlsx,.xls"
                        className="hidden"
                        onChange={handleImportParticipants}
                      />
                    </label>

                    <button
                      onClick={() =>
                        onUpdateParticipants(
                          state.participants.map((p) => ({
                            ...p,
                            hasWon: false,
                            wonAt: undefined,
                            wonPrize: undefined,
                            wonBoxNumber: undefined,
                          }))
                        )
                      }
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 text-white/75 hover:border-[#D4AF37] text-xs cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Status Menang</span>
                    </button>

                    <button
                      onClick={() => onUpdateParticipants([])}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 text-xs cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus Semua</span>
                    </button>
                  </div>
                  {importStatus && <p className="text-xs text-emerald-300">{importStatus}</p>}
                </div>
              </div>

              {/* Participant Lists: Eligible vs Won */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Belum Menang */}
                <div className="rounded-xl border border-white/10 bg-[#121622] p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300 mb-3">
                    Peserta Belum Menang ({eligibleParticipants.length})
                  </h4>
                  <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                    {eligibleParticipants.length === 0 ? (
                      <p className="text-xs text-white/40 py-4 text-center">
                        Belum ada peserta yang tersedia.
                      </p>
                    ) : (
                      eligibleParticipants.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between px-3 py-2 rounded-lg bg-black/40 border border-white/5"
                        >
                          <div>
                            <span className="text-sm text-white font-medium">{p.name}</span>
                            {p.department && (
                              <span className="ml-2 text-xs text-[#F5D76E]/70">
                                ({p.department})
                              </span>
                            )}
                          </div>
                          <button
                            onClick={() =>
                              onUpdateParticipants(state.participants.filter((x) => x.id !== p.id))
                            }
                            className="text-white/35 hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Sudah Menang */}
                <div className="rounded-xl border border-white/10 bg-[#121622] p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-3">
                    Peserta Sudah Menang ({wonParticipants.length})
                  </h4>
                  <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                    {wonParticipants.length === 0 ? (
                      <p className="text-xs text-white/40 py-4 text-center">
                        Belum ada peserta yang menang.
                      </p>
                    ) : (
                      wonParticipants.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between px-3 py-2 rounded-lg bg-amber-500/5 border border-amber-500/20"
                        >
                          <div>
                            <span className="text-sm text-white font-medium">{p.name}</span>
                            <span className="block text-[11px] text-[#F5D76E]/80">
                              Menang: {p.wonPrize} (Box #{p.wonBoxNumber})
                            </span>
                          </div>
                          <button
                            onClick={() =>
                              onUpdateParticipants(
                                state.participants.map((x) =>
                                  x.id === p.id ? { ...x, hasWon: false } : x
                                )
                              )
                            }
                            className="text-[11px] text-white/50 hover:text-[#F5D76E] cursor-pointer"
                          >
                            Kembalikan
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB C: EVENT SETTINGS & SOUND */}
          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Event Identity & Draw Config */}
              <div className="p-5 rounded-xl border border-[#D4AF37]/30 bg-[#131722] space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#F5D76E]">
                  Pengaturan Acara & Undian
                </h3>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-white/60 mb-1">Nama Hotel / Venue</label>
                    <input
                      type="text"
                      value={state.settings.eventName}
                      onChange={(e) =>
                        onUpdateSettings({ ...state.settings, eventName: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-sm text-white"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label className="block text-xs text-white/60 mb-1">Judul Utama</label>
                      <input
                        type="text"
                        value={state.settings.eventTitle}
                        onChange={(e) =>
                          onUpdateSettings({ ...state.settings, eventTitle: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-white/60 mb-1">Tahun</label>
                      <input
                        type="text"
                        value={state.settings.eventYear}
                        onChange={(e) =>
                          onUpdateSettings({ ...state.settings, eventYear: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-sm text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-white/60 mb-1">Subtitle Acara</label>
                    <input
                      type="text"
                      value={state.settings.eventSubtitle}
                      onChange={(e) =>
                        onUpdateSettings({ ...state.settings, eventSubtitle: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-sm text-white"
                    />
                  </div>

                  {/* Draw Mode */}
                  <div>
                    <label className="block text-xs text-white/60 mb-1.5">Mode Undian</label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        {
                          value: 'prize' as DrawMode,
                          title: 'MODE 1: Prize Draw',
                          desc: 'Mengundi kotak hadiah secara acak',
                        },
                        {
                          value: 'participant' as DrawMode,
                          title: 'MODE 2: Participant Draw',
                          desc: 'Mengundi kotak hadiah + nama peserta',
                        },
                      ].map((m) => (
                        <button
                          key={m.value}
                          onClick={() =>
                            onUpdateSettings({ ...state.settings, drawMode: m.value })
                          }
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            state.settings.drawMode === m.value
                              ? 'border-[#F5D76E] bg-[#D4AF37]/15'
                              : 'border-white/10 bg-black/30 hover:border-white/30'
                          }`}
                        >
                          <div className="text-xs font-bold text-[#F5D76E]">{m.title}</div>
                          <div className="text-[11px] text-white/55 mt-0.5">{m.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Shuffle Duration */}
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-white/60">Durasi Shuffle Lucky Box</span>
                      <span className="text-[#F5D76E] font-bold">
                        {state.settings.shuffleDuration} Detik
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={15}
                      step={1}
                      value={state.settings.shuffleDuration}
                      onChange={(e) =>
                        onUpdateSettings({
                          ...state.settings,
                          shuffleDuration: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[#D4AF37]"
                    />
                  </div>

                  {/* Lucky Wheel Duration (up to 60s) */}
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-white/60">Durasi Putaran Lucky Wheel (Grand Prize)</span>
                      <span className="text-[#F5D76E] font-bold">
                        {state.settings.wheelDuration || 15} Detik
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={60}
                      step={5}
                      value={state.settings.wheelDuration || 15}
                      onChange={(e) =>
                        onUpdateSettings({
                          ...state.settings,
                          wheelDuration: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[#D4AF37]"
                    />
                  </div>

                  {/* Slot Machine Duration (up to 60s) */}
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-white/60">Durasi Putaran Slot Machine (Grand Prize)</span>
                      <span className="text-[#F5D76E] font-bold">
                        {state.settings.slotDuration || 20} Detik
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={60}
                      step={5}
                      value={state.settings.slotDuration || 20}
                      onChange={(e) =>
                        onUpdateSettings({
                          ...state.settings,
                          slotDuration: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[#D4AF37]"
                    />
                  </div>

                  {/* Hotel Logo Upload */}
                  <div>
                    <label className="block text-xs text-white/60 mb-1.5">Logo Hotel</label>
                    <div className="flex items-center gap-3">
                      <div className="h-12 px-3 rounded-lg bg-black/60 border border-white/15 flex items-center justify-center">
                        <img
                          src={state.settings.logoUrl || '/aston-logo.png'}
                          alt="Logo Preview"
                          className="h-9 w-auto object-contain"
                        />
                      </div>
                      <label className="px-3 py-2 rounded-lg bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#F5D76E] text-xs font-semibold cursor-pointer">
                        Ganti Logo
                        <input
                          ref={logoInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleLogoUpload(f);
                          }}
                        />
                      </label>
                      <button
                        onClick={() =>
                          onUpdateSettings({
                            ...state.settings,
                            logoUrl: DEFAULT_SETTINGS.logoUrl,
                          })
                        }
                        className="px-3 py-2 rounded-lg border border-white/15 text-xs text-white/65 hover:text-white cursor-pointer"
                      >
                        Default Aston
                      </button>
                    </div>
                  </div>

                  {/* Lucky Wheel Separate Entries */}
                  <div className="pt-3 border-t border-white/10">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-[#F5D76E]">
                        Data Lucky Wheel (1 per baris atau pisah koma)
                      </label>
                      <span className="text-[11px] text-white/55">
                        {
                          state.settings.wheelItemsText
                            .split(/[\n,]+/)
                            .map((s) => s.trim())
                            .filter(Boolean).length
                        }{' '}
                        item
                      </span>
                    </div>
                    <textarea
                      rows={4}
                      value={state.settings.wheelItemsText}
                      onChange={(e) => {
                        onUpdateSettings({
                          ...state.settings,
                          wheelItemsText: e.target.value,
                        });
                        onResetWheelWon();
                      }}
                      placeholder="Masukkan 1 entri per baris atau pisahkan dengan koma..."
                      className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                    />
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="text-[11px] text-white/45">
                        Terpisah dari data Lucky Box. Sudah terundi: {state.wheelWonIndices.length}
                      </span>
                      {state.wheelWonIndices.length > 0 && (
                        <button
                          onClick={onResetWheelWon}
                          className="text-[11px] text-[#F5D76E] hover:underline cursor-pointer"
                        >
                          Reset Item Lucky Wheel
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Slot Machine Separate Entries */}
                  <div className="pt-3 border-t border-white/10">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-[#F5D76E]">
                        Data Slot Machine (1 per baris atau pisah koma)
                      </label>
                      <span className="text-[11px] text-white/55">
                        {
                          state.settings.slotItemsText
                            .split(/[\n,]+/)
                            .map((s) => s.trim())
                            .filter(Boolean).length
                        }{' '}
                        item
                      </span>
                    </div>
                    <textarea
                      rows={4}
                      value={state.settings.slotItemsText}
                      onChange={(e) => {
                        onUpdateSettings({
                          ...state.settings,
                          slotItemsText: e.target.value,
                        });
                        onResetSlotWon();
                      }}
                      placeholder="Masukkan nomor undian / kode kupon / nomor meja..."
                      className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                    />
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="text-[11px] text-white/45">
                        Sudah keluar: {state.slotWonIndices.length}
                      </span>
                      {state.slotWonIndices.length > 0 && (
                        <button
                          onClick={onResetSlotWon}
                          className="text-[11px] text-[#F5D76E] hover:underline cursor-pointer"
                        >
                          Reset Item Slot Machine
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Sound & Custom Audio Controls */}
              <div className="p-5 rounded-xl border border-[#D4AF37]/30 bg-[#131722] space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#F5D76E] flex items-center gap-2">
                  <Volume2 className="w-4 h-4" />
                  <span>Pengaturan Audio & Sound Effect</span>
                </h3>

                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-white/60">Master Volume</span>
                      <span className="text-[#F5D76E] font-bold">
                        {Math.round(state.sound.volume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={state.sound.volume}
                      onChange={(e) =>
                        onUpdateSound({ ...state.sound, volume: Number(e.target.value) })
                      }
                      className="w-full accent-[#D4AF37]"
                    />
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() =>
                        onUpdateSound({ ...state.sound, sfxEnabled: !state.sound.sfxEnabled })
                      }
                      className={`px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                        state.sound.sfxEnabled
                          ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#F5D76E]'
                          : 'border-white/15 text-white/50'
                      }`}
                    >
                      Sound Effects: {state.sound.sfxEnabled ? 'ON' : 'OFF'}
                    </button>

                    <button
                      onClick={() =>
                        onUpdateSound({ ...state.sound, bgmEnabled: !state.sound.bgmEnabled })
                      }
                      className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                        state.sound.bgmEnabled
                          ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#F5D76E]'
                          : 'border-white/15 text-white/50'
                      }`}
                    >
                      <Music className="w-3.5 h-3.5" />
                      <span>Background Music: {state.sound.bgmEnabled ? 'ON' : 'OFF'}</span>
                    </button>
                  </div>

                  {/* Custom Audio Upload per slot */}
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <p className="text-[11px] text-white/50">
                      Secara default sistem menggunakan audio synth bebas hak cipta (100% offline). Anda dapat mengganti masing-masing efek suara dengan file audio lokal (MP3/WAV):
                    </p>
                    {SOUND_LABELS.map(({ key, label }) => {
                      const hasCustom = Boolean(state.sound.customAudio[key]);
                      return (
                        <div
                          key={key}
                          className="flex items-center justify-between px-3 py-2 rounded-lg bg-black/40 border border-white/10"
                        >
                          <span className="text-xs text-white/80">{label}</span>
                          <div className="flex items-center gap-2">
                            <label className="px-2.5 py-1 rounded bg-[#D4AF37]/20 text-[#F5D76E] text-[11px] font-semibold cursor-pointer hover:bg-[#D4AF37]/30">
                              {hasCustom ? 'Ganti File' : 'Upload Audio'}
                              <input
                                type="file"
                                accept="audio/*"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) handleCustomAudioUpload(key, f);
                                }}
                              />
                            </label>
                            {hasCustom && (
                              <button
                                onClick={() => {
                                  const nextCustom = { ...state.sound.customAudio };
                                  delete nextCustom[key];
                                  onUpdateSound({ ...state.sound, customAudio: nextCustom });
                                }}
                                className="text-[11px] text-red-400 hover:underline cursor-pointer"
                              >
                                Default
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB D: HISTORY */}
          {activeTab === 'history' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#F5D76E]">
                  Riwayat Undian ({state.history.length})
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => exportHistoryToCSV(state.history, state.settings.eventYear)}
                    disabled={state.history.length === 0}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#F5D76E] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export CSV</span>
                  </button>
                  <button
                    onClick={() => exportHistoryToExcel(state.history, state.settings.eventYear)}
                    disabled={state.history.length === 0}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-r from-[#BF953F] to-[#D4AF37] text-[#0B0B0D] text-xs font-bold disabled:opacity-40 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Export Excel (.xlsx)</span>
                  </button>
                  <button
                    onClick={onClearHistory}
                    disabled={state.history.length === 0}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-500/30 text-red-400 text-xs disabled:opacity-40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Bersihkan</span>
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#121622] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-black/50 text-[#F5D76E] uppercase text-[11px] tracking-wider">
                      <tr>
                        <th className="px-4 py-3">No</th>
                        <th className="px-4 py-3">Waktu</th>
                        <th className="px-4 py-3">Kotak</th>
                        <th className="px-4 py-3">Hadiah</th>
                        <th className="px-4 py-3">Pemenang</th>
                        <th className="px-4 py-3">Mode</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {state.history.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-white/40">
                            Belum ada riwayat undian.
                          </td>
                        </tr>
                      ) : (
                        state.history.map((item, idx) => (
                          <tr key={item.id} className="hover:bg-white/5">
                            <td className="px-4 py-3 text-white/50">{idx + 1}</td>
                            <td className="px-4 py-3 text-white/75">
                              {new Date(item.timestamp).toLocaleString('id-ID')}
                            </td>
                            <td className="px-4 py-3 font-cinzel font-bold text-[#F5D76E]">
                              Box #{item.boxNumber}
                            </td>
                            <td className="px-4 py-3 text-white font-medium">{item.prizeName}</td>
                            <td className="px-4 py-3 text-emerald-300 font-medium">
                              {item.winnerName || '-'}
                            </td>
                            <td className="px-4 py-3 text-white/55 capitalize">{item.drawMode}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};
