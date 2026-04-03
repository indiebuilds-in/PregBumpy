export type Screen = 'onboarding' | 'dashboard' | 'track' | 'ai' | 'calendar' | 'profile';

export interface UserProfile {
  uid: string;
  displayName: string;
  dueDate: string;
  currentWeek: number;
  photoURL?: string;
  role?: 'admin' | 'user';
  createdAt: any;
}

export interface SymptomLog {
  id: string;
  uid: string;
  name: string;
  severity: 'low' | 'medium' | 'high';
  timestamp: any;
  notes?: string;
}

export interface WeightLog {
  id: string;
  uid: string;
  weight: number;
  date: string;
}

export interface Appointment {
  id: string;
  uid: string;
  title: string;
  date: any;
  location?: string;
  type: 'checkup' | 'ultrasound' | 'lab' | 'other';
  notes?: string;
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
  text: string;
  completed: boolean;
  createdAt: any;
}
