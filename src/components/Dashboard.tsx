import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Activity, Calendar as CalendarIcon, MessageCircle, ChevronRight, Loader2, CheckCircle2, Circle, Plus, Baby, Heart, Droplets, Scale, MoreVertical, X, Calendar } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { cn } from '@/src/lib/utils';
import { collection, query, orderBy, limit, getDocs, addDoc, serverTimestamp, updateDoc, doc, onSnapshot, arrayRemove, arrayUnion, deleteDoc, where } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { SymptomLog, MoodLog, Appointment, Goal, HealthLog, CustomMilestone } from '../types';
import { hapticFeedback } from '../lib/haptics';
import { CLINICAL_MILESTONES, calculatePregnancyStats, SUGGESTED_GOALS, getDueDateFromLMP, getMilestoneDate } from '../lib/pregnancyUtils';

interface DashboardProps {
  profile: any;
  setScreen: (screen: any) => void;
  updateProfile: (data: any) => void;
  setTrackTab: (tab: 'health' | 'symptoms') => void;
}

export default function Dashboard({ profile, setScreen, updateProfile, setTrackTab }: DashboardProps) {
  const [insight, setInsight] = useState<string>('');
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [newGoal, setNewGoal] = useState('');
  const [isAddingGoal, setIsAddingGoal] = useState(false);
  const [milestoneTab, setMilestoneTab] = useState<'current' | 'upcoming' | 'completed'>('current');
  const [customMilestones, setCustomMilestones] = useState<CustomMilestone[]>([]);
  const [isAddingMilestone, setIsAddingMilestone] = useState(false);
  const [newMilestone, setNewMilestone] = useState({ title: '', description: '' });
  const [healthLogs, setHealthLogs] = useState<HealthLog[]>([]);
  const [symptoms, setSymptoms] = useState<SymptomLog[]>([]);
  const [showDueCalc, setShowDueCalc] = useState(false);
  const [lmpDate, setLmpDate] = useState('');
  const [selectedWeek, setSelectedWeek] = useState<number | null>(null);

  const { currentWeek, daysRemaining, progress } = useMemo(() => 
    calculatePregnancyStats(profile?.dueDate || new Date().toISOString()), 
    [profile?.dueDate]
  );

  const activeWeek = selectedWeek || currentWeek;

  const displayName = profile?.displayName || 'Mom';
  const dueDateStr = profile?.dueDate;

  useEffect(() => {
    if (!auth.currentUser) return;
    const userId = auth.currentUser.uid;

    const goalsQuery = query(
      collection(db, `users/${userId}/goals`),
      where('week', '==', activeWeek),
      orderBy('createdAt', 'desc')
    );

    const unsubscribeGoals = onSnapshot(goalsQuery, (snapshot) => {
      setGoals(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Goal)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, `users/${userId}/goals`));

    const milestonesQuery = query(
      collection(db, `users/${userId}/customMilestones`),
      orderBy('createdAt', 'desc')
    );

    const unsubscribeMilestones = onSnapshot(milestonesQuery, (snapshot) => {
      setCustomMilestones(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CustomMilestone)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, `users/${userId}/customMilestones`));

    const healthQuery = query(
      collection(db, `users/${userId}/health`),
      orderBy('timestamp', 'desc'),
      limit(10)
    );

    const unsubscribeHealth = onSnapshot(healthQuery, (snapshot) => {
      setHealthLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as HealthLog)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, `users/${userId}/health`));

    const symptomsQuery = query(
      collection(db, `users/${userId}/symptoms`),
      orderBy('timestamp', 'desc'),
      limit(10)
    );

    const unsubscribeSymptoms = onSnapshot(symptomsQuery, (snapshot) => {
      setSymptoms(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SymptomLog)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, `users/${userId}/symptoms`));

    return () => {
      unsubscribeGoals();
      unsubscribeMilestones();
      unsubscribeHealth();
      unsubscribeSymptoms();
    };
  }, [activeWeek]);

  // Auto-populate suggested goals
  useEffect(() => {
    if (!auth.currentUser || goals.length > 0) return;
    const userId = auth.currentUser.uid;
    const suggested = SUGGESTED_GOALS[activeWeek] || [];
    
    suggested.forEach(async (goal) => {
      try {
        await addDoc(collection(db, `users/${userId}/goals`), {
          uid: userId,
          week: activeWeek,
          text: goal.text,
          type: goal.type,
          dailyProgress: goal.type === 'daily' ? [false, false, false, false, false, false, false] : null,
          completed: false,
          isSuggested: true,
          createdAt: serverTimestamp()
        });
      } catch (err) {
        console.error("Failed to add suggested goal:", err);
      }
    });
  }, [activeWeek, goals.length]);

  const fetchInsight = async () => {
    setLoadingInsight(true);
    try {
      if (!auth.currentUser) return;
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const prompt = `Give a short, supportive, and informative pregnancy insight for a mother in Week ${currentWeek}. Keep it under 30 words.`;
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });
      setInsight(response.text || "You're doing amazing! Remember to stay hydrated today.");
      hapticFeedback.success();
    } catch (error) {
      console.error("Failed to fetch AI insight:", error);
      setInsight("You're doing amazing! Remember to stay hydrated today.");
      hapticFeedback.error();
    } finally {
      setLoadingInsight(false);
    }
  };

  const handleAddGoal = async () => {
    if (!auth.currentUser || !newGoal.trim()) return;
    const userId = auth.currentUser.uid;
    hapticFeedback.medium();
    try {
      await addDoc(collection(db, `users/${userId}/goals`), {
        uid: userId,
        week: currentWeek,
        text: newGoal,
        completed: false,
        isSuggested: false,
        createdAt: serverTimestamp()
      });
      setNewGoal('');
      setIsAddingGoal(false);
      hapticFeedback.success();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${userId}/goals`);
    }
  };

  const toggleGoal = async (goal: Goal) => {
    if (!auth.currentUser) return;
    hapticFeedback.light();
    try {
      await updateDoc(doc(db, `users/${auth.currentUser.uid}/goals`, goal.id), {
        completed: !goal.completed
      });
      if (!goal.completed) hapticFeedback.success();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${auth.currentUser.uid}/goals`);
    }
  };

  const toggleDailyGoal = async (goal: Goal, dayIdx: number) => {
    if (!auth.currentUser || !goal.dailyProgress) return;
    hapticFeedback.light();
    const newProgress = [...goal.dailyProgress];
    newProgress[dayIdx] = !newProgress[dayIdx];
    
    // Check if all days are completed
    const allCompleted = newProgress.every(v => v);
    
    try {
      await updateDoc(doc(db, `users/${auth.currentUser.uid}/goals`, goal.id), {
        dailyProgress: newProgress,
        completed: allCompleted
      });
      if (newProgress[dayIdx]) hapticFeedback.success();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${auth.currentUser.uid}/goals`);
    }
  };

  const toggleMilestone = async (week: number) => {
    if (!auth.currentUser) return;
    hapticFeedback.light();
    const completedMilestones: number[] = profile?.completedMilestones || [];
    const isCompleted = completedMilestones.includes(week);
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        completedMilestones: isCompleted ? arrayRemove(week) : arrayUnion(week)
      });
      if (!isCompleted) hapticFeedback.success();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${auth.currentUser.uid}`);
    }
  };

  const handleAddCustomMilestone = async () => {
    if (!auth.currentUser || !newMilestone.title.trim()) return;
    const userId = auth.currentUser.uid;
    try {
      await addDoc(collection(db, `users/${userId}/customMilestones`), {
        uid: userId,
        week: currentWeek,
        title: newMilestone.title,
        description: newMilestone.description,
        completed: false,
        createdAt: serverTimestamp()
      });
      setNewMilestone({ title: '', description: '' });
      setIsAddingMilestone(false);
      hapticFeedback.success();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${userId}/customMilestones`);
    }
  };

  const toggleCustomMilestone = async (milestone: CustomMilestone) => {
    if (!auth.currentUser) return;
    try {
      await updateDoc(doc(db, `users/${auth.currentUser.uid}/customMilestones`, milestone.id), {
        completed: !milestone.completed
      });
      hapticFeedback.success();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${auth.currentUser.uid}/customMilestones`);
    }
  };

  const handleCalculateDue = () => {
    if (!lmpDate) return;
    const dueDate = getDueDateFromLMP(lmpDate);
    updateProfile({ dueDate });
    setShowDueCalc(false);
    hapticFeedback.success();
  };

  const latestHealth = (type: string) => healthLogs.find(l => l.type === type);
  const completedMilestonesCount = profile?.completedMilestones?.length || 0;
  const milestoneProgress = Math.round((completedMilestonesCount / CLINICAL_MILESTONES.length) * 100);

  const filteredMilestones = useMemo(() => {
    const clinical = CLINICAL_MILESTONES.map(m => ({ ...m, isCustom: false }));
    const custom = customMilestones.map(m => ({ ...m, isCustom: true }));
    const all = [...clinical, ...custom];
    
    if (milestoneTab === 'current') {
      return all.filter(m => {
        const isCompleted = m.isCustom ? (m as any).completed : profile?.completedMilestones?.includes(m.week);
        return m.week === activeWeek && !isCompleted;
      });
    }
    if (milestoneTab === 'upcoming') return all.filter(m => m.week > activeWeek);
    return all.filter(m => {
      if (m.isCustom) return (m as any).completed;
      return profile?.completedMilestones?.includes(m.week);
    });
  }, [milestoneTab, activeWeek, customMilestones, profile?.completedMilestones]);

  const goalProgress = useMemo(() => {
    if (goals.length === 0) return 0;
    const completed = goals.filter(g => g.completed).length;
    return Math.round((completed / goals.length) * 100);
  }, [goals]);

  return (
    <div className="space-y-8 pb-24">
      {/* Header */}
      <header className="flex justify-between items-center px-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Hi {displayName} 👋</h1>
          <p className="text-slate-500">You're doing great!</p>
        </div>
        <div className="flex items-center space-x-3">
          {!dueDateStr && (
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setShowDueCalc(true)}
              className="p-2 rounded-full bg-primary/10 text-primary"
            >
              <Calendar className="w-5 h-5" />
            </motion.button>
          )}
          <motion.button 
            whileTap={{ scale: 0.9 }}
            onClick={() => { hapticFeedback.light(); setScreen('profile'); }}
            className="w-12 h-12 rounded-full bg-peach/30 border-2 border-white overflow-hidden shadow-sm"
          >
            <img 
              src={profile?.photoURL || "https://picsum.photos/seed/mom/100/100"} 
              alt="Profile" 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </motion.button>
        </div>
      </header>

      {/* Main Card - Baby Progress */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        onClick={() => setScreen('baby')}
        className="relative overflow-hidden rounded-[40px] gradient-primary p-8 text-white shadow-xl shadow-primary/20 cursor-pointer"
      >
        <div className="relative z-10 space-y-6">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <p className="text-white/80 font-medium">{activeWeek === currentWeek ? 'Current Stage' : `Week ${activeWeek} Info`}</p>
              <h2 className="text-4xl font-bold">Week {activeWeek}</h2>
            </div>
            <div className="bg-white/20 p-3 rounded-2xl backdrop-blur-md">
              <Baby className="w-6 h-6" />
            </div>
          </div>
          
          <div className="flex items-center space-x-4 bg-white/20 backdrop-blur-sm rounded-[32px] p-4">
            <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-4xl shadow-inner">
              {activeWeek < 12 ? '🍓' : activeWeek < 20 ? '🥑' : activeWeek < 30 ? '🥥' : '🍉'}
            </div>
            <div>
              <p className="text-white/80 text-sm">Baby is the size of a</p>
              <p className="text-xl font-bold">
                {activeWeek < 12 ? 'Strawberry' : activeWeek < 20 ? 'Avocado' : activeWeek < 30 ? 'Coconut' : 'Watermelon'}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-medium text-white/80">
              <span>{activeWeek === currentWeek ? 'Progress' : 'Week Progress'}</span>
              <span>{activeWeek === currentWeek ? progress : Math.round((activeWeek / 40) * 100)}%</span>
            </div>
            <div className="w-full bg-white/20 h-3 rounded-full overflow-hidden border border-white/10">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${activeWeek === currentWeek ? progress : Math.round((activeWeek / 40) * 100)}%` }}
                className="h-full bg-white rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)]"
              />
            </div>
          </div>
        </div>
        
        {/* Decorative Circles */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-white/10 rounded-full blur-3xl" />
      </motion.div>

      {/* Weekly Timeline (Point 5) */}
      <div className="space-y-4">
        <div className="flex justify-between items-center px-2">
          <h3 className="text-lg font-bold text-slate-900">Weekly Timeline</h3>
          <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-1 rounded-full">Real-time</span>
        </div>
        <div className="flex space-x-4 overflow-x-auto pb-4 scrollbar-hide px-2">
          {Array.from({ length: 42 }, (_, i) => i + 1).map((week) => {
            const isCurrent = week === currentWeek;
            const isSelected = week === activeWeek;
            const isPast = week < currentWeek;
            
            return (
              <motion.div
                key={week}
                whileTap={{ scale: 0.95 }}
                onClick={() => { hapticFeedback.light(); setSelectedWeek(week); }}
                className={cn(
                  "flex-shrink-0 w-20 h-24 rounded-[28px] flex flex-col items-center justify-center space-y-2 transition-all border cursor-pointer",
                  isSelected ? "bg-primary text-white border-primary shadow-lg shadow-primary/20 scale-110 z-10" : 
                  isPast ? "bg-white text-slate-400 border-slate-100 opacity-60" : "bg-white text-slate-600 border-white shadow-sm"
                )}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider">Week</span>
                <span className="text-2xl font-bold">{week}</span>
                {isCurrent && <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Mother's Physic Summary (Point 14) */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900 px-2">Mother's Physic</h3>
        <div className="grid grid-cols-2 gap-4">
          <PhysicCard 
            icon={<Heart className="w-5 h-5" />}
            label="Heart Rate"
            value={latestHealth('heartbeat')?.value || '--'}
            unit="bpm"
            color="text-red-500"
            bgColor="bg-red-50"
            onClick={() => { setTrackTab('health'); setScreen('track'); }}
          />
          <PhysicCard 
            icon={<Activity className="w-5 h-5" />}
            label="Blood Pressure"
            value={latestHealth('bp')?.value || '--'}
            unit="mmHg"
            color="text-blue-500"
            bgColor="bg-blue-50"
            onClick={() => { setTrackTab('health'); setScreen('track'); }}
          />
          <PhysicCard 
            icon={<Droplets className="w-5 h-5" />}
            label="Urine Test"
            value={latestHealth('urine')?.value || 'Normal'}
            unit=""
            color="text-amber-500"
            bgColor="bg-amber-50"
            onClick={() => { setTrackTab('health'); setScreen('track'); }}
          />
          <PhysicCard 
            icon={<Scale className="w-5 h-5" />}
            label="Weight"
            value={latestHealth('weight')?.value || '--'}
            unit="kg"
            color="text-emerald-500"
            bgColor="bg-emerald-50"
            onClick={() => { setTrackTab('health'); setScreen('track'); }}
          />
        </div>
      </div>

      {/* Milestones Section (Point 3) */}
      <div className="space-y-4">
        <div className="flex justify-between items-center px-2">
          <h3 className="text-lg font-bold text-slate-900">Milestones</h3>
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => setIsAddingMilestone(true)}
            className="p-1.5 rounded-full bg-primary/10 text-primary"
          >
            <Plus className="w-5 h-5" />
          </motion.button>
        </div>

        <div className="glass-card rounded-[32px] p-6 space-y-6">
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold text-slate-400">
              <span>Clinical Progress</span>
              <span>{milestoneProgress}%</span>
            </div>
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${milestoneProgress}%` }}
                className="h-full bg-primary rounded-full"
              />
            </div>
          </div>

          <div className="flex p-1 bg-slate-100 rounded-2xl">
            {(['current', 'upcoming', 'completed'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setMilestoneTab(tab)}
                className={cn(
                  "flex-1 py-2 text-xs font-bold rounded-xl transition-all capitalize",
                  milestoneTab === tab ? "bg-white text-primary shadow-sm" : "text-slate-400"
                )}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredMilestones.length === 0 ? (
              <p className="text-center py-4 text-slate-400 text-xs italic">No milestones in this category.</p>
            ) : (
              filteredMilestones.map((m: any, idx) => (
                <div key={idx} className="flex items-start space-x-3 p-3 bg-cream/50 rounded-2xl border border-white">
                  <button 
                    onClick={() => m.isCustom ? toggleCustomMilestone(m) : toggleMilestone(m.week)}
                    className={cn(
                      "mt-0.5 transition-colors",
                      (m.isCustom ? m.completed : profile?.completedMilestones?.includes(m.week)) ? "text-primary" : "text-slate-300"
                    )}
                  >
                    {(m.isCustom ? m.completed : profile?.completedMilestones?.includes(m.week)) ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start">
                      <h4 className={cn("text-sm font-bold truncate", (m.isCustom ? m.completed : profile?.completedMilestones?.includes(m.week)) && "text-slate-400 line-through")}>
                        {m.title}
                      </h4>
                      <span className="text-[10px] font-bold text-slate-400">W{m.week}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-1">{m.description}</p>
                    <p className="text-[10px] text-primary font-bold mt-1">
                      {dueDateStr && getMilestoneDate(dueDateStr, m.week).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                  <button className="text-slate-300">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Weekly Goals (Point 4) */}
      <div className="space-y-4">
        <div className="flex justify-between items-center px-2">
          <div className="space-y-0.5">
            <h3 className="text-lg font-bold text-slate-900">Weekly Goals</h3>
            <div className="flex items-center space-x-2">
              <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-green-500" style={{ width: `${goalProgress}%` }} />
              </div>
              <span className="text-[10px] font-bold text-slate-400">{goalProgress}%</span>
            </div>
          </div>
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => setIsAddingGoal(!isAddingGoal)}
            className="p-1.5 rounded-full bg-primary/10 text-primary"
          >
            <Plus className="w-5 h-5" />
          </motion.button>
        </div>

        <AnimatePresence>
          {isAddingGoal && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="px-2 overflow-hidden"
            >
              <div className="flex space-x-2 mb-4">
                <input
                  type="text"
                  value={newGoal}
                  onChange={(e) => setNewGoal(e.target.value)}
                  placeholder="Add a goal..."
                  className="flex-1 bg-white border border-slate-200 rounded-2xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                <button
                  onClick={handleAddGoal}
                  className="bg-primary text-white px-4 py-2 rounded-2xl text-sm font-bold"
                >
                  Add
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="space-y-3">
          {goals.map((goal) => (
            <motion.div
              key={goal.id}
              className={cn(
                "glass-card p-4 rounded-[24px] flex flex-col space-y-4 transition-all",
                goal.completed ? "opacity-60 bg-slate-50/50" : "bg-white"
              )}
            >
              <div className="flex items-center space-x-4">
                <button onClick={() => goal.type === 'daily' ? null : toggleGoal(goal)}>
                  {goal.completed ? (
                    <CheckCircle2 className="w-6 h-6 text-green-500" />
                  ) : (
                    <Circle className="w-6 h-6 text-slate-300" />
                  )}
                </button>
                <span className={cn(
                  "text-sm font-medium flex-1",
                  goal.completed ? "text-slate-400 line-through" : "text-slate-700"
                )}>
                  {goal.text}
                </span>
                {goal.isSuggested && (
                  <span className="text-[9px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full uppercase">Suggested</span>
                )}
              </div>

              {goal.type === 'daily' && goal.dailyProgress && (
                <div className="space-y-2 pt-2 border-t border-slate-50">
                  <div className="grid grid-cols-7 gap-1">
                    {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                      <div key={i} className="text-center">
                        <p className="text-[8px] font-bold text-slate-400 mb-1">{day}</p>
                        <button
                          onClick={() => toggleDailyGoal(goal, i)}
                          className={cn(
                            "w-8 h-8 rounded-lg flex items-center justify-center transition-all",
                            goal.dailyProgress?.[i] ? "bg-green-500 text-white" : "bg-slate-100 text-slate-300"
                          )}
                        >
                          {goal.dailyProgress?.[i] ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>

      {/* Recent Symptoms (Point 7) */}
      <div className="space-y-4">
        <div className="flex justify-between items-center px-2">
          <h3 className="text-lg font-bold text-slate-900">Recent Symptoms</h3>
          <button 
            onClick={() => { setTrackTab('symptoms'); setScreen('track'); }}
            className="text-xs font-bold text-primary px-3 py-1 bg-primary/10 rounded-full"
          >
            View All
          </button>
        </div>
        
        <div className="flex space-x-4 overflow-x-auto pb-4 scrollbar-hide px-2">
          {symptoms.length === 0 ? (
            <p className="text-slate-400 text-xs italic py-4">No symptoms logged yet.</p>
          ) : (
            symptoms.map((s) => (
              <motion.div 
                key={s.id} 
                onClick={() => { setTrackTab('symptoms'); setScreen('track'); }}
                className="flex-shrink-0 w-40 glass-card p-4 rounded-3xl space-y-3 cursor-pointer"
              >
                <div className={cn(
                  "w-10 h-10 rounded-2xl flex items-center justify-center",
                  s.severity === 'high' ? "bg-red-50 text-red-500" : 
                  s.severity === 'medium' ? "bg-amber-50 text-amber-500" : "bg-green-50 text-green-500"
                )}>
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 truncate">{s.name}</h4>
                  <p className="text-[10px] text-slate-400 capitalize">{s.severity} Severity</p>
                </div>
                <p className="text-[10px] text-slate-500">
                  {new Date(s.timestamp?.toDate()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Due Date Calculator Modal (Point 15) */}
      <AnimatePresence>
        {showDueCalc && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-sm bg-white rounded-[40px] p-8 shadow-2xl space-y-6"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold text-slate-900">Calculate Due Date</h3>
                <button onClick={() => setShowDueCalc(false)} className="p-2 text-slate-400">
                  <X className="w-6 h-6" />
                </button>
              </div>
              <p className="text-sm text-slate-500">Enter the first day of your last menstrual period (LMP) to estimate your due date.</p>
              
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase ml-1">First Day of LMP</label>
                <input
                  type="date"
                  value={lmpDate}
                  onChange={(e) => setLmpDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <button
                onClick={handleCalculateDue}
                disabled={!lmpDate}
                className="w-full py-4 bg-primary text-white rounded-2xl font-bold shadow-lg shadow-primary/20 disabled:opacity-50"
              >
                Calculate
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Milestone Modal */}
      <AnimatePresence>
        {isAddingMilestone && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-sm bg-white rounded-[40px] p-8 shadow-2xl space-y-6"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold text-slate-900">Add Milestone</h3>
                <button onClick={() => setIsAddingMilestone(false)} className="p-2 text-slate-400">
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Title</label>
                  <input
                    type="text"
                    value={newMilestone.title}
                    onChange={(e) => setNewMilestone({ ...newMilestone, title: e.target.value })}
                    placeholder="First kick, Nursery ready..."
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Description (Optional)</label>
                  <textarea
                    value={newMilestone.description}
                    onChange={(e) => setNewMilestone({ ...newMilestone, description: e.target.value })}
                    placeholder="Details..."
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/20 h-24 resize-none"
                  />
                </div>
              </div>

              <button
                onClick={handleAddCustomMilestone}
                disabled={!newMilestone.title}
                className="w-full py-4 bg-primary text-white rounded-2xl font-bold shadow-lg shadow-primary/20 disabled:opacity-50"
              >
                Add Milestone
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PhysicCard({ icon, label, value, unit, color, bgColor, onClick }: { icon: any; label: string; value: string | number; unit: string; color: string; bgColor: string; onClick?: () => void }) {
  return (
    <motion.div 
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="glass-card p-4 rounded-[32px] space-y-3 cursor-pointer"
    >
      <div className={cn("w-10 h-10 rounded-2xl flex items-center justify-center", bgColor, color)}>
        {icon}
      </div>
      <div>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</p>
        <div className="flex items-baseline space-x-1">
          <span className="text-lg font-bold text-slate-900">{value}</span>
          <span className="text-[10px] font-bold text-slate-400">{unit}</span>
        </div>
      </div>
    </motion.div>
  );
}

function ActionCard({ icon, title, color, onClick }: { icon: any; title: string; color: string; onClick?: () => void }) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="glass-card p-4 rounded-2xl flex flex-col items-start space-y-3 text-left w-full"
    >
      <div className={cn("p-3 rounded-xl", color)}>
        {icon}
      </div>
      <span className="font-bold text-slate-800 text-sm">{title}</span>
    </motion.button>
  );
}
