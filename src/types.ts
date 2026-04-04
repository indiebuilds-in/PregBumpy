export type Screen = 'onboarding' | 'dashboard' | 'track' | 'ai' | 'calendar' | 'profile' | 'baby' | 'welcome';

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  dueDate: string;
  currentWeek: number;
  photoURL?: string;
  role?: 'admin' | 'user';
  createdAt: any;
  completedMilestones?: number[];
  // Point 12 fields
  age?: number;
  bloodGroup?: string;
  doctorName?: string;
  hospitalName?: string;
  emergencyContact?: string;
  pregnancyType?: string;
  conditions?: string;
}

export interface SymptomLog {
  id: string;
  uid: string;
  name: string;
  severity: 'low' | 'medium' | 'high';
  timestamp: any;
  notes?: string;
}

export interface HealthLog {
  id: string;
  uid: string;
  type: 'weight' | 'bp' | 'heartbeat' | 'urine' | 'other';
  value: string; // Store as string to handle "120/80" or "72.4"
  unit: string;
  timestamp: any;
  notes?: string;
}

export interface Appointment {
  id: string;
  uid: string;
  title: string;
  date: any;
  time?: string;
  location?: string;
  type: 'checkup' | 'ultrasound' | 'lab' | 'other';
  notes?: string;
  completed: boolean;
}

export interface MoodLog {
  id: string;
  uid: string;
  mood: number;
  timestamp: any;
}

export interface Goal {
  id: string;
  uid: string;
  week: number;
  text: string;
  completed: boolean;
  isSuggested: boolean;
  createdAt: any;
  type?: 'daily' | 'once';
  dailyProgress?: boolean[]; // Array of 7 booleans [Sun, Mon, Tue, Wed, Thu, Fri, Sat]
}

export interface CustomMilestone {
  id: string;
  uid: string;
  week: number;
  title: string;
  description: string;
  completed: boolean;
  createdAt: any;
}
