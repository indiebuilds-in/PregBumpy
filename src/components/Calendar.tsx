import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus, Clock, MapPin, CheckCircle2, Circle, X, CalendarDays, Trash2 } from 'lucide-react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, updateDoc, doc, deleteDoc, where, Timestamp } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { Appointment } from '../types';
import { cn } from '@/src/lib/utils';
import { hapticFeedback } from '../lib/haptics';

export default function Calendar() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewDate, setViewDate] = useState(new Date());
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newAppt, setNewAppt] = useState({ title: '', time: '10:00', location: '', type: 'checkup' });
  const [visitTab, setVisitTab] = useState<'upcoming' | 'completed'>('upcoming');

  useEffect(() => {
    if (!auth.currentUser) return;
    const userId = auth.currentUser.uid;
    const q = query(collection(db, `users/${userId}/appointments`), orderBy('date', 'asc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setAppointments(snapshot.docs.map(doc => {
        const data = doc.data();
        return { 
          id: doc.id, 
          ...data,
          date: data.date instanceof Timestamp ? data.date.toDate().toISOString().split('T')[0] : data.date
        } as Appointment;
      }));
    }, (err) => handleFirestoreError(err, OperationType.LIST, `users/${userId}/appointments`));

    return () => unsubscribe();
  }, []);

  const weekDays = useMemo(() => {
    const days = [];
    const start = new Date(viewDate);
    start.setDate(viewDate.getDate() - viewDate.getDay());
    
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      days.push(d);
    }
    return days;
  }, [viewDate]);

  const handleAddAppointment = async () => {
    if (!auth.currentUser || !newAppt.title) return;
    const userId = auth.currentUser.uid;
    hapticFeedback.medium();
    
    try {
      const dateStr = selectedDate.toISOString().split('T')[0];
      const dateTime = new Date(`${dateStr}T${newAppt.time}`);
      
      await addDoc(collection(db, `users/${userId}/appointments`), {
        uid: userId,
        title: newAppt.title,
        date: Timestamp.fromDate(dateTime),
        time: newAppt.time,
        location: newAppt.location,
        type: newAppt.type,
        completed: false,
        createdAt: serverTimestamp()
      });
      setIsAdding(false);
      setNewAppt({ title: '', time: '10:00', location: '', type: 'checkup' });
      hapticFeedback.success();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${userId}/appointments`);
    }
  };

  const toggleAppointment = async (appt: Appointment) => {
    if (!auth.currentUser) return;
    hapticFeedback.light();
    try {
      await updateDoc(doc(db, `users/${auth.currentUser.uid}/appointments`, appt.id), {
        completed: !appt.completed
      });
      hapticFeedback.success();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${auth.currentUser.uid}/appointments`);
    }
  };

  const deleteAppointment = async (id: string) => {
    if (!auth.currentUser) return;
    hapticFeedback.medium();
    try {
      await deleteDoc(doc(db, `users/${auth.currentUser.uid}/appointments`, id));
      hapticFeedback.success();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${auth.currentUser.uid}/appointments`);
    }
  };

  const filteredAppointments = appointments.filter(a => {
    const isUpcoming = visitTab === 'upcoming' ? !a.completed : a.completed;
    return isUpcoming;
  });

  const hasEvent = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return appointments.some(a => a.date === dateStr);
  };

  return (
    <div className="space-y-8 pb-24">
      <header className="flex justify-between items-center px-2">
        <h2 className="text-2xl font-bold text-slate-900">Calendar</h2>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => setIsAdding(true)}
          className="p-3 rounded-2xl bg-primary text-white shadow-lg shadow-primary/20"
        >
          <Plus className="w-6 h-6" />
        </motion.button>
      </header>

      {/* Week Strip (Point 9) */}
      <div className="glass-card rounded-[40px] p-6 space-y-6">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-slate-900">
            {viewDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
          </h3>
          <div className="flex space-x-2">
            <button 
              onClick={() => {
                const d = new Date(viewDate);
                d.setDate(d.getDate() - 7);
                setViewDate(d);
              }}
              className="p-2 rounded-xl hover:bg-slate-100"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button 
              onClick={() => {
                const d = new Date(viewDate);
                d.setDate(d.getDate() + 7);
                setViewDate(d);
              }}
              className="p-2 rounded-xl hover:bg-slate-100"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex justify-between">
          {weekDays.map((date, i) => {
            const isSelected = date.toDateString() === selectedDate.toDateString();
            const isToday = date.toDateString() === new Date().toDateString();
            const event = hasEvent(date);
            
            return (
              <button
                key={i}
                onClick={() => setSelectedDate(date)}
                className="flex flex-col items-center space-y-2 group"
              >
                <span className="text-[10px] font-bold text-slate-400 uppercase">{date.toLocaleString('default', { weekday: 'short' })}</span>
                <div className={cn(
                  "w-10 h-14 rounded-2xl flex flex-col items-center justify-center transition-all relative",
                  isSelected ? "bg-primary text-white shadow-lg shadow-primary/20 scale-110" : 
                  isToday ? "bg-primary/10 text-primary" : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                )}>
                  <span className="text-sm font-bold">{date.getDate()}</span>
                  {event && (
                    <div className={cn(
                      "w-1 h-1 rounded-full mt-1",
                      isSelected ? "bg-white" : "bg-primary"
                    )} />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Upcoming Visits (Point 10) */}
      <div className="space-y-4">
        <div className="flex justify-between items-center px-2">
          <h3 className="text-lg font-bold text-slate-900">Visits</h3>
          <div className="flex p-1 bg-slate-100 rounded-xl">
            {(['upcoming', 'completed'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setVisitTab(tab)}
                className={cn(
                  "px-4 py-1.5 text-[10px] font-bold rounded-lg transition-all capitalize",
                  visitTab === tab ? "bg-white text-primary shadow-sm" : "text-slate-400"
                )}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {filteredAppointments.length === 0 ? (
            <div className="text-center py-12 glass-card rounded-[32px]">
              <CalendarDays className="w-12 h-12 text-slate-200 mx-auto mb-3" />
              <p className="text-slate-400 text-sm italic">No {visitTab} visits found.</p>
            </div>
          ) : (
            filteredAppointments.map((appt) => (
              <motion.div
                key={appt.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "glass-card p-5 rounded-[32px] flex items-start space-x-4 border border-white",
                  appt.completed && "opacity-60 grayscale-[0.5]"
                )}
              >
                <button onClick={() => toggleAppointment(appt)} className="mt-1">
                  {appt.completed ? (
                    <CheckCircle2 className="w-6 h-6 text-green-500" />
                  ) : (
                    <Circle className="w-6 h-6 text-slate-300" />
                  )}
                </button>
                <div className="flex-1 space-y-2">
                  <div className="flex justify-between items-start">
                    <h4 className={cn("font-bold text-slate-900", appt.completed && "line-through text-slate-500")}>
                      {appt.title}
                    </h4>
                    <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-1 rounded-full">
                      {appt.type}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-[11px] text-slate-500 font-medium">
                    <div className="flex items-center space-x-1">
                      <Clock className="w-3 h-3" />
                      <span>{appt.date} • {appt.time}</span>
                    </div>
                    {appt.location && (
                      <div className="flex items-center space-x-1">
                        <MapPin className="w-3 h-3" />
                        <span>{appt.location}</span>
                      </div>
                    )}
                  </div>
                </div>
                <button onClick={() => deleteAppointment(appt.id)} className="text-slate-300 hover:text-red-400">
                  <Trash2 className="w-4 h-4" />
                </button>
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Add Appointment Modal */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-sm bg-white rounded-[40px] p-8 shadow-2xl space-y-6"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold text-slate-900">New Visit</h3>
                <button onClick={() => setIsAdding(false)} className="p-2 text-slate-400">
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Title</label>
                  <input
                    type="text"
                    value={newAppt.title}
                    onChange={(e) => setNewAppt({ ...newAppt, title: e.target.value })}
                    placeholder="Regular Checkup"
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400 uppercase">Time</label>
                    <input
                      type="time"
                      value={newAppt.time}
                      onChange={(e) => setNewAppt({ ...newAppt, time: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400 uppercase">Type</label>
                    <select
                      value={newAppt.type}
                      onChange={(e) => setNewAppt({ ...newAppt, type: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 focus:outline-none"
                    >
                      <option value="checkup">Checkup</option>
                      <option value="ultrasound">Ultrasound</option>
                      <option value="lab">Lab Test</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Location</label>
                  <input
                    type="text"
                    value={newAppt.location}
                    onChange={(e) => setNewAppt({ ...newAppt, location: e.target.value })}
                    placeholder="City Hospital"
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 focus:outline-none"
                  />
                </div>
              </div>

              <button
                onClick={handleAddAppointment}
                disabled={!newAppt.title}
                className="w-full py-4 bg-primary text-white rounded-2xl font-bold shadow-lg shadow-primary/20 disabled:opacity-50"
              >
                Schedule Visit
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
