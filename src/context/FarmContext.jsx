import React, { createContext, useContext, useState, useEffect } from 'react';

const PROFILE_STORAGE_KEY = 'adisetu_farm_profile_v1';
const HISTORY_STORAGE_KEY = 'adisetu_farm_history_v1';

const DEFAULT_PROFILE = {
  district: 'Khunti',
  crop: 'Paddy (Dhan)',
  landSize: '2.5',
  soilType: 'Red Clay (Tanr)',
};

const STARTER_HISTORY = [
  {
    id: 'starter_1',
    dateLabel: 'Aug 16',
    timestamp: Date.now() - 2 * 86400000,
    tag: 'Weather Alert',
    type: 'weather',
    title: '🌦️ Rain Forecast Checked',
    desc: 'Received AI weather advisory warning of upcoming rainfall in Khunti. Delayed pesticide spraying.',
  },
  {
    id: 'starter_2',
    dateLabel: 'Aug 10',
    timestamp: Date.now() - 6 * 86400000,
    tag: 'Disease Diagnostic',
    type: 'scan',
    title: '📷 Tomato Leaf Scanned (Early Blight)',
    desc: 'AI detected 91% Early Blight. Applied Neem oil 5ml/L spray solution. Symptoms controlled.',
  },
  {
    id: 'starter_3',
    dateLabel: 'Jul 28',
    timestamp: Date.now() - 18 * 86400000,
    tag: 'Field Action',
    type: 'irrigation',
    title: '💧 Dobha Irrigation Recorded',
    desc: 'Pumped 2 hours water from farm pond during 4-day monsoon dry spell.',
  },
  {
    id: 'starter_4',
    dateLabel: 'Jun 15',
    timestamp: Date.now() - 55 * 86400000,
    tag: 'Soil Testing',
    type: 'soil',
    title: '🪵 Soil Sample Tested at KVK Khunti',
    desc: 'pH 6.2 registered. Organic Carbon 0.75%. Added vermicompost before sowing.',
  },
];

function safeReadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

const FarmContext = createContext();

export const FarmProvider = ({ children }) => {
  const [profile, setProfile] = useState(() => ({
    ...DEFAULT_PROFILE,
    ...safeReadJson(PROFILE_STORAGE_KEY, {}),
  }));

  const [history, setHistory] = useState(() => {
    const saved = safeReadJson(HISTORY_STORAGE_KEY, null);
    return Array.isArray(saved) && saved.length > 0 ? saved : STARTER_HISTORY;
  });

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 60)));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const updateProfile = (patch) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  };

  const addHistoryEntry = ({ tag = 'Farmer Journal', type = 'note', title, desc }) => {
    if (!title) return;
    const now = new Date();
    const dateLabel = now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    const entry = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      dateLabel,
      timestamp: Date.now(),
      tag,
      type,
      title,
      desc: desc || 'Logged directly into farm timeline.',
    };
    setHistory((prev) => [entry, ...prev].slice(0, 60));
    return entry;
  };

  const removeHistoryEntry = (id) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const clearHistory = () => {
    setHistory([]);
  };

  return (
    <FarmContext.Provider
      value={{
        profile,
        updateProfile,
        history,
        addHistoryEntry,
        removeHistoryEntry,
        clearHistory,
      }}
    >
      {children}
    </FarmContext.Provider>
  );
};

export const useFarm = () => {
  const ctx = useContext(FarmContext);
  if (!ctx) {
    throw new Error('useFarm must be used within a FarmProvider');
  }
  return ctx;
};

