export type BoxStatus = 'available' | 'won' | 'try_again';

export type DrawMode = 'prize' | 'participant';

export type DrawStage = 'idle' | 'shuffling' | 'selected' | 'opening' | 'winner';

export interface LuckyBox {
  id: string;
  boxNumber: number;
  prizeName: string;
  prizeImage?: string; // base64 or URL
  status: BoxStatus;
  wasTryAgain?: boolean;
}

export interface Participant {
  id: string;
  name: string;
  department?: string; // optional extra info e.g. table / ticket number
  hasWon: boolean;
  wonAt?: string;
  wonPrize?: string;
  wonBoxNumber?: number;
}

export interface DrawHistoryItem {
  id: string;
  timestamp: string;
  boxNumber: number;
  prizeName: string;
  prizeImage?: string;
  winnerName?: string;
  drawMode: DrawMode;
}

export type SoundKey = 'bgm' | 'shuffle' | 'selected' | 'opening' | 'winner' | 'confetti' | 'tryAgain';

export interface SoundConfig {
  muted: boolean;
  volume: number; // 0 to 1
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  customAudio: Partial<Record<SoundKey, string>>; // base64 data URLs
}

export interface EventSettings {
  eventName: string;
  eventTitle: string;
  eventSubtitle: string;
  eventYear: string;
  logoUrl: string;
  shuffleDuration: number; // 5 to 15 seconds (Lucky Box)
  wheelDuration: number; // 5 to 60 seconds (Lucky Wheel)
  slotDuration: number; // 5 to 60 seconds (Slot Machine)
  drawMode: DrawMode;
  wheelItemsText: string; // Comma or newline-separated items for Lucky Wheel
  slotItemsText: string; // Comma or newline-separated items for Slot Machine
}

export interface AppState {
  boxes: LuckyBox[];
  participants: Participant[];
  history: DrawHistoryItem[];
  settings: EventSettings;
  sound: SoundConfig;
  wheelWonIndices: number[];
  slotWonIndices: number[];
}
