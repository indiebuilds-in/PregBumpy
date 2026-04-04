import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, Sparkles, Heart, Activity, Loader2, Calendar as CalendarIcon } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { getDueDateFromLMP, calculatePregnancyStats } from '../lib/pregnancyUtils';

interface OnboardingProps {
  onComplete: (data: { dueDate: string; currentWeek: number }) => void;
  onLogin: () => void;
  isLoggedIn: boolean;
  isLoading?: boolean;
}

const slides = [
  {
    title: "Welcome to PregBumpy",
    description: "Your personalized companion for a healthy and happy pregnancy journey.",
    icon: <Heart className="w-16 h-16 text-primary" />,
    color: "bg-primary/10"
  },
  {
    title: "Track Your Journey",
    description: "Monitor your baby's growth, your symptoms, and health milestones every week.",
    icon: <Activity className="w-16 h-16 text-secondary" />,
    color: "bg-secondary/10"
  },
  {
    title: "AI-Powered Insights",
    description: "Get smart guidance and answers to all your pregnancy questions instantly.",
    icon: <Sparkles className="w-16 h-16 text-peach" />,
    color: "bg-peach/10"
  }
];

export default function Onboarding({ onComplete, onLogin, isLoggedIn, isLoading }: OnboardingProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [lmpDate, setLmpDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [currentWeek, setCurrentWeek] = useState<number | ''>('');

  useEffect(() => {
    if (lmpDate) {
      const calculatedDueDate = getDueDateFromLMP(lmpDate);
      setDueDate(calculatedDueDate);
      
      const stats = calculatePregnancyStats(calculatedDueDate);
      setCurrentWeek(stats.currentWeek);
    }
  }, [lmpDate]);

  const nextSlide = () => {
    if (currentSlide === slides.length - 1) {
      onLogin();
    } else {
      setCurrentSlide(prev => prev + 1);
    }
  };

  const handleFinish = () => {
    if (dueDate && currentWeek !== '') {
      onComplete({ dueDate, currentWeek: Number(currentWeek) });
    }
  };

  if (isLoggedIn) {
    return (
      <div className="fixed inset-0 bg-cream flex flex-col items-center justify-between p-8 z-50 overflow-y-auto">
        <div className="flex-1 flex flex-col items-center justify-center w-full max-w-md py-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center text-center space-y-8 w-full"
          >
            <div className="p-8 rounded-full mb-4 bg-primary/10">
              <CalendarIcon className="w-16 h-16 text-primary" />
            </div>
            <div className="space-y-4 w-full">
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                Almost there!
              </h1>
              <p className="text-slate-500 text-lg leading-relaxed">
                Let's personalize your experience.
              </p>
              
              <div className="space-y-4 text-left mt-8">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Last Menstrual Period (LMP)</label>
                  <input 
                    type="date" 
                    value={lmpDate}
                    onChange={(e) => setLmpDate(e.target.value)}
                    className="w-full p-4 bg-white rounded-2xl border-none focus:ring-2 focus:ring-primary/20 shadow-sm"
                  />
                  <p className="text-[10px] text-slate-400 px-1 italic">Optional: We'll calculate your due date for you.</p>
                </div>

                <div className="relative py-2">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100"></div></div>
                  <div className="relative flex justify-center text-xs uppercase"><span className="bg-cream px-2 text-slate-300 font-bold">OR</span></div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Estimated Due Date</label>
                  <input 
                    type="date" 
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full p-4 bg-white rounded-2xl border-none focus:ring-2 focus:ring-primary/20 shadow-sm"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Current Week of Pregnancy</label>
                  <input 
                    type="number" 
                    min="1"
                    max="42"
                    value={currentWeek}
                    onChange={(e) => setCurrentWeek(e.target.value ? Number(e.target.value) : '')}
                    placeholder="e.g. 18"
                    className="w-full p-4 bg-white rounded-2xl border-none focus:ring-2 focus:ring-primary/20 shadow-sm"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        <div className="w-full max-w-md pb-8">
          <button
            onClick={handleFinish}
            disabled={isLoading || !dueDate || currentWeek === ''}
            className="w-full bg-primary text-white py-4 rounded-2xl font-semibold text-lg shadow-lg shadow-primary/20 flex items-center justify-center space-x-2 hover:opacity-90 transition-opacity active:scale-[0.98] disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <>
                <span>Complete Setup</span>
                <ChevronRight className="w-5 h-5" />
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-cream flex flex-col items-center justify-between p-8 z-50">
      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-md">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex flex-col items-center text-center space-y-8"
          >
            <div className={cn("p-12 rounded-full mb-4", slides[currentSlide].color)}>
              {slides[currentSlide].icon}
            </div>
            <div className="space-y-4">
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                {slides[currentSlide].title}
              </h1>
              <p className="text-slate-500 text-lg leading-relaxed">
                {slides[currentSlide].description}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="w-full max-w-md space-y-8 pb-8">
        <div className="flex justify-center space-x-2">
          {slides.map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-2 rounded-full transition-all duration-300",
                currentSlide === i ? "w-8 bg-primary" : "w-2 bg-slate-200"
              )}
            />
          ))}
        </div>

        <button
          onClick={nextSlide}
          disabled={isLoading}
          className="w-full bg-primary text-white py-4 rounded-2xl font-semibold text-lg shadow-lg shadow-primary/20 flex items-center justify-center space-x-2 hover:opacity-90 transition-opacity active:scale-[0.98] disabled:opacity-50"
        >
          {isLoading ? (
            <Loader2 className="w-6 h-6 animate-spin" />
          ) : (
            <>
              <span>{currentSlide === slides.length - 1 ? "Sign in with Google" : "Next"}</span>
              <ChevronRight className="w-5 h-5" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
