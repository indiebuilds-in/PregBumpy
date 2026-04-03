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

export default function App() {
  const [screen, setScreen] = useState<Screen>('onboarding');
  const [isLoaded, setIsLoaded] = useState(false);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setIsAuthReady(true);
      
      if (firebaseUser) {
        // Test connection
        try {
          await getDocFromServer(doc(db, 'test', 'connection'));
        } catch (error) {
          if (error instanceof Error && error.message.includes('the client is offline')) {
            console.error("Please check your Firebase configuration.");
          }
        }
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
        setProfile(snapshot.data());
        if (screen === 'onboarding') {
          setScreen('dashboard');
        }
      } else {
        setScreen('onboarding');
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

  if (!isLoaded) return null;

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex justify-center items-start sm:py-8 font-sans">
      {/* Mobile Container */}
      <div className="w-full max-w-[430px] min-h-screen sm:min-h-[844px] sm:rounded-[48px] bg-cream shadow-2xl overflow-hidden relative border-[8px] border-slate-900/5 sm:border-slate-900">
        
        {/* Status Bar Mock */}
        <div className="h-12 flex justify-between items-center px-8 pt-4 pb-2 text-slate-900 font-bold text-sm z-50">
          <span>9:41</span>
          <div className="flex items-center space-x-1.5">
            <div className="w-4 h-4 rounded-full border-2 border-slate-900/20" />
            <div className="w-4 h-4 rounded-full border-2 border-slate-900/20" />
            <div className="w-6 h-3 rounded-sm border-2 border-slate-900/20" />
          </div>
        </div>

        {/* Screen Content */}
        <main className="px-6 pt-4 pb-24 overflow-y-auto max-h-[calc(100vh-48px)] sm:max-h-[796px] scrollbar-hide">
          <AnimatePresence mode="wait">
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
                <Dashboard profile={profile} setScreen={setScreen} />
              </motion.div>
            )}

            {screen === 'track' && (
              <motion.div
                key="track"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <Tracking />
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
                <Calendar profile={profile} />
              </motion.div>
            )}

            {screen === 'profile' && (
              <motion.div
                key="profile"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <Profile profile={profile} setScreen={setScreen} />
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
