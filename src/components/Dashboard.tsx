import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Activity, Calendar as CalendarIcon, MessageCircle, ChevronRight, Loader2, CheckCircle2, Circle, Plus, Baby } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { cn } from '@/src/lib/utils';
import { collection, query, orderBy, limit, getDocs, addDoc, serverTimestamp, updateDoc, doc, onSnapshot, arrayRemove, arrayUnion } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { SymptomLog, MoodLog, Appointment, Goal } from '../types';
import { hapticFeedback } from '../lib/haptics';
import { PREGNANCY_MILESTONES } from './Calendar';

interface DashboardProps {
  profile: any;
  setScreen: (screen: any) => void;
}

export default function Dashboard({ profile, setScreen }: DashboardProps) {
  const [insight, setInsight] = useState<string>('');
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [newGoal, setNewGoal] = useState('');
  const [isAddingGoal, setIsAddingGoal] = useState(false);

  const displayName = profile?.displayName || 'Mom';
  const dueDateStr = profile?.dueDate;
  
  let daysRemaining = 0;
  let currentWeek = profile?.currentWeek || 18;
  
  if (dueDateStr) {
    const today = new Date();
    const due = new Date(dueDateStr);
    const diffTime = due.getTime() - today.getTime();
    daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    // Calculate current week based on due date (280 days total)
    const daysPregnant = 280 - daysRemaining;
    currentWeek = Math.max(1, Math.min(42, Math.floor(daysPregnant / 7)));
  }

  useEffect(() => {
    if (!auth.currentUser) return;
    const userId = auth.currentUser.uid;

    const goalsQuery = query(
      collection(db, `users/${userId}/goals`),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(goalsQuery, (snapshot) => {
      setGoals(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Goal)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, `users/${userId}/goals`));

    return () => unsubscribe();
  }, []);

  const fetchInsight = async () => {
    setLoadingInsight(true);
    try {
      if (!auth.currentUser) return;
      const userId = auth.currentUser.uid;

      // Fetch recent symptoms
      const symptomsQuery = query(
        collection(db, `users/${userId}/symptoms`),
        orderBy('timestamp', 'desc'),
        limit(3)
      );
      const symptomsSnapshot = await getDocs(symptomsQuery);
      const recentSymptoms = symptomsSnapshot.docs.map(doc => doc.data() as SymptomLog);

      // Fetch recent mood
      const moodQuery = query(
        collection(db, `users/${userId}/mood`),
        orderBy('timestamp', 'desc'),
        limit(3)
      );
      const moodSnapshot = await getDocs(moodQuery);
      const recentMoods = moodSnapshot.docs.map(doc => doc.data() as MoodLog);

      // Fetch upcoming appointments
      const appointmentsQuery = query(
        collection(db, `users/${userId}/appointments`),
        orderBy('date', 'asc'),
        limit(2)
      );
      const appointmentsSnapshot = await getDocs(appointmentsQuery);
      const upcomingAppointments = appointmentsSnapshot.docs.map(doc => doc.data() as Appointment);

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      
      let prompt = `Give a short, supportive, and informative pregnancy insight for a mother in Week ${currentWeek}. Keep it under 30 words.`;
      
      if (recentSymptoms.length > 0 || recentMoods.length > 0 || upcomingAppointments.length > 0) {
        prompt += `\n\nContext:`;
        if (recentSymptoms.length > 0) {
          prompt += `\nRecent symptoms: ${recentSymptoms.map(s => `${s.name} (${s.severity} severity)`).join(', ')}.`;
        }
        if (recentMoods.length > 0) {
          const moodMap = ['Awful', 'Sad', 'Stressed', 'Irritable', 'Neutral', 'Calm', 'Happy', 'Loved', 'Fantastic'];
          prompt += `\nRecent moods: ${recentMoods.map(m => moodMap[m.mood] || 'Neutral').join(', ')}.`;
        }
        if (upcomingAppointments.length > 0) {
          prompt += `\nUpcoming appointments: ${upcomingAppointments.map(a => a.title).join(', ')}.`;
        }
        prompt += `\nTailor the insight to these physical, emotional, and schedule states.`;
      }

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
        text: newGoal,
        completed: false,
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

  // Find next milestone
  const upcomingMilestones = PREGNANCY_MILESTONES.filter(m => m.week >= currentWeek);
  const nextMilestone = upcomingMilestones.length > 0 ? upcomingMilestones[0] : PREGNANCY_MILESTONES[PREGNANCY_MILESTONES.length - 1];
  const completedMilestones: number[] = profile?.completedMilestones || [];
  const isMilestoneCompleted = completedMilestones.includes(nextMilestone.week);
  const milestoneProgress = Math.round((completedMilestones.length / PREGNANCY_MILESTONES.length) * 100);
  
  return (
    <div className="space-y-8 pb-24">
      {/* Header */}
      <header className="flex justify-between items-center px-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Hi {displayName} 👋</h1>
          <p className="text-slate-500">You're doing great!</p>
        </div>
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
      </header>

      {/* Main Card - Baby Progress */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl gradient-primary p-8 text-white shadow-xl shadow-primary/20"
      >
        <div className="relative z-10 space-y-6">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <p className="text-white/80 font-medium">Current Stage</p>
              <h2 className="text-4xl font-bold">Week {currentWeek}</h2>
            </div>
            <div className="bg-white/20 p-2 rounded-full backdrop-blur-md">
              <Baby className="w-6 h-6" />
            </div>
          </div>
          
          <div className="flex items-center space-x-4 bg-white/20 backdrop-blur-sm rounded-2xl p-4">
            <div className="w-16 h-16 bg-white rounded-xl flex items-center justify-center text-4xl shadow-inner">
              {currentWeek < 12 ? '🍓' : currentWeek < 20 ? '🥑' : currentWeek < 30 ? '🥥' : '🍉'}
            </div>
            <div>
              <p className="text-white/80 text-sm">Baby is the size of a</p>
              <p className="text-xl font-bold">
                {currentWeek < 12 ? 'Strawberry' : currentWeek < 20 ? 'Avocado' : currentWeek < 30 ? 'Coconut' : 'Watermelon'}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-medium text-white/80">
              <span>Progress</span>
              <span>{Math.round((currentWeek / 40) * 100)}%</span>
            </div>
            <div className="w-full bg-white/20 h-3 rounded-full overflow-hidden border border-white/10">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${(currentWeek / 40) * 100}%` }}
                className="h-full bg-white rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)]"
              />
            </div>
          </div>
          
          <div className="flex justify-between items-center pt-2 border-t border-white/20 mt-4">
            <div className="flex flex-col">
              <span className="text-3xl font-bold">{daysRemaining > 0 ? daysRemaining : 0}</span>
              <span className="text-xs text-white/80 uppercase tracking-wider font-medium">Days to go</span>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-white/90">Due Date</p>
              <p className="text-xs text-white/70">
                {dueDateStr ? new Date(dueDateStr).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) : 'Not set'}
              </p>
            </div>
          </div>
        </div>
        
        {/* Decorative Circles */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-white/10 rounded-full blur-3xl" />
      </motion.div>

      {/* AI Insight Card */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-card rounded-2xl p-5 flex items-start space-x-4 border border-white/50"
      >
        <div className="p-3 rounded-xl bg-secondary/10 text-secondary">
          <Sparkles className="w-6 h-6" />
        </div>
        <div className="space-y-2 flex-1">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-slate-900">Personalized Insight</h3>
            {insight && (
              <button 
                onClick={() => { hapticFeedback.light(); fetchInsight(); }}
                disabled={loadingInsight}
                className="text-xs text-primary font-medium hover:underline disabled:opacity-50"
              >
                Refresh
              </button>
            )}
          </div>
          
          {loadingInsight ? (
            <div className="flex items-center space-x-2 text-slate-400 text-xs py-1">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>Analyzing your data...</span>
            </div>
          ) : !insight ? (
            <button 
              onClick={() => { hapticFeedback.light(); fetchInsight(); }}
              className="w-full py-2 bg-primary/10 text-primary rounded-xl text-sm font-bold hover:bg-primary/20 transition-colors"
            >
              Generate Daily Insight
            </button>
          ) : (
            <p className="text-sm text-slate-600 leading-relaxed italic">
              "{insight}"
            </p>
          )}
        </div>
      </motion.div>

      {/* Next Milestone */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="glass-card rounded-2xl p-5 border border-white/50"
      >
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center space-x-2">
            <CalendarIcon className="w-5 h-5 text-primary" />
            <div className="space-y-0.5">
              <h3 className="font-bold text-slate-900">Clinical Milestones</h3>
              <div className="flex items-center space-x-2">
                <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-primary transition-all duration-500" 
                    style={{ width: `${milestoneProgress}%` }}
                  />
                </div>
                <span className="text-[10px] font-bold text-slate-400">{milestoneProgress}%</span>
              </div>
            </div>
          </div>
          <button 
            onClick={() => setScreen('calendar')}
            className="text-xs text-primary font-bold hover:underline"
          >
            View Schedule
          </button>
        </div>
        
        <div className={cn(
          "p-4 rounded-2xl flex items-start space-x-4 transition-all",
          isMilestoneCompleted ? "bg-slate-50 opacity-70" : "bg-primary/5 border border-primary/20"
        )}>
          <button 
            onClick={() => toggleMilestone(nextMilestone.week)}
            className={cn(
              "mt-1 rounded-full transition-colors",
              isMilestoneCompleted ? "text-primary" : "text-slate-300 hover:text-primary"
            )}
          >
            {isMilestoneCompleted ? <CheckCircle2 className="w-6 h-6" /> : <Circle className="w-6 h-6" />}
          </button>
          <div className="flex-1 space-y-1">
            <div className="flex justify-between items-start">
              <h4 className={cn("font-bold text-sm", isMilestoneCompleted ? "text-slate-500 line-through" : "text-slate-900")}>
                {nextMilestone.title}
              </h4>
              <span className="text-[10px] font-bold text-slate-500 bg-white px-2 py-1 rounded-full shadow-sm">
                Week {nextMilestone.week}
              </span>
            </div>
            <p className="text-xs text-slate-500">{nextMilestone.description}</p>
          </div>
        </div>
      </motion.div>

      {/* Weekly Goals Section */}
      <div className="space-y-4">
        <div className="flex justify-between items-center px-2">
          <h3 className="text-lg font-bold text-slate-900">Weekly Goals</h3>
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => { hapticFeedback.light(); setIsAddingGoal(!isAddingGoal); }}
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
                  placeholder="Drink 2L water daily..."
                  className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                <button
                  onClick={handleAddGoal}
                  className="bg-primary text-white px-4 py-2 rounded-xl text-sm font-bold shadow-lg shadow-primary/20"
                >
                  Add
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="space-y-3">
          {goals.length === 0 ? (
            <div className="text-center py-6 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
              <p className="text-slate-400 text-sm italic">No goals set for this week yet.</p>
            </div>
          ) : (
            goals.map((goal) => (
              <motion.div
                key={goal.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className={cn(
                  "glass-card p-4 rounded-2xl flex items-center space-x-4 transition-all",
                  goal.completed ? "opacity-60 bg-slate-50/50" : "bg-white"
                )}
              >
                <button onClick={() => toggleGoal(goal)}>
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
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900 px-2">Quick Actions</h3>
        <div className="grid grid-cols-2 gap-4">
          <ActionCard 
            icon={<Activity className="w-6 h-6" />}
            title="Log Symptoms"
            color="bg-primary/10 text-primary"
            onClick={() => { hapticFeedback.light(); setScreen('track'); }}
          />
          <ActionCard 
            icon={<MessageCircle className="w-6 h-6" />}
            title="Ask AI"
            color="bg-secondary/10 text-secondary"
            onClick={() => { hapticFeedback.light(); setScreen('ai'); }}
          />
          <ActionCard 
            icon={<CalendarIcon className="w-6 h-6" />}
            title="Calendar"
            color="bg-peach/30 text-orange-600"
            onClick={() => { hapticFeedback.light(); setScreen('calendar'); }}
          />
          <ActionCard 
            icon={<ChevronRight className="w-6 h-6" />}
            title="Profile"
            color="bg-slate-100 text-slate-600"
            onClick={() => { hapticFeedback.light(); setScreen('profile'); }}
          />
        </div>
      </div>
    </div>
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
