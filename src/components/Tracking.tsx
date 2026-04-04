import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Activity, Scale, Heart, Droplets, Plus, ChevronRight, History, TrendingUp, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { collection, query, orderBy, limit, onSnapshot, addDoc, updateDoc, doc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { HealthLog, SymptomLog } from '../types';
import { cn } from '@/src/lib/utils';
import { hapticFeedback } from '../lib/haptics';
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

export default function Tracking({ activeTab: propActiveTab, setActiveTab: setPropActiveTab }: { activeTab?: 'health' | 'symptoms'; setActiveTab?: (tab: 'health' | 'symptoms') => void }) {
  const [internalActiveTab, setInternalActiveTab] = useState<'health' | 'symptoms'>('health');
  const [isLogging, setIsLogging] = useState(false);
  const [logType, setLogType] = useState<'weight' | 'bp' | 'heartbeat' | 'urine'>('weight');
  const [logValue, setLogValue] = useState('');
  const [logNotes, setLogNotes] = useState('');
  const [healthLogs, setHealthLogs] = useState<HealthLog[]>([]);
  const [symptoms, setSymptoms] = useState<SymptomLog[]>([]);
  const [editingLog, setEditingLog] = useState<HealthLog | null>(null);

  const currentActiveTab = propActiveTab || internalActiveTab;
  const setActiveTab = setPropActiveTab || setInternalActiveTab;

  useEffect(() => {
    if (!auth.currentUser) return;
    const userId = auth.currentUser.uid;

    const healthQ = query(collection(db, `users/${userId}/health`), orderBy('timestamp', 'desc'), limit(50));
    const unsubscribeHealth = onSnapshot(healthQ, (snapshot) => {
      setHealthLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as HealthLog)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, `users/${userId}/health`));

    const symptomsQ = query(collection(db, `users/${userId}/symptoms`), orderBy('timestamp', 'desc'), limit(50));
    const unsubscribeSymptoms = onSnapshot(symptomsQ, (snapshot) => {
      setSymptoms(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SymptomLog)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, `users/${userId}/symptoms`));

    return () => {
      unsubscribeHealth();
      unsubscribeSymptoms();
    };
  }, []);

  const handleAddLog = async () => {
    if (!auth.currentUser || !logValue) return;
    const userId = auth.currentUser.uid;
    hapticFeedback.medium();
    
    try {
      if (editingLog) {
        await updateDoc(doc(db, `users/${userId}/health`, editingLog.id), {
          value: logType === 'weight' || logType === 'heartbeat' ? parseFloat(logValue) : logValue,
          notes: logNotes,
          type: logType,
          unit: logType === 'weight' ? 'kg' : logType === 'heartbeat' ? 'bpm' : logType === 'bp' ? 'mmHg' : '',
        });
        setEditingLog(null);
      } else {
        await addDoc(collection(db, `users/${userId}/health`), {
          uid: userId,
          type: logType,
          value: logType === 'weight' || logType === 'heartbeat' ? parseFloat(logValue) : logValue,
          unit: logType === 'weight' ? 'kg' : logType === 'heartbeat' ? 'bpm' : logType === 'bp' ? 'mmHg' : '',
          notes: logNotes,
          timestamp: serverTimestamp()
        });
      }
      setIsLogging(false);
      setLogValue('');
      setLogNotes('');
      hapticFeedback.success();
    } catch (err) {
      handleFirestoreError(err, editingLog ? OperationType.UPDATE : OperationType.CREATE, `users/${userId}/health`);
    }
  };

  const handleEdit = (log: HealthLog) => {
    setEditingLog(log);
    setLogType(log.type as any);
    setLogValue(log.value.toString());
    setLogNotes(log.notes || '');
    setIsLogging(true);
  };

  const getChartData = (type: string) => {
    return [...healthLogs]
      .filter(l => l.type === type)
      .reverse()
      .map(l => ({
        id: l.id,
        date: l.timestamp instanceof Timestamp ? l.timestamp.toDate().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '',
        value: typeof l.value === 'number' ? l.value : parseFloat(l.value as string) || 0,
        original: l
      }));
  };

  const latestValue = (type: string) => {
    const logs = healthLogs.filter(l => l.type === type);
    return logs.length > 0 ? logs[0].value : '--';
  };

  const deleteLog = async (logId: string) => {
    if (!auth.currentUser) return;
    if (!window.confirm('Are you sure you want to delete this log?')) return;
    try {
      await deleteDoc(doc(db, `users/${auth.currentUser.uid}/health`, logId));
      hapticFeedback.success();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${auth.currentUser.uid}/health/${logId}`);
    }
  };

  return (
    <div className="space-y-8 pb-24">
      <header className="flex justify-between items-center px-2">
        <h2 className="text-2xl font-bold text-slate-900">Health Track</h2>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => { setEditingLog(null); setLogValue(''); setLogNotes(''); setIsLogging(true); }}
          className="p-3 rounded-2xl bg-primary text-white shadow-lg shadow-primary/20"
        >
          <Plus className="w-6 h-6" />
        </motion.button>
      </header>

      {/* Tabs */}
      <div className="flex bg-slate-100 p-1 rounded-2xl mx-2">
        <button
          onClick={() => setActiveTab('health')}
          className={cn(
            "flex-1 py-2 text-sm font-bold rounded-xl transition-all",
            currentActiveTab === 'health' ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
          )}
        >
          Mother's Physic
        </button>
        <button
          onClick={() => setActiveTab('symptoms')}
          className={cn(
            "flex-1 py-2 text-sm font-bold rounded-xl transition-all",
            currentActiveTab === 'symptoms' ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
          )}
        >
          Symptoms
        </button>
      </div>

      {currentActiveTab === 'health' ? (
        <div className="space-y-6">
          <HealthCard 
            title="Weight Tracker"
            value={latestValue('weight')}
            unit="kg"
            icon={<Scale className="w-5 h-5" />}
            color="primary"
            data={getChartData('weight')}
            onPointClick={(data) => handleEdit(data.original)}
          />

          <HealthCard 
            title="Blood Pressure"
            value={latestValue('bp')}
            unit="mmHg"
            icon={<Activity className="w-5 h-5" />}
            color="blue"
            data={getChartData('bp')}
            onPointClick={(data) => handleEdit(data.original)}
          />

          <HealthCard 
            title="Heart Rate"
            value={latestValue('heartbeat')}
            unit="bpm"
            icon={<Heart className="w-5 h-5" />}
            color="red"
            data={getChartData('heartbeat')}
            onPointClick={(data) => handleEdit(data.original)}
          />

          {/* Recent History List for easier editing */}
          <div className="space-y-4 mt-8">
            <h3 className="text-lg font-bold text-slate-900 px-2">Recent Logs</h3>
            <div className="space-y-3">
              {healthLogs.length === 0 ? (
                <p className="text-center py-8 text-slate-400 text-sm italic">No logs yet.</p>
              ) : (
                healthLogs.slice(0, 10).map((log) => (
                  <div key={log.id} className="glass-card p-4 rounded-3xl flex items-center justify-between border border-white">
                    <div className="flex items-center space-x-3">
                      <div className={cn(
                        "w-10 h-10 rounded-2xl flex items-center justify-center",
                        log.type === 'weight' ? "bg-primary/10 text-primary" : 
                        log.type === 'bp' ? "bg-blue-50 text-blue-500" : 
                        log.type === 'heartbeat' ? "bg-red-50 text-red-500" : "bg-amber-50 text-amber-500"
                      )}>
                        {log.type === 'weight' ? <Scale className="w-5 h-5" /> : 
                         log.type === 'bp' ? <Activity className="w-5 h-5" /> : 
                         log.type === 'heartbeat' ? <Heart className="w-5 h-5" /> : <Droplets className="w-5 h-5" />}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 capitalize">{log.type}</h4>
                        <p className="text-[10px] text-slate-400">
                          {log.timestamp instanceof Timestamp ? log.timestamp.toDate().toLocaleString() : 'Just now'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <p className="text-sm font-bold text-slate-900">{log.value} {log.unit}</p>
                      </div>
                      <div className="flex space-x-1">
                        <button 
                          onClick={() => handleEdit(log)}
                          className="p-2 text-slate-400 hover:text-primary transition-colors"
                        >
                          <Plus className="w-4 h-4 rotate-45" /> {/* Using Plus rotated as an edit icon placeholder or just use edit icon if available */}
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {symptoms.length === 0 ? (
            <div className="text-center py-12 glass-card rounded-[32px]">
              <AlertCircle className="w-12 h-12 text-slate-200 mx-auto mb-3" />
              <p className="text-slate-400 text-sm italic">No symptoms logged yet.</p>
            </div>
          ) : (
            symptoms.map((s) => (
              <motion.div
                key={s.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-5 rounded-[32px] flex items-center space-x-4 border border-white"
              >
                <div className={cn(
                  "w-12 h-12 rounded-2xl flex items-center justify-center",
                  s.severity === 'high' ? "bg-red-50 text-red-500" : 
                  s.severity === 'medium' ? "bg-amber-50 text-amber-500" : "bg-green-50 text-green-500"
                )}>
                  <Activity className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-slate-900">{s.name}</h4>
                  <p className="text-xs text-slate-500">
                    {s.timestamp instanceof Timestamp ? s.timestamp.toDate().toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                  </p>
                </div>
                <div className={cn(
                  "px-3 py-1 rounded-full text-[10px] font-bold uppercase",
                  s.severity === 'high' ? "bg-red-100 text-red-600" : 
                  s.severity === 'medium' ? "bg-amber-100 text-amber-600" : "bg-green-100 text-green-600"
                )}>
                  {s.severity}
                </div>
              </motion.div>
            ))
          )}
        </div>
      )}

      {/* Log Modal */}
      <AnimatePresence>
        {isLogging && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-sm bg-white rounded-[40px] p-8 shadow-2xl space-y-6"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold text-slate-900">{editingLog ? 'Edit Log' : 'Log Metric'}</h3>
                <button onClick={() => setIsLogging(false)} className="p-2 text-slate-400">
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="space-y-4">
                <div className="flex p-1 bg-slate-100 rounded-2xl overflow-x-auto scrollbar-hide">
                  {(['weight', 'bp', 'heartbeat', 'urine'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setLogType(t)}
                      className={cn(
                        "flex-shrink-0 px-4 py-2 text-[10px] font-bold rounded-xl transition-all uppercase",
                        logType === t ? "bg-white text-primary shadow-sm" : "text-slate-400"
                      )}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Value</label>
                  <input
                    type="text"
                    value={logValue}
                    onChange={(e) => setLogValue(e.target.value)}
                    placeholder={logType === 'weight' ? 'e.g. 65.5' : logType === 'bp' ? 'e.g. 120/80' : 'e.g. 72'}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase">Notes (Optional)</label>
                  <textarea
                    value={logNotes}
                    onChange={(e) => setLogNotes(e.target.value)}
                    placeholder="How are you feeling?"
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 focus:outline-none h-24 resize-none"
                  />
                </div>
              </div>

              <button
                onClick={handleAddLog}
                disabled={!logValue}
                className="w-full py-4 bg-primary text-white rounded-2xl font-bold shadow-lg shadow-primary/20 disabled:opacity-50"
              >
                {editingLog ? 'Update Log' : 'Save Log'}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function HealthCard({ title, value, unit, icon, color, data, onPointClick }: { title: string; value: any; unit: string; icon: any; color: string; data: any[]; onPointClick?: (data: any) => void }) {
  const colorClass = color === 'primary' ? 'text-primary' : color === 'blue' ? 'text-blue-500' : 'text-red-500';
  const bgClass = color === 'primary' ? 'bg-primary/5' : color === 'blue' ? 'bg-blue-50' : 'bg-red-50';
  const strokeColor = color === 'primary' ? '#FF8E9E' : color === 'blue' ? '#3B82F6' : '#EF4444';

  return (
    <div className="glass-card rounded-[40px] p-6 space-y-6 border border-white">
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <div className={cn("p-3 rounded-2xl", bgClass, colorClass)}>
            {icon}
          </div>
          <div>
            <h3 className="font-bold text-slate-900">{title}</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase">Latest Record</p>
          </div>
        </div>
        <div className="text-right">
          <div className="flex items-baseline justify-end space-x-1">
            <span className="text-2xl font-bold text-slate-900">{value}</span>
            <span className="text-xs font-bold text-slate-400">{unit}</span>
          </div>
        </div>
      </div>

      <div className="h-40 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart 
            data={data} 
            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            onClick={(e: any) => {
              if (e && e.activePayload && e.activePayload.length > 0) {
                onPointClick?.(e.activePayload[0].payload);
              }
            }}
          >
            <defs>
              <linearGradient id={`color${color}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={strokeColor} stopOpacity={0.3}/>
                <stop offset="95%" stopColor={strokeColor} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis 
              dataKey="date" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 600 }}
              dy={10}
            />
            <YAxis hide />
            <Tooltip 
              contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
              labelStyle={{ fontWeight: 'bold', color: '#1e293b' }}
            />
            <Area 
              type="monotone" 
              dataKey="value" 
              stroke={strokeColor} 
              strokeWidth={3}
              fillOpacity={1} 
              fill={`url(#color${color})`} 
              activeDot={{ 
                r: 6, 
                strokeWidth: 0, 
                fill: strokeColor,
                onClick: (e: any, payload: any) => {
                  if (payload && payload.payload) {
                    onPointClick?.(payload.payload);
                  }
                }
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className="text-[10px] text-center text-slate-400 font-medium">Tap on graph points to edit data</p>
    </div>
  );
}
