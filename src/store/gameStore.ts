import { create } from 'zustand';

export type GameMode = 'menu' | 'playing' | 'paused' | 'inventory' | 'dead' | 'stock_market' | 'paper_reader';

export interface InventoryItem {
  id: number;
  count: number;
}

interface GameState {
  mode: GameMode;
  setMode: (mode: GameMode) => void;
  
  health: number;
  maxHealth: number;
  setHealth: (h: number) => void;
  
  hunger: number;
  maxHunger: number;
  setHunger: (h: number) => void;
  
  sanity: number;
  maxSanity: number;
  setSanity: (s: number) => void;
  
  inventory: (InventoryItem | null)[];
  hotbarIndex: number;
  setHotbarIndex: (index: number) => void;
  updateInventory: (index: number, item: InventoryItem | null) => void;
  
  debug: {
    fps: number;
    x: number;
    y: number;
    z: number;
    chunks: number;
    facing: string;
  };
  setDebug: (debug: Partial<GameState['debug']>) => void;
  showDebug: boolean;
  toggleDebug: () => void;

  balance: number;
  addBalance: (amount: number) => void;

  readingTime: number;
  incrementReadingTime: () => void;
  isBannedFromResearch: boolean;
  banFromResearch: () => void;
  unbanFromResearch: () => void;
}

export const useGameStore = create<GameState>((set) => ({
  mode: 'menu',
  setMode: (mode) => set({ mode }),
  
  health: 20, // 10 hearts
  maxHealth: 20,
  setHealth: (health) => set({ health: Math.max(0, Math.min(health, 20)) }),
  
  hunger: 20, // 10 shanks
  maxHunger: 20,
  setHunger: (hunger) => set({ hunger: Math.max(0, Math.min(hunger, 20)) }),
  
  sanity: 100, // 100% sanity
  maxSanity: 100,
  setSanity: (sanity) => set({ sanity: Math.max(0, Math.min(sanity, 100)) }),
  
  inventory: Array(36).fill(null), // 9 hotbar + 27 main
  hotbarIndex: 0,
  setHotbarIndex: (index) => set({ hotbarIndex: index }),
  updateInventory: (index, item) => set((state) => {
    const newInv = [...state.inventory];
    newInv[index] = item;
    return { inventory: newInv };
  }),
  
  debug: { fps: 0, x: 0, y: 0, z: 0, chunks: 0, facing: 'N' },
  setDebug: (debug) => set((state) => ({ debug: { ...state.debug, ...debug } })),
  showDebug: false,
  toggleDebug: () => set((state) => ({ showDebug: !state.showDebug })),

  balance: 0,
  addBalance: (amount) => set((state) => ({ balance: state.balance + amount })),

  readingTime: 0,
  incrementReadingTime: () => set((state) => ({ readingTime: state.readingTime + 1 })),
  isBannedFromResearch: false,
  banFromResearch: () => set({ isBannedFromResearch: true, readingTime: 0 }),
  unbanFromResearch: () => set({ isBannedFromResearch: false, readingTime: 3600 }), // Set readingTime to 3600 so they have 1 hour left (limit is 7200)
}));
