import React, { useState } from 'react';
import { HomeScreen } from './components/Layout/HomeScreen';
import { PhotoEditor } from './components/Editor/PhotoEditor';
import { VideoEditor } from './components/Video/VideoEditor';
import { SplashScreen } from './components/Layout/SplashScreen';

type Screen = 'splash' | 'home' | 'photo' | 'video';

const App: React.FC = () => {
  const [screen, setScreen] = useState<Screen>('splash');

  switch (screen) {
    case 'splash':
      return <SplashScreen onStart={() => setScreen('home')} />;

    case 'home':
      return (
        <HomeScreen
          onOpenPhotoEditor={() => setScreen('photo')}
          onOpenVideoEditor={() => setScreen('video')}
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
