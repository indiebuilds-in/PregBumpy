import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Settings, LogOut, Camera, Phone, MapPin, Calendar, Heart, Shield, ChevronRight, Edit2, Save, X, Activity, UserPlus, Calculator, Loader2, Check } from 'lucide-react';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { UserProfile } from '../types';
import { cn } from '@/src/lib/utils';
import { hapticFeedback } from '../lib/haptics';
import { getDueDateFromLMP, calculatePregnancyStats } from '../lib/pregnancyUtils';

export default function Profile({ profile: initialProfile }: { profile: UserProfile | null }) {
  const [profile, setProfile] = useState<UserProfile | null>(initialProfile);
  const [isEditing, setIsEditing] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [editData, setEditData] = useState<Partial<UserProfile>>({});
  const [lmpDate, setLmpDate] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!auth.currentUser) return;
    const userId = auth.currentUser.uid;

    const unsubscribe = onSnapshot(doc(db, 'users', userId), (doc) => {
      if (doc.exists()) {
        const data = doc.data() as UserProfile;
        setProfile(data);
        if (!isEditing) setEditData(data);
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, `users/${userId}`));

    return () => unsubscribe();
  }, [isEditing]);

  const handleUpdateProfile = async () => {
    if (!auth.currentUser) return;
    setIsSaving(true);
    hapticFeedback.medium();
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid), editData);
      setIsEditing(false);
      hapticFeedback.success();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${auth.currentUser.uid}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditData(prev => ({ ...prev, photoURL: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCalculateDueDate = () => {
    if (!lmpDate) return;
    const calculatedDueDate = getDueDateFromLMP(lmpDate);
    const stats = calculatePregnancyStats(calculatedDueDate);
    
    setEditData(prev => ({ 
      ...prev, 
      dueDate: calculatedDueDate,
      currentWeek: stats.currentWeek
    }));
    setIsCalculating(false);
    hapticFeedback.success();
  };

  if (!profile) return null;

  return (
    <div className="space-y-8 pb-32">
      <header className="flex justify-between items-center px-2">
        <h2 className="text-2xl font-bold text-slate-900">My Profile</h2>
        <div className="flex space-x-2">
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => {
              if (isEditing) {
                handleUpdateProfile();
              } else {
                setIsEditing(true);
              }
            }}
            className={cn(
              "p-3 rounded-2xl shadow-lg transition-all",
              isEditing ? "bg-green-500 text-white shadow-green-500/20" : "bg-white text-slate-900 shadow-slate-200/50"
            )}
          >
            {isEditing ? <Save className="w-5 h-5" /> : <Edit2 className="w-5 h-5" />}
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => signOut(auth)}
            className="p-3 rounded-2xl bg-white text-red-500 shadow-lg shadow-slate-200/50"
          >
            <LogOut className="w-5 h-5" />
          </motion.button>
        </div>
      </header>

      {/* Profile Header */}
      <div className="flex flex-col items-center space-y-4">
        <div className="relative">
          <div className="w-32 h-32 rounded-[48px] bg-peach/20 overflow-hidden border-4 border-white shadow-xl">
            {editData.photoURL || profile.photoURL ? (
              <img 
                src={editData.photoURL || profile.photoURL} 
                alt="Profile" 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-primary">
                <User className="w-12 h-12" />
              </div>
            )}
          </div>
          {isEditing && (
            <motion.button
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-0 right-0 p-3 bg-primary text-white rounded-2xl shadow-lg border-4 border-white"
            >
              <Camera className="w-5 h-5" />
            </motion.button>
          )}
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handlePhotoUpload} 
            className="hidden" 
            accept="image/*"
          />
        </div>
        <div className="text-center">
          <h3 className="text-2xl font-bold text-slate-900">{profile.displayName}</h3>
          <p className="text-slate-400 font-medium">{profile.email}</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 px-2">
        <div className="glass-card p-5 rounded-[32px] border border-white text-center space-y-1">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Pregnancy Week</p>
          <p className="text-2xl font-bold text-primary">Week {profile.currentWeek || 18}</p>
        </div>
        <div className="glass-card p-5 rounded-[32px] border border-white text-center space-y-1">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Due Date</p>
          <p className="text-2xl font-bold text-slate-900">
            {profile.dueDate ? new Date(profile.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '--'}
          </p>
        </div>
      </div>

      {/* Info Sections */}
      <div className="space-y-6 px-2">
        <ProfileSection title="Personal Information" icon={<User className="w-5 h-5" />}>
          <InfoField 
            label="Display Name" 
            value={editData.displayName} 
            isEditing={isEditing} 
            onChange={(v) => setEditData(prev => ({ ...prev, displayName: v }))}
            placeholder="Your name"
          />
          <InfoField 
            label="Mother's Age" 
            value={editData.age} 
            isEditing={isEditing} 
            onChange={(v) => setEditData(prev => ({ ...prev, age: parseInt(v) || 0 }))}
            placeholder="Enter age"
          />
          <InfoField 
            label="Blood Group" 
            value={editData.bloodGroup} 
            isEditing={isEditing} 
            onChange={(v) => setEditData(prev => ({ ...prev, bloodGroup: v }))}
            placeholder="e.g. O+"
          />
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium text-slate-500">Due Date</span>
            {isEditing ? (
              <div className="flex items-center space-x-2">
                <button 
                  onClick={() => setIsCalculating(true)}
                  className="p-1 text-primary hover:bg-primary/10 rounded-lg transition-colors"
                >
                  <Calculator className="w-4 h-4" />
                </button>
                <input
                  type="date"
                  value={editData.dueDate || ''}
                  onChange={(e) => setEditData(prev => ({ ...prev, dueDate: e.target.value }))}
                  className="text-sm font-bold text-slate-900 text-right bg-slate-50 rounded-lg px-2 py-1 focus:outline-none"
                />
              </div>
            ) : (
              <span className="text-sm font-bold text-slate-900">{profile.dueDate || '--'}</span>
            )}
          </div>
          <InfoField 
            label="Pregnancy Type" 
            value={editData.pregnancyType} 
            isEditing={isEditing} 
            onChange={(v) => setEditData(prev => ({ ...prev, pregnancyType: v }))}
            placeholder="e.g. Normal, IVF"
          />
        </ProfileSection>

        <ProfileSection title="Medical Contacts" icon={<Activity className="w-5 h-5" />}>
          <InfoField 
            label="Doctor Name" 
            value={editData.doctorName} 
            isEditing={isEditing} 
            onChange={(v) => setEditData(prev => ({ ...prev, doctorName: v }))}
            placeholder="Dr. Smith"
          />
          <InfoField 
            label="Hospital Name" 
            value={editData.hospitalName} 
            isEditing={isEditing} 
            onChange={(v) => setEditData(prev => ({ ...prev, hospitalName: v }))}
            placeholder="City General"
          />
          <InfoField 
            label="Emergency Contact" 
            value={editData.emergencyContact} 
            isEditing={isEditing} 
            onChange={(v) => setEditData(prev => ({ ...prev, emergencyContact: v }))}
            placeholder="+1 234 567 890"
          />
        </ProfileSection>

        <ProfileSection title="Health Conditions" icon={<Shield className="w-5 h-5" />}>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Known Conditions</label>
            {isEditing ? (
              <textarea
                value={editData.conditions || ''}
                onChange={(e) => setEditData(prev => ({ ...prev, conditions: e.target.value }))}
                placeholder="Any allergies or health conditions?"
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 focus:outline-none h-24 resize-none text-sm"
              />
            ) : (
              <p className="text-sm text-slate-600 leading-relaxed">
                {profile.conditions || 'No conditions reported.'}
              </p>
            )}
          </div>
        </ProfileSection>
      </div>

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

      {isSaving && (
        <div className="fixed inset-0 bg-white/50 backdrop-blur-sm z-[100] flex items-center justify-center">
          <Loader2 className="w-12 h-12 text-primary animate-spin" />
        </div>
      )}
    </div>
  );
}

function ProfileSection({ title, icon, children }: { title: string; icon: any; children: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center space-x-3 px-2">
        <div className="p-2 rounded-xl bg-primary/10 text-primary">
          {icon}
        </div>
        <h4 className="font-bold text-slate-900">{title}</h4>
      </div>
      <div className="glass-card rounded-[32px] p-6 space-y-4 border border-white">
        {children}
      </div>
    </div>
  );
}

function InfoField({ label, value, isEditing, onChange, placeholder }: { label: string; value: any; isEditing: boolean; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-sm font-medium text-slate-500">{label}</span>
      {isEditing ? (
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="text-sm font-bold text-slate-900 text-right bg-slate-50 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary/20"
        />
      ) : (
        <span className="text-sm font-bold text-slate-900">{value || '--'}</span>
      )}
    </div>
  );
}
