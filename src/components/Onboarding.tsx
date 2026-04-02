import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, Sparkles, Heart, Activity, Loader2 } from 'lucide-react';
import { cn } from '@/src/lib/utils';

interface OnboardingProps {
  onComplete: () => void;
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

export default function Onboarding({ onComplete, isLoading }: OnboardingProps) {
  const [currentSlide, setCurrentSlide] = useState(0);

  const nextSlide = () => {
    if (currentSlide === slides.length - 1) {
      onComplete();
    } else {
      setCurrentSlide(prev => prev + 1);
    }
  };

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
