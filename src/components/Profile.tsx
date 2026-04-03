import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Settings, Bell, Shield, Globe, LogOut, ChevronRight, Heart, Baby, Activity, Edit2, X, Check, Loader2, Calculator } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { cn } from '@/src/lib/utils';
import { hapticFeedback } from '../lib/haptics';

interface ProfileProps {
  profile: any;
  setScreen: (screen: any) => void;
}

export default function Profile({ profile, setScreen }: ProfileProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [editName, setEditName] = useState(profile?.displayName || '');
  const [editDueDate, setEditDueDate] = useState(profile?.dueDate || '');
  const [lmpDate, setLmpDate] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [activeModal, setActiveModal] = useState<string | null>(null);

  const dueDateStr = profile?.dueDate;
  let daysRemaining = 0;
  let currentWeek = profile?.currentWeek || 18;
  
  if (dueDateStr) {
    const today = new Date();
    const due = new Date(dueDateStr);
    const diffTime = due.getTime() - today.getTime();
    daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const daysPregnant = 280 - daysRemaining;
    currentWeek = Math.max(1, Math.min(42, Math.floor(daysPregnant / 7)));
  }

  const handleLogout = () => {
    hapticFeedback.medium();
    auth.signOut();
  };

  const handleCalculateDueDate = () => {
    if (!lmpDate) return;
    const lmp = new Date(lmpDate);
    // Add 280 days
    lmp.setDate(lmp.getDate() + 280);
    setEditDueDate(lmp.toISOString().split('T')[0]);
    setIsCalculating(false);
    hapticFeedback.success();
  };

  const handleSave = async () => {
    if (!auth.currentUser) return;
    setIsSaving(true);
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        displayName: editName,
        dueDate: editDueDate
      });
      setIsEditing(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${auth.currentUser.uid}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8 pb-32">
      {/* Header */}
      <header className="flex justify-between items-center px-2">
        <h1 className="text-2xl font-bold text-slate-900">Profile</h1>
        <button 
          onClick={() => setIsEditing(true)}
          className="p-2 rounded-xl bg-slate-100 text-slate-600"
        >
          <Settings className="w-6 h-6" />
        </button>
      </header>

      {/* Profile Info */}
      <div className="flex flex-col items-center space-y-4">
        <div className="relative">
          <div className="w-28 h-28 rounded-full border-4 border-white shadow-xl overflow-hidden">
            <img 
              src={profile?.photoURL || "https://picsum.photos/seed/mom/200/200"} 
              alt="Profile" 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="absolute bottom-0 right-0 p-2 bg-primary text-white rounded-full shadow-lg border-2 border-white">
            <Baby className="w-4 h-4" />
          </div>
        </div>
        <div className="text-center">
          <h2 className="text-xl font-bold text-slate-900">{profile?.displayName || 'Sarah Mitchell'}</h2>
          <p className="text-slate-500 text-sm">Due Date: {profile?.dueDate || 'Sept 12, 2026'}</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass-card p-4 rounded-3xl text-center space-y-1">
          <span className="text-2xl font-bold text-primary">{currentWeek}</span>
          <p className="text-xs text-slate-500 font-medium">Weeks Pregnant</p>
        </div>
        <div className="glass-card p-4 rounded-3xl text-center space-y-1">
          <span className="text-2xl font-bold text-secondary">{daysRemaining > 0 ? daysRemaining : 0}</span>
          <p className="text-xs text-slate-500 font-medium">Days to Go</p>
        </div>
      </div>

      {/* Edit Modal */}
      <AnimatePresence>
        {isEditing && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60] flex items-end sm:items-center justify-center p-4">
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="bg-white w-full max-w-md rounded-t-[32px] sm:rounded-[32px] p-8 space-y-6 shadow-2xl"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold text-slate-900">Edit Profile</h3>
                <button onClick={() => setIsEditing(false)} className="p-2 text-slate-400 hover:text-slate-600">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Display Name</label>
                  <input 
                    type="text" 
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full p-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-sm font-bold text-slate-700">Due Date</label>
                    <button 
                      onClick={() => setIsCalculating(true)}
                      className="text-xs text-primary font-bold flex items-center space-x-1"
                    >
                      <Calculator className="w-3 h-3" />
                      <span>Calculate</span>
                    </button>
                  </div>
                  <input 
                    type="date" 
                    value={editDueDate}
                    onChange={(e) => setEditDueDate(e.target.value)}
                    className="w-full p-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <button
                onClick={handleSave}
                disabled={isSaving}
                className="w-full py-4 bg-primary text-white rounded-2xl font-bold text-lg shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity flex items-center justify-center space-x-2"
              >
                {isSaving ? <Loader2 className="w-6 h-6 animate-spin" /> : <><Check className="w-5 h-5" /> <span>Save Changes</span></>}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Calculate Due Date Modal */}
      <AnimatePresence>
        {isCalculating && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[70] flex items-end sm:items-center justify-center p-4">
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="bg-white w-full max-w-md rounded-t-[32px] sm:rounded-[32px] p-8 space-y-6 shadow-2xl"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold text-slate-900">Calculate Due Date</h3>
                <button onClick={() => setIsCalculating(false)} className="p-2 text-slate-400 hover:text-slate-600">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                <p className="text-sm text-slate-500">
                  Enter the first day of your last menstrual period (LMP) to estimate your due date.
                </p>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">First Day of LMP</label>
                  <input 
                    type="date" 
                    value={lmpDate}
                    onChange={(e) => setLmpDate(e.target.value)}
                    className="w-full p-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <button
                onClick={handleCalculateDueDate}
                disabled={!lmpDate}
                className="w-full py-4 bg-primary text-white rounded-2xl font-bold text-lg shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                Calculate
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Generic Info Modal */}
      <AnimatePresence>
        {activeModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60] flex items-end sm:items-center justify-center p-4">
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="bg-white w-full max-w-md rounded-t-[32px] sm:rounded-[32px] p-8 space-y-6 shadow-2xl"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold text-slate-900 capitalize">{activeModal.replace('-', ' ')}</h3>
                <button onClick={() => setActiveModal(null)} className="p-2 text-slate-400 hover:text-slate-600">
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="py-8 text-center text-slate-500">
                <p>This feature is coming soon!</p>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                className="w-full py-4 bg-slate-100 text-slate-700 rounded-2xl font-bold text-lg hover:bg-slate-200 transition-colors"
              >
                Close
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Menu Sections */}
      <div className="space-y-6">
        <MenuSection title="Medical Info">
          <MenuItem 
            icon={<Heart className="text-red-400" />} 
            title="Health Records" 
            onClick={() => { hapticFeedback.light(); setScreen('track'); }}
          />
          <MenuItem 
            icon={<Activity className="text-blue-400" />} 
            title="Symptom History" 
            onClick={() => { hapticFeedback.light(); setScreen('track'); }}
          />
        </MenuSection>

        <MenuSection title="Settings">
          <MenuItem 
            icon={<Bell className="text-orange-400" />} 
            title="Notifications" 
            badge="3" 
            onClick={() => { hapticFeedback.light(); setActiveModal('notifications'); }}
          />
          <MenuItem 
            icon={<Shield className="text-green-400" />} 
            title="Privacy & Security" 
            onClick={() => { hapticFeedback.light(); setActiveModal('privacy-security'); }}
          />
          <MenuItem 
            icon={<Globe className="text-indigo-400" />} 
            title="Language" 
            value="English" 
            onClick={() => { hapticFeedback.light(); setActiveModal('language'); }}
          />
        </MenuSection>

        <button 
          onClick={handleLogout}
          className="w-full flex items-center justify-center space-x-2 p-4 rounded-2xl text-red-500 font-bold bg-red-50 hover:bg-red-100 transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span>Log Out</span>
        </button>
      </div>
    </div>
  );
}

function MenuSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2">{title}</h3>
      <div className="glass-card rounded-3xl overflow-hidden">
        {children}
      </div>
    </div>
  );
}

function MenuItem({ icon, title, value, badge, onClick }: { icon: any; title: string; value?: string; badge?: string; onClick?: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-none"
    >
      <div className="flex items-center space-x-4">
        <div className="p-2 rounded-xl bg-white shadow-sm">
          {React.cloneElement(icon as React.ReactElement<any>, { className: cn("w-5 h-5", (icon as any).props.className) })}
        </div>
        <span className="font-bold text-slate-700 text-sm">{title}</span>
      </div>
      <div className="flex items-center space-x-2">
        {value && <span className="text-xs text-slate-400 font-medium">{value}</span>}
        {badge && <span className="bg-primary text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{badge}</span>}
        <ChevronRight className="w-4 h-4 text-slate-300" />
      </div>
    </button>
  );
}
