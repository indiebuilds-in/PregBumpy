import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, Plus, MapPin, Clock, X, Trash2 } from 'lucide-react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, Timestamp } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { cn } from '@/src/lib/utils';
import { Appointment } from '../types';

const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function Calendar() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  
  // Form states
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');
  const [type, setType] = useState<'checkup' | 'ultrasound' | 'lab' | 'other'>('checkup');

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
        <h1 className="text-2xl font-bold text-slate-900">Calendar</h1>
        <button 
          onClick={() => setShowAddModal(true)}
          className="p-2 rounded-xl bg-primary/10 text-primary"
        >
          <Plus className="w-6 h-6" />
        </button>
      </header>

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
