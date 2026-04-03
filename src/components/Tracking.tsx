import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, ChevronRight, Activity, Scale, Smile, X, Loader2, Trash2 } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { cn } from '@/src/lib/utils';
import { SymptomLog, WeightLog, MoodLog } from '../types';
import { hapticFeedback } from '../lib/haptics';

const MOOD_EMOJIS = ['😭', '😔', '😫', '😠', '😐', '😌', '😊', '🥰', '🤩'];

export default function Tracking() {
  const [symptoms, setSymptoms] = useState<SymptomLog[]>([]);
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([]);
  const [moodLogs, setMoodLogs] = useState<MoodLog[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [logType, setLogType] = useState<'symptom' | 'weight' | 'mood'>('symptom');
  
  // Form states
  const [symptomName, setSymptomName] = useState('');
  const [severity, setSeverity] = useState<'low' | 'medium' | 'high'>('low');
  const [weight, setWeight] = useState('');
  const [selectedMood, setSelectedMood] = useState(2);

  useEffect(() => {
    if (!auth.currentUser) return;

    const userId = auth.currentUser.uid;

    // Symptoms subscription
    const symptomsQuery = query(
      collection(db, `users/${userId}/symptoms`),
      orderBy('timestamp', 'desc')
    );
    const unsubSymptoms = onSnapshot(symptomsQuery, (snapshot) => {
      setSymptoms(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SymptomLog)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, `users/${userId}/symptoms`));

    // Weight subscription
    const weightQuery = query(
      collection(db, `users/${userId}/weight`),
      orderBy('date', 'asc')
    );
    const unsubWeight = onSnapshot(weightQuery, (snapshot) => {
      setWeightLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as WeightLog)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, `users/${userId}/weight`));

    // Mood subscription
    const moodQuery = query(
      collection(db, `users/${userId}/mood`),
      orderBy('timestamp', 'desc')
    );
    const unsubMood = onSnapshot(moodQuery, (snapshot) => {
      setMoodLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MoodLog)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, `users/${userId}/mood`));

    return () => {
      unsubSymptoms();
      unsubWeight();
      unsubMood();
    };
  }, []);

  const handleAddLog = async () => {
    if (!auth.currentUser) return;
    const userId = auth.currentUser.uid;
    hapticFeedback.medium();

    try {
      if (logType === 'symptom') {
        await addDoc(collection(db, `users/${userId}/symptoms`), {
          uid: userId,
          name: symptomName,
          severity,
          timestamp: serverTimestamp()
        });
      } else if (logType === 'weight') {
        await addDoc(collection(db, `users/${userId}/weight`), {
          uid: userId,
          weight: parseFloat(weight),
          date: new Date().toISOString().split('T')[0]
        });
      } else if (logType === 'mood') {
        await addDoc(collection(db, `users/${userId}/mood`), {
          uid: userId,
          mood: selectedMood,
          timestamp: serverTimestamp()
        });
      }
      setShowAddModal(false);
      hapticFeedback.success();
      // Reset forms
      setSymptomName('');
      setWeight('');
    } catch (err) {
      hapticFeedback.error();
      handleFirestoreError(err, OperationType.CREATE, `users/${userId}/${logType}`);
    }
  };

  const deleteLog = async (id: string, type: string) => {
    if (!auth.currentUser) return;
    hapticFeedback.light();
    try {
      await deleteDoc(doc(db, `users/${auth.currentUser.uid}/${type}`, id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${auth.currentUser.uid}/${type}/${id}`);
    }
  };

  const chartData = weightLogs.map(log => ({
    date: log.date.split('-').slice(1).join('/'),
    weight: log.weight
  }));

  return (
    <div className="space-y-8 pb-32">
      {/* Header */}
      <header className="flex justify-between items-center px-2">
        <h1 className="text-2xl font-bold text-slate-900">Your Progress</h1>
        <div className="p-2 rounded-xl bg-white shadow-sm">
          <Activity className="w-6 h-6 text-primary" />
        </div>
      </header>

      {/* Weekly Timeline */}
      <div className="space-y-4">
        <div className="flex justify-between items-center px-2">
          <h3 className="font-bold text-slate-900">Weekly Timeline</h3>
          <span className="text-sm text-primary font-medium">Week 18 of 40</span>
        </div>
        <div className="flex space-x-3 overflow-x-auto pb-4 scrollbar-hide px-2">
          {[16, 17, 18, 19, 20].map((week) => (
            <motion.div
              key={week}
              whileTap={{ scale: 0.95 }}
              className={cn(
                "flex-shrink-0 w-16 h-20 rounded-2xl flex flex-col items-center justify-center space-y-1 transition-all duration-300",
                week === 18 ? "bg-primary text-white shadow-lg shadow-primary/20" : "bg-white text-slate-400"
              )}
            >
              <span className="text-xs font-medium">Week</span>
              <span className="text-xl font-bold">{week}</span>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Weight Tracker */}
      <div className="glass-card rounded-3xl p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-500">
              <Scale className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900">Weight Tracker</h3>
          </div>
          <span className="text-sm font-bold text-slate-900">
            {weightLogs.length > 0 ? `${weightLogs[weightLogs.length - 1].weight} kg` : '-- kg'}
          </span>
        </div>
        
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData.length > 0 ? chartData : [{ date: 'N/A', weight: 0 }]}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="date" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 12, fill: '#94a3b8' }}
              />
              <YAxis hide domain={['dataMin - 5', 'dataMax + 5']} />
              <Tooltip 
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
              />
              <Line 
                type="monotone" 
                dataKey="weight" 
                stroke="#4A90E2" 
                strokeWidth={3} 
                dot={{ r: 4, fill: '#4A90E2', strokeWidth: 2, stroke: '#fff' }}
                activeDot={{ r: 6, strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Symptoms Log */}
      <div className="space-y-4">
        <div className="flex justify-between items-center px-2">
          <h3 className="font-bold text-slate-900">Recent Symptoms</h3>
          <button className="text-sm text-primary font-medium flex items-center">
            View All <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-3">
          {symptoms.length === 0 && <p className="text-center text-slate-400 py-4">No symptoms logged yet.</p>}
          {symptoms.map((symptom) => (
            <motion.div
              key={symptom.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-card p-4 rounded-2xl flex items-center justify-between group"
            >
              <div className="flex items-center space-x-4">
                <div className={cn(
                  "p-2 rounded-xl",
                  symptom.severity === 'low' ? "bg-green-100 text-green-600" :
                  symptom.severity === 'medium' ? "bg-orange-100 text-orange-600" :
                  "bg-red-100 text-red-600"
                )}>
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">{symptom.name}</h4>
                  <p className="text-xs text-slate-400">
                    {symptom.timestamp?.toDate ? symptom.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Pending...'}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <span className={cn(
                  "text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider",
                  symptom.severity === 'low' ? "bg-green-100 text-green-600" :
                  symptom.severity === 'medium' ? "bg-orange-100 text-orange-600" :
                  "bg-red-100 text-red-600"
                )}>
                  {symptom.severity}
                </span>
                <button 
                  onClick={() => deleteLog(symptom.id, 'symptoms')}
                  className="opacity-0 group-hover:opacity-100 p-1 text-slate-300 hover:text-red-500 transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Mood Tracker */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-xl bg-peach/30 text-orange-600">
            <Smile className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900">How are you feeling?</h3>
        </div>
        <div className="flex flex-wrap justify-center gap-2 px-2">
          {MOOD_EMOJIS.map((emoji, i) => {
            const isSelected = moodLogs.length > 0 && moodLogs[0].mood === i;
            return (
              <motion.button
                key={i}
                whileHover={{ scale: 1.2 }}
                whileTap={{ scale: 0.9 }}
                onClick={async () => {
                  if (!auth.currentUser) return;
                  hapticFeedback.light();
                  try {
                    await addDoc(collection(db, `users/${auth.currentUser.uid}/mood`), {
                      uid: auth.currentUser.uid,
                      mood: i,
                      timestamp: serverTimestamp()
                    });
                    hapticFeedback.success();
                  } catch (err) {
                    hapticFeedback.error();
                    handleFirestoreError(err, OperationType.CREATE, `users/${auth.currentUser.uid}/mood`);
                  }
                }}
                className={cn(
                  "text-3xl p-2 rounded-2xl transition-colors",
                  isSelected ? "bg-primary/10" : "hover:bg-slate-50"
                )}
              >
                {emoji}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Floating Action Button */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setShowAddModal(true)}
        className="fixed bottom-24 right-6 w-14 h-14 bg-primary text-white rounded-full shadow-lg shadow-primary/30 flex items-center justify-center z-50"
      >
        <Plus className="w-8 h-8" />
      </motion.button>

      {/* Add Log Modal */}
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
                <h3 className="text-xl font-bold text-slate-900">Add New Log</h3>
                <button onClick={() => setShowAddModal(false)} className="p-2 text-slate-400 hover:text-slate-600">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex space-x-2 p-1 bg-slate-100 rounded-2xl">
                {(['symptom', 'weight', 'mood'] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => setLogType(type)}
                    className={cn(
                      "flex-1 py-2 text-sm font-bold rounded-xl transition-all",
                      logType === type ? "bg-white text-primary shadow-sm" : "text-slate-500"
                    )}
                  >
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </button>
                ))}
              </div>

              {logType === 'symptom' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">Symptom Name</label>
                    <input 
                      type="text" 
                      value={symptomName}
                      onChange={(e) => setSymptomName(e.target.value)}
                      placeholder="e.g. Nausea, Back Pain"
                      className="w-full p-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">Severity</label>
                    <div className="flex space-x-2">
                      {(['low', 'medium', 'high'] as const).map((s) => (
                        <button
                          key={s}
                          onClick={() => setSeverity(s)}
                          className={cn(
                            "flex-1 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all",
                            severity === s ? "bg-primary text-white" : "bg-slate-50 text-slate-500"
                          )}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {logType === 'weight' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">Current Weight (kg)</label>
                    <input 
                      type="number" 
                      step="0.1"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      placeholder="e.g. 64.5"
                      className="w-full p-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>
              )}

              {logType === 'mood' && (
                <div className="space-y-4">
                  <label className="text-sm font-bold text-slate-700 block text-center">How are you feeling right now?</label>
                  <div className="flex flex-wrap justify-center gap-2 px-2">
                    {MOOD_EMOJIS.map((emoji, i) => (
                      <button
                        key={i}
                        onClick={() => setSelectedMood(i)}
                        className={cn(
                          "text-4xl p-2 rounded-2xl transition-all",
                          selectedMood === i ? "bg-primary/10 scale-125" : "opacity-50"
                        )}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                onClick={handleAddLog}
                className="w-full py-4 bg-primary text-white rounded-2xl font-bold text-lg shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity"
              >
                Save Log
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
