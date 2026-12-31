import type { AppState, EventSettings, LuckyBox, Participant, SoundConfig } from '../types';

const STORAGE_KEY = 'aghcc_gatsby_lucky_box_v1';

export const DEFAULT_PRIZES = [
  'Smart Watch',
  'Xiaomi Tablet',
  'Sepeda Gunung',
  'Logam Mulia Emas',
  'Voucher Stay Executive',
  'Grand Prize TV 55"',
  'Bluetooth Speaker',
  'Air Fryer Luxury',
  'Coffee Maker',
  'Voucher Dinner Gala',
  'Powerbank Premium',
  'Earbuds Wireless',
];

export const createDefaultBoxes = (count = 12): LuckyBox[] => {
  return Array.from({ length: count }, (_, idx) => ({
    id: `box-${Date.now()}-${idx + 1}`,
    boxNumber: idx + 1,
    prizeName: DEFAULT_PRIZES[idx % DEFAULT_PRIZES.length] + (idx >= DEFAULT_PRIZES.length ? ` #${idx + 1}` : ''),
    status: 'available',
  }));
};

export const DEFAULT_PARTICIPANTS: Participant[] = [
  { id: 'p-1', name: 'Budi Santoso', department: 'Meja VIP 1', hasWon: false },
  { id: 'p-2', name: 'Siti Rahmawati', department: 'Meja VIP 2', hasWon: false },
  { id: 'p-3', name: 'Andi Wijaya', department: 'Meja Gold 3', hasWon: false },
  { id: 'p-4', name: 'Dewi Lestari', department: 'Meja Gold 4', hasWon: false },
  { id: 'p-5', name: 'Rizky Pratama', department: 'Meja Silver 5', hasWon: false },
  { id: 'p-6', name: 'Nadia Putri', department: 'Meja Silver 6', hasWon: false },
  { id: 'p-7', name: 'Hendra Kusuma', department: 'Meja Platinum 1', hasWon: false },
  { id: 'p-8', name: 'Maya Sari', department: 'Meja Platinum 2', hasWon: false },
];

export const DEFAULT_SETTINGS: EventSettings = {
  eventName: 'Aston Gorontalo Hotel & Convention Center',
  eventTitle: 'THE GREAT GATSBY',
  eventSubtitle: 'NEW YEAR CELEBRATION',
  eventYear: '2027',
  logoUrl: '/aston-logo.png',
  shuffleDuration: 7,
  wheelDuration: 15,
  slotDuration: 20,
  drawMode: 'prize',
  wheelItemsText: [
    'Voucher Stay Executive',
    'Dinner Romantic 2 Pax',
    'Smart Watch',
    'Logam Mulia Emas',
    'Bluetooth Speaker',
    'Coffee Maker',
    'Powerbank Premium',
    'Surprise Gift',
  ].join('\n'),
  slotItemsText: [
    'GD-27-001',
    'GD-27-002',
    'GD-27-003',
    'GD-27-004',
    'GD-27-005',
    'GD-27-006',
    'GD-27-007',
    'GD-27-008',
    'GD-27-009',
    'GD-27-010',
  ].join('\n'),
};

export const DEFAULT_SOUND: SoundConfig = {
  muted: false,
  volume: 0.75,
  bgmEnabled: false,
  sfxEnabled: true,
  customAudio: {},
};

export const getDefaultState = (): AppState => ({
  boxes: createDefaultBoxes(12),
  participants: DEFAULT_PARTICIPANTS,
  history: [],
  settings: DEFAULT_SETTINGS,
  sound: DEFAULT_SOUND,
  wheelWonIndices: [],
  slotWonIndices: [],
});

export const loadAppState = (): AppState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      boxes: Array.isArray(parsed.boxes) && parsed.boxes.length > 0 ? parsed.boxes : createDefaultBoxes(12),
      participants: Array.isArray(parsed.participants) ? parsed.participants : DEFAULT_PARTICIPANTS,
      history: Array.isArray(parsed.history) ? parsed.history : [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      sound: { ...DEFAULT_SOUND, ...(parsed.sound || {}) },
      wheelWonIndices: Array.isArray(parsed.wheelWonIndices) ? parsed.wheelWonIndices : [],
      slotWonIndices: Array.isArray(parsed.slotWonIndices) ? parsed.slotWonIndices : [],
    };
  } catch (err) {
    console.warn('Failed to load state from LocalStorage, using defaults:', err);
    return getDefaultState();
  }
};

export const saveAppState = (state: AppState): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Failed to save state to LocalStorage (storage might be full):', err);
  }
};
