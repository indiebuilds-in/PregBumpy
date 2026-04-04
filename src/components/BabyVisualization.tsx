import React from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, Info, Ruler, Weight, Sparkles, Baby, Heart } from 'lucide-react';
import { PREGNANCY_DATA, calculatePregnancyStats } from '../lib/pregnancyUtils';
import { hapticFeedback } from '../lib/haptics';
import { cn } from '@/src/lib/utils';

interface BabyVisualizationProps {
  profile: any;
  setScreen: (screen: any) => void;
}

export default function BabyVisualization({ profile, setScreen }: BabyVisualizationProps) {
  const { currentWeek } = calculatePregnancyStats(profile?.dueDate);
  const weekData = PREGNANCY_DATA.find(w => w.week === currentWeek) || PREGNANCY_DATA[0];

  return (
    <div className="space-y-8 pb-32">
      {/* Header */}
      <header className="flex items-center space-x-4 px-2">
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => { hapticFeedback.light(); setScreen('dashboard'); }}
          className="p-3 rounded-2xl bg-white shadow-lg shadow-slate-200/50"
        >
          <ChevronLeft className="w-6 h-6 text-slate-900" />
        </motion.button>
        <h1 className="text-2xl font-bold text-slate-900">Baby's Growth</h1>
      </header>

      {/* Main Visualization Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card rounded-[48px] p-8 space-y-8 text-center relative overflow-hidden border border-white"
      >
        <div className="absolute top-0 right-0 w-48 h-48 bg-primary/5 rounded-full -mr-24 -mt-24 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-secondary/5 rounded-full -ml-24 -mb-24 blur-3xl" />

        <div className="space-y-2 relative z-10">
          <div className="flex items-center justify-center space-x-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <p className="text-primary font-bold uppercase tracking-widest text-[10px]">Week {currentWeek}</p>
            <Sparkles className="w-4 h-4 text-primary" />
          </div>
          <h2 className="text-3xl font-bold text-slate-900">Size of a {weekData.fruit}</h2>
        </div>

        {/* Baby Illustration */}
        <div className="relative py-8 flex justify-center">
          <motion.div
            animate={{ 
              scale: [1, 1.05, 1],
              y: [0, -5, 0]
            }}
            transition={{ 
              duration: 4, 
              repeat: Infinity,
              ease: "easeInOut"
            }}
            className="w-56 h-56 bg-gradient-to-br from-primary/10 to-secondary/10 rounded-full flex items-center justify-center text-8xl shadow-inner relative z-10 border-4 border-white"
          >
            <span className="drop-shadow-2xl">{weekData.fruitEmoji || '🍓'}</span>
          </motion.div>
          
          {/* Pulse Effect */}
          <motion.div 
            animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.1, 0.3] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="absolute inset-0 flex justify-center items-center"
          >
            <div className="w-64 h-64 bg-primary/20 rounded-full blur-2xl" />
          </motion.div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4 relative z-10">
          <div className="bg-white/50 backdrop-blur-sm rounded-3xl p-5 space-y-1 border border-white shadow-sm">
            <div className="flex items-center justify-center space-x-2 text-primary">
              <Ruler className="w-4 h-4" />
              <span className="text-[10px] font-bold uppercase tracking-wider">Length</span>
            </div>
            <p className="text-xl font-bold text-slate-900">{weekData.size}</p>
          </div>
          <div className="bg-white/50 backdrop-blur-sm rounded-3xl p-5 space-y-1 border border-white shadow-sm">
            <div className="flex items-center justify-center space-x-2 text-secondary">
              <Weight className="w-4 h-4" />
              <span className="text-[10px] font-bold uppercase tracking-wider">Weight</span>
            </div>
            <p className="text-xl font-bold text-slate-900">{weekData.weight}</p>
          </div>
        </div>
      </motion.div>

      {/* Details Section */}
      <div className="space-y-6 px-2">
        <DetailCard 
          icon={<Baby className="w-5 h-5" />}
          title="Development"
          content={weekData.description}
          color="primary"
        />
        <DetailCard 
          icon={<Heart className="w-5 h-5" />}
          title="Visual Appearance"
          content={weekData.visual}
          color="secondary"
        />
      </div>
    </div>
  );
}

function DetailCard({ icon, title, content, color }: { icon: any; title: string; content: string; color: 'primary' | 'secondary' }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="glass-card rounded-[32px] p-6 space-y-4 border border-white"
    >
      <div className="flex items-center space-x-3">
        <div className={cn(
          "p-2 rounded-xl",
          color === 'primary' ? "bg-primary/10 text-primary" : "bg-secondary/10 text-secondary"
        )}>
          {icon}
        </div>
        <h3 className="font-bold text-slate-900">{title}</h3>
      </div>
      <p className="text-sm text-slate-600 leading-relaxed font-medium">
        {content}
      </p>
    </motion.div>
  );
}
