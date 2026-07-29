export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  email: string;
  role: 'user' | 'admin';
}

export interface Campaign {
  id: string;
  name: string;
  description: string;
  masterId: string;
  era: string;
  inviteCode: string;
  invitePassword?: string;
  members: { uid: string; role: 'master' | 'player' }[];
  createdAt: number;
  archived?: boolean;
}

export interface Virtue {
  id: string;
  name: string;
  description: string;
  cost: number;
  isExtraordinary: boolean;
}

export interface Defect {
  id: string;
  name: string;
  description: string;
  refund: number; // Positive number representing returned XP
  isExtraordinary: boolean;
}

export interface Aptitude {
  id: string;
  name: string;
  attributeBase: 'vig' | 'agi' | 'int' | 'per'; // per represents Percepção which is based on Inteligência or custom
}

export interface Character {
  id: string;
  userId: string;
  campaignId?: string;
  name: string;
  concept: string;
  xpTotal: number; // Starting total (e.g. 30, 45, 60...)
  xpAvailable: number; // Remaining
  attributes: {
    vig: number;
    agi: number;
    int: number;
  };
  pvComprado: number; // Extra PV purchased (-3 to +3)
  percepcaoComprado: number; // Extra Percepção purchased (-2 to +2)
  forcaVontadeComprado: number; // Extra Força de Vontade purchased (-2 to +2)
  virtues: { id: string; name: string; cost: number }[];
  defects: { id: string; name: string; refund: number }[];
  skills: { id: string; name: string; level: number; specialty: string; attributeBase: string }[];
  equipment: { name: string; type: string; cost: number; weight: number; stats: string }[];
  money: number;
  notes: string;
  avatarUrl?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Message {
  id: string;
  campaignId: string;
  userId: string;
  userName: string;
  userPhoto?: string;
  type: 'text' | 'dice' | 'file' | 'oracle';
  content: string;
  diceData?: {
    formula: string;
    rolls: number[];
    total: number;
    modifier: number;
    success?: boolean;
    target?: number;
  };
  fileURL?: string;
  timestamp: number;
}
