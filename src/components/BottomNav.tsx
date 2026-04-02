import React from 'react';
import { motion } from 'motion/react';
import { Home, Activity, MessageCircle, Calendar, User } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { Screen } from '@/src/types';

interface BottomNavProps {
  currentScreen: Screen;
  setScreen: (screen: Screen) => void;
}

const navItems: { id: Screen; icon: any; label: string }[] = [
  { id: 'dashboard', icon: Home, label: 'Home' },
  { id: 'track', icon: Activity, label: 'Track' },
  { id: 'ai', icon: MessageCircle, label: 'AI' },
  { id: 'calendar', icon: Calendar, label: 'Calendar' },
  { id: 'profile', icon: User, label: 'Profile' },
];

export default function BottomNav({ currentScreen, setScreen }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-xl border-t border-slate-100 px-6 py-3 pb-8 z-40">
      <div className="max-w-md mx-auto flex justify-between items-center">
        {navItems.map(({ id, icon: Icon, label }) => {
          const isActive = currentScreen === id;
          return (
            <button
              key={id}
              onClick={() => setScreen(id)}
              className="relative flex flex-col items-center space-y-1 group"
            >
              <div className={cn(
                "p-2 rounded-xl transition-all duration-300",
                isActive ? "bg-primary/10 text-primary" : "text-slate-400 group-hover:text-slate-600"
              )}>
                <Icon className={cn("w-6 h-6", isActive && "fill-primary/20")} />
              </div>
              <span className={cn(
                "text-[10px] font-medium transition-colors",
                isActive ? "text-primary" : "text-slate-400"
              )}>
                {label}
              </span>
              {isActive && (
                <motion.div
                  layoutId="active-nav"
                  className="absolute -top-1 w-1 h-1 bg-primary rounded-full"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
