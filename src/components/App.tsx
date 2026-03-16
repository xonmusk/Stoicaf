'use client';

import { useState } from 'react';
import Landing from './Landing';
import LifeGrid from './LifeGrid';

type Screen = 'landing' | 'grid';

export default function App() {
  const [screen, setScreen] = useState<Screen>('landing');
  const [birthday, setBirthday] = useState<Date | null>(null);
  const [lifeExpectancy, setLifeExpectancy] = useState(80);

  const handleStart = (bd: Date, exp: number) => {
    setBirthday(bd);
    setLifeExpectancy(exp);
    setScreen('grid');
  };

  const handleStartOver = () => {
    setScreen('landing');
    setBirthday(null);
    setLifeExpectancy(80);
  };

  if (screen === 'landing') {
    return <Landing onStart={handleStart} />;
  }

  return (
    <LifeGrid
      birthday={birthday!}
      lifeExpectancy={lifeExpectancy}
      onLifeExpectancyChange={setLifeExpectancy}
      onStartOver={handleStartOver}
    />
  );
}
