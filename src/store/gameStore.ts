import { create } from 'zustand';

export type GameMode = 'menu' | 'playing' | 'paused' | 'inventory' | 'dead' | 'stock_market' | 'paper_reader' | 'achievements' | 'tutorial' | 'villager_chat';

export interface ChatMessage {
  role: 'user' | 'villager';
  text: string;
}

export interface VillagerChatState {
  isOpen: boolean;
  villagerId: string | null;
  item: string;
  price: number;
  status: 'negotiating' | 'agreed' | 'refused';
  history: ChatMessage[];
}

export interface InventoryItem {
  id: number;
  count: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt?: number;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_blood', title: 'First Blood', description: 'Kill your first animal.', icon: '🗡️' },
  { id: 'rare_hunter', title: 'Rare Hunter', description: 'Kill a rare colored animal.', icon: '✨' },
  { id: 'miner', title: 'Miner', description: 'Mine your first block.', icon: '⛏️' },
  { id: 'builder', title: 'Builder', description: 'Place your first block.', icon: '🧱' },
  { id: 'rich', title: 'Getting Rich', description: 'Accumulate 10,000 Emeralds.', icon: '💰' },
  { id: 'trader', title: 'Wall Street', description: 'Make your first stock trade.', icon: '📈' },
  { id: 'diamond_hands', title: 'Diamond Hands', description: 'Hold a stock for more than 20 minutes.', icon: '💎🙌' },
  { id: 'diversified_profit', title: 'Diversified Profit', description: 'Make a profit on 5 different stocks.', icon: '💸' },
  { id: 'quant_trader', title: 'Quant Trader', description: 'Purchase the AI Auto Trading license.', icon: '🤖' },
];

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
  addToInventory: (item: InventoryItem) => boolean;
  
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

  achievements: Achievement[];
  unlockAchievement: (id: string) => void;
  recentAchievement: Achievement | null;
  clearRecentAchievement: () => void;

  hasSeenTutorial: boolean;
  completeTutorial: () => void;

  villagerChat: VillagerChatState;
  openVillagerChat: (villagerId: string, item: string, price: number, hasSoldItem?: boolean) => void;
  closeVillagerChat: () => void;
  addChatMessage: (message: ChatMessage) => void;
  updateVillagerChatStatus: (price: number, status: 'negotiating' | 'agreed' | 'refused') => void;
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
  addToInventory: (item) => {
    let success = false;
    set((state) => {
      const newInv = [...state.inventory];
      // Try to stack
      for (let i = 0; i < newInv.length; i++) {
        if (newInv[i] && newInv[i]!.id === item.id) {
          newInv[i]!.count += item.count;
          success = true;
          return { inventory: newInv };
        }
      }
      // Try to find empty slot
      for (let i = 0; i < newInv.length; i++) {
        if (!newInv[i]) {
          newInv[i] = item;
          success = true;
          return { inventory: newInv };
        }
      }
      return state;
    });
    return success;
  },
  
  debug: { fps: 0, x: 0, y: 0, z: 0, chunks: 0, facing: 'N' },
  setDebug: (debug) => set((state) => ({ debug: { ...state.debug, ...debug } })),
  showDebug: false,
  toggleDebug: () => set((state) => ({ showDebug: !state.showDebug })),

  balance: 0,
  addBalance: (amount) => set((state) => {
    const newBalance = state.balance + amount;
    if (newBalance >= 10000) {
      // We can't call unlockAchievement directly here easily without getting the state again,
      // but we can just let the component handle it or do it here by returning the updated achievements too.
      // Actually, we can just call the store's unlockAchievement after setting the state.
      setTimeout(() => useGameStore.getState().unlockAchievement('rich'), 0);
    }
    return { balance: newBalance };
  }),

  readingTime: 0,
  incrementReadingTime: () => set((state) => ({ readingTime: state.readingTime + 1 })),
  isBannedFromResearch: false,
  banFromResearch: () => set({ isBannedFromResearch: true, readingTime: 0 }),
  unbanFromResearch: () => set({ isBannedFromResearch: false, readingTime: 3600 }), // Set readingTime to 3600 so they have 1 hour left (limit is 7200)

  achievements: ACHIEVEMENTS.map(a => ({ ...a })),
  unlockAchievement: (id) => set((state) => {
    const achievementIndex = state.achievements.findIndex(a => a.id === id);
    if (achievementIndex === -1 || state.achievements[achievementIndex].unlockedAt) {
      return state; // Already unlocked or not found
    }
    const newAchievements = [...state.achievements];
    newAchievements[achievementIndex] = {
      ...newAchievements[achievementIndex],
      unlockedAt: Date.now()
    };
    return {
      achievements: newAchievements,
      recentAchievement: newAchievements[achievementIndex]
    };
  }),
  recentAchievement: null,
  clearRecentAchievement: () => set({ recentAchievement: null }),

  hasSeenTutorial: localStorage.getItem('hasSeenTutorial') === 'true',
  completeTutorial: () => {
    localStorage.setItem('hasSeenTutorial', 'true');
    set({ hasSeenTutorial: true, mode: 'playing' });
    document.querySelector('canvas')?.requestPointerLock();
  },

  villagerChat: {
    isOpen: false,
    villagerId: null,
    item: '',
    price: 0,
    status: 'negotiating',
    history: []
  },
  openVillagerChat: (villagerId, item, price, hasSoldItem) => set({
    mode: 'villager_chat',
    villagerChat: {
      isOpen: true,
      villagerId,
      item,
      price,
      status: hasSoldItem ? 'refused' : 'negotiating',
      history: hasSoldItem 
        ? [{ role: 'villager', text: `I have nothing left to sell to you.` }]
        : [{ role: 'villager', text: `Hello traveler. I have a fine ${item} for sale. It will cost you ${price} Emeralds. What do you say?` }]
    }
  }),
  closeVillagerChat: () => set((state) => ({
    mode: 'paused',
    villagerChat: { ...state.villagerChat, isOpen: false }
  })),
  addChatMessage: (message) => set((state) => ({
    villagerChat: {
      ...state.villagerChat,
      history: [...state.villagerChat.history, message]
    }
  })),
  updateVillagerChatStatus: (price, status) => set((state) => ({
    villagerChat: {
      ...state.villagerChat,
      price,
      status
    }
  }))
}));
