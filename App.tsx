import React, { useState, useEffect } from 'react';
import { LoginScreen } from './components/Auth/LoginScreen';
import { RegisterScreen } from './components/Auth/RegisterScreen';
import { HomeScreen } from './components/Layout/HomeScreen';
import { PhotoEditor } from './components/Editor/PhotoEditor';
import { VideoEditor } from './components/Video/VideoEditor';
import { onAuthStateChange, signOutUser } from './services/authService';
import type { User } from './services/authService';

type Screen = 'login' | 'register' | 'home' | 'photo' | 'video';

const App: React.FC = () => {
  const [screen, setScreen] = useState<Screen>('login');
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChange((u) => {
      setUser(u);
      if (u) {
        setScreen('home');
      } else {
        setScreen('login');
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleSignOut = async () => {
    try {
      await signOutUser();
      setUser(null);
      setScreen('login');
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center shadow-xl shadow-violet-500/30">
            <span className="text-white text-2xl font-bold">i</span>
          </div>
          <div className="w-6 h-6 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  switch (screen) {
    case 'login':
      return (
        <LoginScreen
          onSwitchToRegister={() => setScreen('register')}
          onLoginSuccess={() => setScreen('home')}
        />
      );

    case 'register':
      return (
        <RegisterScreen
          onSwitchToLogin={() => setScreen('login')}
          onRegisterSuccess={() => setScreen('login')}
        />
      );

    case 'home':
      return (
        <HomeScreen
          user={user}
          onOpenPhotoEditor={() => setScreen('photo')}
          onOpenVideoEditor={() => setScreen('video')}
          onSignOut={handleSignOut}
        />
      );

    case 'photo':
      return <PhotoEditor onBack={() => setScreen('home')} />;

    case 'video':
      return <VideoEditor onBack={() => setScreen('home')} />;

    default:
      return null;
  }
};

export default App;
