/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, User as FirebaseUser } from 'firebase/auth';
import { doc, onSnapshot, setDoc, serverTimestamp, getDocFromServer } from 'firebase/firestore';
import { auth, db, OperationType, handleFirestoreError } from './firebase';
import { Screen } from './types';
import Onboarding from './components/Onboarding';
import Dashboard from './components/Dashboard';
import Tracking from './components/Tracking';
import AIAssistant from './components/AIAssistant';
import Calendar from './components/Calendar';
import Profile from './components/Profile';
import BottomNav from './components/BottomNav';
import BabyVisualization from './components/BabyVisualization';

export default function App() {
  const [screen, setScreen] = useState<Screen>('onboarding');
  const [trackTab, setTrackTab] = useState<'health' | 'symptoms'>('health');
  const [isLoaded, setIsLoaded] = useState(false);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);

  useEffect(() => {
    if (screen === 'welcome') {
      const timer = setTimeout(() => {
        setScreen('dashboard');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [screen]);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setIsAuthReady(true);
      
      if (firebaseUser) {
        // Test connection with retries
        const testConnection = async (retries = 3) => {
          for (let i = 0; i < retries; i++) {
            try {
              await getDocFromServer(doc(db, 'test', 'connection'));
              console.log("Firestore connection successful.");
              return true;
            } catch (error) {
              console.warn(`Firestore connection attempt ${i + 1} failed:`, error);
              if (i === retries - 1) {
                if (error instanceof Error && (error.message.includes('the client is offline') || error.message.includes('unavailable'))) {
                  console.error("Please check your Firebase configuration. The backend might be unreachable or the database ID might be incorrect.");
                }
              } else {
                await new Promise(resolve => setTimeout(resolve, 2000));
              }
            }
          }
          return false;
        };
        testConnection();
      } else {
        setProfile(null);
        setScreen('onboarding');
      }
      setIsLoaded(true);
    });

    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!user) return;

    const userDocRef = doc(db, 'users', user.uid);
    const unsubscribeProfile = onSnapshot(userDocRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setProfile(data);
        
        // Only trigger welcome if we are on onboarding and haven't shown it
        setScreen(current => {
          if (current === 'onboarding' && !showWelcome) {
            setShowWelcome(true);
            return 'welcome';
          }
          return current;
        });
      } else {
        setScreen(current => (current !== 'onboarding' && current !== 'welcome') ? 'onboarding' : current);
      }
    }, (error) => {
      // Only log if user is still logged in to avoid logout-related permission errors
      if (auth.currentUser) {
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
      }
    });

    return () => unsubscribeProfile();
  }, [user]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      if (error.code === 'auth/popup-closed-by-user') {
        console.log("Login cancelled by user.");
      } else if (error.code === 'auth/unauthorized-domain') {
        const domain = window.location.hostname;
        console.error(`Unauthorized domain: ${domain}. Please add it to your Firebase Console > Authentication > Settings > Authorized domains.`);
        alert(`Login failed: This domain (${domain}) is not authorized in your Firebase project. Please add it to "Authorized domains" in your Firebase Console.`);
      } else {
        console.error("Login failed:", error);
        alert(`Login failed: ${error.message}. Check your Firebase configuration and authorized domains.`);
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleOnboardingComplete = async (data: { dueDate: string; currentWeek: number }) => {
    if (!user) {
      await handleLogin();
      return;
    }

    try {
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(userDocRef, {
        uid: user.uid,
        displayName: user.displayName || 'Mom',
        dueDate: data.dueDate,
        currentWeek: data.currentWeek,
        photoURL: user.photoURL,
        createdAt: serverTimestamp()
      });
      setScreen('dashboard');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}`);
    }
  };

  const updateProfile = async (data: any) => {
    if (!user) return;
    try {
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(userDocRef, { ...profile, ...data }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  if (!isLoaded) return null;

  return (
    <div className="min-h-screen bg-[#FFF5F7] flex justify-center items-start sm:py-8 font-sans">
      {/* Mobile Container */}
      <div className="w-full max-w-[430px] min-h-screen sm:min-h-[844px] sm:rounded-[48px] bg-cream shadow-2xl overflow-hidden relative border-[8px] border-slate-900/5 sm:border-slate-900">
        
        {/* Screen Content */}
        <main className="px-6 pt-8 pb-24 overflow-y-auto h-screen sm:h-[844px] scrollbar-hide">
          <AnimatePresence mode="wait">
            {screen === 'welcome' && (
              <motion.div
                key="welcome"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col items-center justify-center space-y-6 text-center"
              >
                <motion.div
                  initial={{ scale: 0.5, rotate: -20 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 260, damping: 20 }}
                  className="w-32 h-32 bg-primary/10 rounded-[40px] flex items-center justify-center text-6xl shadow-xl shadow-primary/10"
                >
                  🤰
                </motion.div>
                <div className="space-y-2">
                  <h1 className="text-3xl font-bold text-slate-900">Welcome Back!</h1>
                  <p className="text-slate-500 font-medium">Preparing your pregnancy journey...</p>
                </div>
                <div className="flex space-x-2">
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      animate={{ y: [0, -10, 0] }}
                      transition={{ repeat: Infinity, duration: 1, delay: i * 0.2 }}
                      className="w-3 h-3 bg-primary rounded-full"
                    />
                  ))}
                </div>
              </motion.div>
            )}

            {screen === 'onboarding' && (
              <motion.div
                key="onboarding"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <Onboarding 
                  onComplete={handleOnboardingComplete} 
                  onLogin={handleLogin}
                  isLoggedIn={!!user}
                  isLoading={isLoggingIn} 
                />
              </motion.div>
            )}

            {screen === 'dashboard' && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <Dashboard profile={profile} setScreen={setScreen} updateProfile={updateProfile} setTrackTab={setTrackTab} />
              </motion.div>
            )}

            {screen === 'track' && (
              <motion.div
                key="track"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <Tracking activeTab={trackTab} setActiveTab={setTrackTab} />
              </motion.div>
            )}

            {screen === 'ai' && (
              <motion.div
                key="ai"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <AIAssistant />
              </motion.div>
            )}

            {screen === 'calendar' && (
              <motion.div
                key="calendar"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <Calendar />
              </motion.div>
            )}

            {screen === 'profile' && (
              <motion.div
                key="profile"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <Profile profile={profile} />
              </motion.div>
            )}

            {screen === 'baby' && (
              <motion.div
                key="baby"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
              >
                <BabyVisualization profile={profile} setScreen={setScreen} />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Bottom Navigation */}
        {screen !== 'onboarding' && (
          <BottomNav currentScreen={screen} setScreen={setScreen} />
        )}

        {/* Home Indicator Mock */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-32 h-1.5 bg-slate-200 rounded-full z-50" />
      </div>
    </div>
  );
}
