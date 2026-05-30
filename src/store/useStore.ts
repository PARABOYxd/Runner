import { create } from 'zustand';

export interface LeaderboardEntry {
  name: string;
  score: number;
  title: string;
  badge: string;
}

export interface DistrictData {
  id: string;
  name: string;
  coords: [number, number];
  energy: number;
  runners: number;
  rank: number;
  leaderboard: LeaderboardEntry[];
}

export interface NotificationItem {
  id: string;
  text: string;
  icon: string;
}

interface AppState {
  currentDistrictId: string;
  districts: Record<string, DistrictData>;
  momentumScore: number;
  streakCount: number;
  notifications: NotificationItem[];
  isSimulating: boolean;
  showRewardOverlay: boolean;
  rewardXp: number;
  rewardStreak: number;
  rewardRank: string;
  soundEnabled: boolean;
  highEnergy: boolean;
  
  setDistrict: (id: string) => void;
  addNotification: (text: string, icon: string) => void;
  removeNotification: (id: string) => void;
  startSimulation: () => void;
  endSimulation: (distanceKm: number) => void;
  closeRewardOverlay: () => void;
  toggleSound: () => void;
  toggleHighEnergy: () => void;
  incrementStats: (xp: number) => void;
}

export const useStore = create<AppState>((set) => ({
  currentDistrictId: 'marine-drive',
  momentumScore: 342,
  streakCount: 12,
  notifications: [
    { id: '1', text: "Your area gained +18 momentum", icon: "⚡" },
    { id: '2', text: "You reached Rank #2 nearby", icon: "🏆" }
  ],
  isSimulating: false,
  showRewardOverlay: false,
  rewardXp: 0,
  rewardStreak: 12,
  rewardRank: '#4',
  soundEnabled: true,
  highEnergy: false,

  districts: {
    'marine-drive': {
      id: 'marine-drive',
      name: 'Marine Drive',
      coords: [18.9438, 72.8228],
      energy: 94.8,
      runners: 142,
      rank: 4,
      leaderboard: [
        { name: 'Aryan', score: 14.2, title: 'Momentum Legend', badge: 'A' },
        { name: 'Neha', score: 11.6, title: 'Consistent Elite', badge: 'N' },
        { name: 'Kabir', score: 10.1, title: 'Active Member', badge: 'K' }
      ]
    },
    'bandra': {
      id: 'bandra',
      name: 'Bandra',
      coords: [19.0544, 72.8402],
      energy: 81.2,
      runners: 98,
      rank: 12,
      leaderboard: [
        { name: 'Vikram', score: 16.5, title: 'Bandra Beacon', badge: 'V' },
        { name: 'Riya', score: 12.3, title: 'Avenue Runner', badge: 'R' },
        { name: 'Sam', score: 8.8, title: 'Active Sprinter', badge: 'S' }
      ]
    },
    'shivaji-park': {
      id: 'shivaji-park',
      name: 'Shivaji Park',
      coords: [19.0269, 72.8378],
      energy: 74.5,
      runners: 64,
      rank: 9,
      leaderboard: [
        { name: 'Dev', score: 15.1, title: 'Park Sentinel', badge: 'D' },
        { name: 'Anjali', score: 11.2, title: 'Regular Loop', badge: 'A' },
        { name: 'Rohan', score: 9.4, title: 'Pacer', badge: 'R' }
      ]
    },
    'powai': {
      id: 'powai',
      name: 'Powai',
      coords: [19.1176, 72.9060],
      energy: 62.1,
      runners: 57,
      rank: 21,
      leaderboard: [
        { name: 'Ishaan', score: 12.4, title: 'Lake Runner', badge: 'I' },
        { name: 'Meera', score: 10.9, title: 'Tech Pacer', badge: 'M' },
        { name: 'Kunwar', score: 7.5, title: 'Consistency Node', badge: 'K' }
      ]
    },
    'andheri': {
      id: 'andheri',
      name: 'Andheri',
      coords: [19.1136, 72.8697],
      energy: 59.8,
      runners: 110,
      rank: 15,
      leaderboard: [
        { name: 'Zoya', score: 18.2, title: 'Grid Champion', badge: 'Z' },
        { name: 'Manish', score: 13.5, title: 'Metro Pacer', badge: 'M' },
        { name: 'Preeti', score: 9.9, title: 'Elite Cruiser', badge: 'P' }
      ]
    }
  },

  setDistrict: (id) => set({ currentDistrictId: id }),
  
  addNotification: (text, icon) => set((state) => {
    const id = Math.random().toString(36).substring(7);
    return {
      notifications: [...state.notifications, { id, text, icon }]
    };
  }),

  removeNotification: (id) => set((state) => ({
    notifications: state.notifications.filter(n => n.id !== id)
  })),

  startSimulation: () => set({ isSimulating: true }),

  endSimulation: (distanceKm) => set((state) => {
    const xpGain = Math.round(distanceKm * 35);
    const newStreak = state.streakCount + 1;
    const newXP = state.momentumScore + xpGain;
    
    // Dynamically slightly boost target district values
    const districtId = state.currentDistrictId;
    const updatedDistricts = { ...state.districts };
    if (updatedDistricts[districtId]) {
      updatedDistricts[districtId].energy = Math.min(100, updatedDistricts[districtId].energy + 1.5);
      updatedDistricts[districtId].runners += 1;
    }

    return {
      momentumScore: newXP,
      streakCount: newStreak,
      isSimulating: false,
      showRewardOverlay: true,
      rewardXp: xpGain,
      rewardStreak: newStreak,
      rewardRank: `#${Math.max(1, (updatedDistricts[districtId]?.rank || 4) - 1)}`,
      districts: updatedDistricts
    };
  }),

  closeRewardOverlay: () => set({ showRewardOverlay: false }),

  toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),

  toggleHighEnergy: () => set((state) => ({ highEnergy: !state.highEnergy })),

  incrementStats: (xp) => set((state) => ({ momentumScore: state.momentumScore + xp }))
}));
