import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, Plus, MapPin, Clock, X, Trash2, CheckCircle2, Circle, Heart } from 'lucide-react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, Timestamp, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { cn } from '@/src/lib/utils';
import { Appointment } from '../types';
import { hapticFeedback } from '../lib/haptics';

const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export const PREGNANCY_MILESTONES = [
  { 
    week: 8, 
    title: "First Ultrasound & Checkup", 
    type: "ultrasound", 
    description: "Confirm heartbeat and date.",
    precautions: ["Avoid raw fish and unpasteurized cheese", "Limit caffeine to <200mg/day"],
    medicines: ["Prenatal vitamins with 400mcg Folic Acid"]
  },
  { 
    week: 12, 
    title: "NIPT / First Trimester Screen", 
    type: "lab", 
    description: "Genetic screening and nuchal translucency.",
    precautions: ["Stay hydrated", "Gentle exercise like walking"],
    medicines: ["Continue Prenatal vitamins"]
  },
  { 
    week: 16, 
    title: "Routine Checkup", 
    type: "checkup", 
    description: "Check baby's growth and heartbeat.",
    precautions: ["Sleep on your side", "Monitor for unusual discharge"],
    medicines: ["Iron supplements if prescribed"]
  },
  { 
    week: 20, 
    title: "Anatomy Scan (Ultrasound)", 
    type: "ultrasound", 
    description: "Detailed check of baby's organs.",
    precautions: ["Wear comfortable shoes", "Stretch regularly to avoid cramps"],
    medicines: ["Continue Prenatal vitamins"]
  },
  { 
    week: 24, 
    title: "Glucose Screening Test", 
    type: "lab", 
    description: "Screening for gestational diabetes.",
    precautions: ["Eat small, frequent meals", "Watch sugar intake"],
    medicines: ["Continue Prenatal vitamins"]
  },
  { 
    week: 28, 
    title: "Routine Checkup & Rhogam", 
    type: "checkup", 
    description: "Check growth, blood pressure, and Rh status.",
    precautions: ["Count baby's kicks daily", "Watch for swelling in hands/feet"],
    medicines: ["Rhogam injection if Rh-negative"]
  },
  { 
    week: 32, 
    title: "Routine Checkup", 
    type: "checkup", 
    description: "Monitor baby's position and growth.",
    precautions: ["Pack your hospital bag", "Practice breathing exercises"],
    medicines: ["Continue Prenatal vitamins"]
  },
  { 
    week: 36, 
    title: "GBS Swab & Checkup", 
    type: "lab", 
    description: "Group B Strep test and birth plan discussion.",
    precautions: ["Finalize birth plan", "Install car seat"],
    medicines: ["Continue Prenatal vitamins"]
  },
  { 
    week: 38, 
    title: "Weekly Checkup", 
    type: "checkup", 
    description: "Cervical check and monitor for labor signs.",
    precautions: ["Rest as much as possible", "Monitor for contractions"],
    medicines: ["Continue Prenatal vitamins"]
  },
  { 
    week: 40, 
    title: "Due Date Checkup", 
    type: "checkup", 
    description: "Discuss induction if baby hasn't arrived.",
    precautions: ["Stay close to home", "Keep hospital bag ready"],
    medicines: ["Continue Prenatal vitamins"]
  },
];

interface CalendarProps {
  profile: any;
}

export default function Calendar({ profile }: CalendarProps) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  
  // Form states
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');
  const [type, setType] = useState<'checkup' | 'ultrasound' | 'lab' | 'other'>('checkup');
  const [activeTab, setActiveTab] = useState<'calendar' | 'milestones'>('calendar');

  const completedMilestones: number[] = profile?.completedMilestones || [];
  
  let currentWeek = profile?.currentWeek || 18;
  const dueDateStr = profile?.dueDate;
  if (dueDateStr) {
    const today = new Date();
    const due = new Date(dueDateStr);
    const diffTime = due.getTime() - today.getTime();
    const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const daysPregnant = 280 - daysRemaining;
    currentWeek = Math.max(1, Math.min(42, Math.floor(daysPregnant / 7)));
  }

  const toggleMilestone = async (week: number) => {
    if (!auth.currentUser) return;
    hapticFeedback.light();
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

  useEffect(() => {
    if (!auth.currentUser) return;
    const userId = auth.currentUser.uid;

    const q = query(
      collection(db, `users/${userId}/appointments`),
      orderBy('date', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setAppointments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Appointment)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, `users/${userId}/appointments`));

    return () => unsubscribe();
  }, []);

  const handleAddAppointment = async () => {
    if (!auth.currentUser || !title || !date || !time) return;
    const userId = auth.currentUser.uid;

    try {
      const dateTime = new Date(`${date}T${time}`);
      await addDoc(collection(db, `users/${userId}/appointments`), {
        uid: userId,
        title,
        date: Timestamp.fromDate(dateTime),
        location,
        type,
        notes: ''
      });
      setShowAddModal(false);
      // Reset
      setTitle('');
      setDate('');
      setTime('');
      setLocation('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${userId}/appointments`);
    }
  };

  const deleteAppointment = async (id: string) => {
    if (!auth.currentUser) return;
    try {
      await deleteDoc(doc(db, `users/${auth.currentUser.uid}/appointments`, id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${auth.currentUser.uid}/appointments/${id}`);
    }
  };

  return (
    <div className="space-y-8 pb-32">
      {/* Header */}
      <header className="flex justify-between items-center px-2">
        <h1 className="text-2xl font-bold text-slate-900">Schedule</h1>
        <button 
          onClick={() => setShowAddModal(true)}
          className="p-2 rounded-xl bg-primary/10 text-primary"
        >
          <Plus className="w-6 h-6" />
        </button>
      </header>

      {/* Tabs */}
      <div className="flex bg-slate-100 p-1 rounded-2xl mx-2">
        <button
          onClick={() => setActiveTab('calendar')}
          className={cn(
            "flex-1 py-2 text-sm font-bold rounded-xl transition-all",
            activeTab === 'calendar' ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
          )}
        >
          Calendar
        </button>
        <button
          onClick={() => setActiveTab('milestones')}
          className={cn(
            "flex-1 py-2 text-sm font-bold rounded-xl transition-all",
            activeTab === 'milestones' ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
          )}
        >
          Milestones
        </button>
      </div>

      {activeTab === 'calendar' ? (
        <>
          {/* Weekly Advice Section */}
          <div className="glass-card rounded-3xl p-6 bg-primary/5 border border-primary/10 mx-2">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 rounded-xl bg-primary text-white">
                <Heart className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Week {currentWeek} Advice</h3>
                <p className="text-xs text-slate-500">Expert medical guidance</p>
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-primary uppercase tracking-wider">Precautions</h4>
                <ul className="space-y-1">
                  {(PREGNANCY_MILESTONES.find(m => m.week >= currentWeek)?.precautions || ["Stay hydrated", "Get plenty of rest"]).map((p, i) => (
                    <li key={i} className="text-sm text-slate-600 flex items-start space-x-2">
                      <span className="mt-1.5 w-1 h-1 rounded-full bg-primary flex-shrink-0" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-secondary uppercase tracking-wider">Recommended Medicines</h4>
                <ul className="space-y-1">
                  {(PREGNANCY_MILESTONES.find(m => m.week >= currentWeek)?.medicines || ["Prenatal vitamins"]).map((m, i) => (
                    <li key={i} className="text-sm text-slate-600 flex items-start space-x-2">
                      <span className="mt-1.5 w-1 h-1 rounded-full bg-secondary flex-shrink-0" />
                      <span>{m}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Monthly View */}
          <div className="glass-card rounded-3xl p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900">April 2026</h3>
          <div className="flex space-x-2">
            <button className="p-2 rounded-xl hover:bg-slate-50 transition-colors">
              <ChevronLeft className="w-5 h-5 text-slate-400" />
            </button>
            <button className="p-2 rounded-xl hover:bg-slate-50 transition-colors">
              <ChevronRight className="w-5 h-5 text-slate-400" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {days.map((day, i) => (
            <div key={i} className="text-center text-xs font-bold text-slate-400 py-2">
              {day}
            </div>
          ))}
          {Array.from({ length: 30 }).map((_, i) => {
            const dayNum = i + 1;
            const isToday = dayNum === 2;
            const hasEvent = appointments.some(apt => {
              const aptDate = apt.date?.toDate ? apt.date.toDate() : null;
              return aptDate && aptDate.getDate() === dayNum && aptDate.getMonth() === 3; // April
            });
            return (
              <motion.button
                key={i}
                whileTap={{ scale: 0.9 }}
                className={cn(
                  "aspect-square rounded-xl flex flex-col items-center justify-center relative transition-all duration-300",
                  isToday ? "bg-primary text-white shadow-lg shadow-primary/20" : "hover:bg-slate-50 text-slate-700"
                )}
              >
                <span className="text-sm font-semibold">{dayNum}</span>
                {hasEvent && !isToday && (
                  <div className="absolute bottom-1.5 w-1 h-1 bg-primary rounded-full" />
                )}
              </motion.button>
            );
          })}
        </div>
      </div>

          {/* Upcoming Appointments */}
          <div className="space-y-4">
            <h3 className="font-bold text-slate-900 px-2">Upcoming Visits</h3>
            <div className="space-y-4">
              {appointments.length === 0 && <p className="text-center text-slate-400 py-4">No appointments scheduled.</p>}
              {appointments.map((apt) => (
                <motion.div
                  key={apt.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass-card p-5 rounded-3xl space-y-4 group"
                >
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <h4 className="font-bold text-slate-900">{apt.title}</h4>
                      <div className="flex items-center text-slate-400 text-xs space-x-3">
                        <div className="flex items-center space-x-1">
                          <Clock className="w-3 h-3" />
                          <span>
                            {apt.date?.toDate ? apt.date.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Pending...'}
                          </span>
                        </div>
                        {apt.location && (
                          <div className="flex items-center space-x-1">
                            <MapPin className="w-3 h-3" />
                            <span>{apt.location}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end space-y-2">
                      <div className={cn(
                        "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                        apt.type === 'checkup' ? "bg-secondary/10 text-secondary" : "bg-peach/30 text-orange-600"
                      )}>
                        {apt.type}
                      </div>
                      <button 
                        onClick={() => deleteAppointment(apt.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-slate-300 hover:text-red-500 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <button className="w-full py-3 rounded-2xl border border-slate-100 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
                    View Details
                  </button>
                </motion.div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="space-y-4">
          <div className="px-2">
            <h3 className="font-bold text-slate-900">Clinical Milestones</h3>
            <p className="text-sm text-slate-500">Track your recommended tests and checkups.</p>
          </div>
          <div className="space-y-3">
            {PREGNANCY_MILESTONES.map((milestone) => {
              const isPast = currentWeek >= milestone.week;
              const isCompleted = completedMilestones.includes(milestone.week);
              const isCurrent = currentWeek >= milestone.week - 1 && currentWeek <= milestone.week + 1;

              return (
                <motion.div
                  key={milestone.week}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "glass-card p-4 rounded-3xl flex items-start space-x-4 transition-all",
                    isCompleted ? "opacity-60" : isCurrent ? "border-2 border-primary/30 shadow-lg shadow-primary/10" : ""
                  )}
                >
                  <button 
                    onClick={() => toggleMilestone(milestone.week)}
                    className={cn(
                      "mt-1 rounded-full transition-colors",
                      isCompleted ? "text-primary" : isPast ? "text-red-400" : "text-slate-300 hover:text-primary"
                    )}
                  >
                    {isCompleted ? <CheckCircle2 className="w-6 h-6" /> : <Circle className="w-6 h-6" />}
                  </button>
                  <div className="flex-1 space-y-1">
                    <div className="flex justify-between items-start">
                      <h4 className={cn("font-bold", isCompleted ? "text-slate-500 line-through" : "text-slate-900")}>
                        {milestone.title}
                      </h4>
                      <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-1 rounded-full">
                        Week {milestone.week}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500">{milestone.description}</p>
                    {isPast && !isCompleted && (
                      <p className="text-xs font-bold text-red-500 mt-2">Overdue</p>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add Appointment Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60] flex items-end sm:items-center justify-center p-4">
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="bg-white w-full max-w-md rounded-t-[32px] sm:rounded-[32px] p-8 space-y-6 shadow-2xl"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold text-slate-900">Add Appointment</h3>
                <button onClick={() => setShowAddModal(false)} className="p-2 text-slate-400 hover:text-slate-600">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Title</label>
                  <input 
                    type="text" 
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Ultrasound"
                    className="w-full p-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">Date</label>
                    <input 
                      type="date" 
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full p-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">Time</label>
                    <input 
                      type="time" 
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-full p-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Location</label>
                  <input 
                    type="text" 
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. City Hospital"
                    className="w-full p-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['checkup', 'ultrasound', 'lab', 'other'] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => setType(t)}
                        className={cn(
                          "py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all",
                          type === t ? "bg-primary text-white" : "bg-slate-50 text-slate-500"
                        )}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                onClick={handleAddAppointment}
                className="w-full py-4 bg-primary text-white rounded-2xl font-bold text-lg shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity"
              >
                Schedule
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
