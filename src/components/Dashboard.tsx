import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Sparkles, Activity, Calendar, MessageCircle, ChevronRight, Loader2 } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { cn } from '@/src/lib/utils';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { SymptomLog, MoodLog } from '../types';

interface DashboardProps {
  profile: any;
  setScreen: (screen: any) => void;
}

export default function Dashboard({ profile, setScreen }: DashboardProps) {
  const [insight, setInsight] = useState<string>('');
  const [loadingInsight, setLoadingInsight] = useState(false);
  const displayName = profile?.displayName || 'Mom';
  const currentWeek = profile?.currentWeek || 18;

  useEffect(() => {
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

        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
        
        let prompt = `Give a short, supportive, and informative pregnancy insight for a mother in Week ${currentWeek}. Keep it under 25 words.`;
        
        if (recentSymptoms.length > 0 || recentMoods.length > 0) {
          prompt += `\n\nContext:`;
          if (recentSymptoms.length > 0) {
            prompt += `\nRecent symptoms: ${recentSymptoms.map(s => `${s.name} (${s.severity} severity)`).join(', ')}.`;
          }
          if (recentMoods.length > 0) {
            const moodMap = ['Very Sad', 'Sad', 'Neutral', 'Happy', 'Very Happy'];
            prompt += `\nRecent moods: ${recentMoods.map(m => moodMap[m.mood] || 'Neutral').join(', ')}.`;
          }
          prompt += `\nTailor the insight to these physical and emotional states.`;
        }

        const response = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: prompt,
        });
        setInsight(response.text || "You're doing amazing! Remember to stay hydrated today.");
      } catch (error) {
        console.error("Failed to fetch AI insight:", error);
        setInsight("You're doing amazing! Remember to stay hydrated today.");
      } finally {
        setLoadingInsight(false);
      }
    };

    fetchInsight();
  }, [currentWeek]);
  
  return (
    <div className="space-y-8 pb-24">
      {/* Header */}
      <header className="flex justify-between items-center px-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Hi {displayName} 👋</h1>
          <p className="text-slate-500">You're doing great!</p>
        </div>
        <div className="w-12 h-12 rounded-full bg-peach/30 border-2 border-white overflow-hidden shadow-sm">
          <img 
            src={profile?.photoURL || "https://picsum.photos/seed/mom/100/100"} 
            alt="Profile" 
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
      </header>

      {/* Main Card */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl gradient-primary p-8 text-white shadow-xl shadow-primary/20"
      >
        <div className="relative z-10 space-y-6">
          <div className="space-y-1">
            <p className="text-white/80 font-medium">Current Stage</p>
            <h2 className="text-4xl font-bold">Week {currentWeek}</h2>
          </div>
          
          <div className="flex items-center space-x-4 bg-white/20 backdrop-blur-sm rounded-2xl p-4">
            <div className="w-16 h-16 bg-white rounded-xl flex items-center justify-center text-4xl shadow-inner">
              🥑
            </div>
            <div>
              <p className="text-white/80 text-sm">Baby is the size of an</p>
              <p className="text-xl font-bold">Avocado</p>
            </div>
          </div>

          <div className="w-full bg-white/20 h-2 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: '45%' }}
              className="h-full bg-white rounded-full"
            />
          </div>
          <p className="text-xs text-white/70 text-right">154 days to go</p>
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
        className="glass-card rounded-2xl p-5 flex items-start space-x-4"
      >
        <div className="p-3 rounded-xl bg-secondary/10 text-secondary">
          <Sparkles className="w-6 h-6" />
        </div>
        <div className="space-y-1 flex-1">
          <h3 className="font-bold text-slate-900">AI Insight</h3>
          {loadingInsight ? (
            <div className="flex items-center space-x-2 text-slate-400 text-xs py-1">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>Generating...</span>
            </div>
          ) : (
            <p className="text-sm text-slate-600 leading-relaxed">
              {insight}
            </p>
          )}
        </div>
      </motion.div>

      {/* Quick Actions */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900 px-2">Quick Actions</h3>
        <div className="grid grid-cols-2 gap-4">
          <ActionCard 
            icon={<Activity className="w-6 h-6" />}
            title="Log Symptoms"
            color="bg-primary/10 text-primary"
            onClick={() => setScreen('track')}
          />
          <ActionCard 
            icon={<MessageCircle className="w-6 h-6" />}
            title="Ask AI"
            color="bg-secondary/10 text-secondary"
            onClick={() => setScreen('ai')}
          />
          <ActionCard 
            icon={<Calendar className="w-6 h-6" />}
            title="Calendar"
            color="bg-peach/30 text-orange-600"
            onClick={() => setScreen('calendar')}
          />
          <ActionCard 
            icon={<ChevronRight className="w-6 h-6" />}
            title="Profile"
            color="bg-slate-100 text-slate-600"
            onClick={() => setScreen('profile')}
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
