import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { detectGpsPosition, reverseGeocodeCoords } from '../api/locationApi';

const PROFILE_STORAGE_KEY = 'adisetu_farm_profile_v1';
const HISTORY_STORAGE_KEY = 'adisetu_farm_history_v1';
const LOCATION_STORAGE_KEY = 'adisetu_location_v1';
const SAVED_INPUTS_STORAGE_KEY = 'adisetu_saved_inputs_v1';
const GPS_DENIED_SESSION_KEY = 'adisetu_gps_denied_session';
const GPS_STALE_MS = 30 * 60 * 1000; // 30 minutes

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
  const [user, setUser] = useState(null);
  const [syncStatus, setSyncStatus] = useState(isSupabaseConfigured ? 'local' : 'local-only');

  const [profile, setProfile] = useState(() => ({
    ...DEFAULT_PROFILE,
    ...safeReadJson(PROFILE_STORAGE_KEY, {}),
  }));

  const [history, setHistory] = useState(() => {
    const saved = safeReadJson(HISTORY_STORAGE_KEY, null);
    return Array.isArray(saved) && saved.length > 0 ? saved : STARTER_HISTORY;
  });

  // Saved recommended medicines & fertilizers list (persisted on device)
  const [savedInputs, setSavedInputs] = useState(() => {
    const saved = safeReadJson(SAVED_INPUTS_STORAGE_KEY, []);
    return Array.isArray(saved) ? saved : [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_INPUTS_STORAGE_KEY, JSON.stringify(savedInputs.slice(0, 100)));
    } catch {
      // Ignore storage errors
    }
  }, [savedInputs]);

  const saveRecommendedItems = useCallback((items = [], source = 'AI Advisory') => {
    if (!Array.isArray(items) || items.length === 0) return 0;
    const nowLabel = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    let addedCount = 0;
    setSavedInputs((prev) => {
      const existingKeys = new Set(prev.map((p) => p.key || p.name.toLowerCase()));
      const fresh = [];
      for (const item of items) {
        const dedupeKey = item.key || item.name.toLowerCase();
        if (existingKeys.has(dedupeKey)) continue;
        existingKeys.add(dedupeKey);
        addedCount += 1;
        fresh.push({
          id: `inp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          key: dedupeKey,
          name: item.name,
          category: item.category || 'medicine',
          dosageHint: item.dosageHint || '',
          note: item.note || '',
          source,
          dateLabel: nowLabel,
          savedAt: Date.now(),
        });
      }
      return fresh.length > 0 ? [...fresh, ...prev].slice(0, 100) : prev;
    });
    return addedCount;
  }, []);

  const removeSavedItem = useCallback((id) => {
    setSavedInputs((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearSavedItems = useCallback(() => {
    setSavedInputs([]);
  }, []);

  // Real-time GPS Location state (never hardcoded to Chaibasa/Khunti/etc.)
  const [location, setLocation] = useState(() => {
    const saved = safeReadJson(LOCATION_STORAGE_KEY, null);
    return saved && typeof saved === 'object' ? saved : null;
  });
  const [locationStatus, setLocationStatus] = useState(() => {
    const saved = safeReadJson(LOCATION_STORAGE_KEY, null);
    return saved && saved.displayName ? 'ready' : 'idle';
  });
  const [locationError, setLocationError] = useState('');
  const detectingRef = useRef(false);

  // Persist location locally
  useEffect(() => {
    try {
      if (location) localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(location));
    } catch {
      // Ignore storage quota errors
    }
  }, [location]);

  // Automatic or manual GPS detection
  const detectLocation = useCallback(async (isUserTriggered = false) => {
    if (detectingRef.current) return;
    detectingRef.current = true;
    setLocationStatus('detecting');
    setLocationError('');

    try {
      const coords = await detectGpsPosition({
        maximumAge: isUserTriggered ? 0 : 5 * 60 * 1000,
      });

      const resolved = await reverseGeocodeCoords(coords.lat, coords.lon);
      const nextLoc = {
        mode: 'auto',
        lat: coords.lat,
        lon: coords.lon,
        accuracy: coords.accuracy,
        village: resolved.village || '',
        city: resolved.city || '',
        district: resolved.district || resolved.city || '',
        state: resolved.state || '',
        country: resolved.country || '',
        displayName: resolved.displayName,
        updatedAt: Date.now(),
      };

      setLocation(nextLoc);
      setLocationStatus('ready');
      setLocationError('');
      try {
        sessionStorage.removeItem(GPS_DENIED_SESSION_KEY);
      } catch {
        // Ignore
      }

      if (nextLoc.district) {
        setProfile((prev) => ({ ...prev, district: nextLoc.district }));
      }
      return nextLoc;
    } catch (err) {
      setLocationStatus('error');
      setLocationError(err.message || 'Unable to detect your location.');
      if (err.code === 'PERMISSION_DENIED') {
        try {
          sessionStorage.setItem(GPS_DENIED_SESSION_KEY, '1');
        } catch {
          // Ignore
        }
      }
      return null;
    } finally {
      detectingRef.current = false;
    }
  }, []);

  // Switch to manually chosen district (respected across reloads)
  const selectManualDistrict = useCallback((district) => {
    if (!district) return;
    setLocation({
      mode: 'manual',
      lat: null,
      lon: null,
      accuracy: null,
      village: '',
      city: '',
      district,
      state: 'Jharkhand',
      country: 'India',
      displayName: `${district}, Jharkhand`,
      updatedAt: Date.now(),
    });
    setLocationStatus('ready');
    setLocationError('');
    setProfile((prev) => ({ ...prev, district }));
  }, []);

  // Auto-detect once on initial app open when not in manual mode and fix is missing/stale
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let deniedThisSession = false;
    try {
      deniedThisSession = sessionStorage.getItem(GPS_DENIED_SESSION_KEY) === '1';
    } catch {
      // Ignore
    }
    if (deniedThisSession) return;

    const saved = safeReadJson(LOCATION_STORAGE_KEY, null);
    if (saved?.mode === 'manual') return;
    if (saved?.mode === 'auto' && saved?.lat && saved?.updatedAt && Date.now() - saved.updatedAt < GPS_STALE_MS) {
      return;
    }

    detectLocation(false);
  }, [detectLocation]);

  // Always persist offline-first to localStorage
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

  // Pull cloud profile & logs when a Supabase user signs in
  const syncFromCloud = useCallback(async (userId) => {
    if (!supabase || !userId) return;
    setSyncStatus('syncing');
    try {
      const [{ data: cloudProfile }, { data: cloudLogs }] = await Promise.all([
        supabase
          .from('farm_profiles')
          .select('district, primary_crop, land_size_acres, soil_type')
          .eq('user_id', userId)
          .maybeSingle(),
        supabase
          .from('farm_logs')
          .select('id, district, log_type, tag, title, description, created_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(60),
      ]);

      if (cloudProfile) {
        setProfile((prev) => ({
          ...prev,
          district: cloudProfile.district || prev.district,
          crop: cloudProfile.primary_crop || prev.crop,
          landSize: String(cloudProfile.land_size_acres ?? prev.landSize),
          soilType: cloudProfile.soil_type || prev.soilType,
        }));
      }

      if (Array.isArray(cloudLogs) && cloudLogs.length > 0) {
        setHistory(
          cloudLogs.map((row) => ({
            id: row.id,
            dateLabel: new Date(row.created_at).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
            }),
            timestamp: new Date(row.created_at).getTime(),
            tag: row.tag || 'Farmer Journal',
            type: row.log_type || 'note',
            title: row.title,
            desc: row.description || '',
          }))
        );
      }
      setSyncStatus('synced');
    } catch (err) {
      console.warn('[Supabase Sync] Using local cache:', err.message);
      setSyncStatus('local');
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      const sessionUser = data?.session?.user || null;
      setUser(sessionUser);
      if (sessionUser) syncFromCloud(sessionUser.id);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user || null;
      setUser(nextUser);
      if (nextUser) syncFromCloud(nextUser.id);
      else setSyncStatus('local');
    });

    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, [syncFromCloud]);

  const updateProfile = (patch) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      if (supabase && user) {
        supabase
          .from('farm_profiles')
          .upsert(
            {
              user_id: user.id,
              district: next.district,
              primary_crop: next.crop,
              land_size_acres: Number(next.landSize) || 2.5,
              soil_type: next.soilType,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id' }
          )
          .then(({ error }) => {
            if (error) console.warn('[Supabase Profile Save]:', error.message);
          });
      }
      return next;
    });
  };

  const addHistoryEntry = ({ tag = 'Farmer Journal', type = 'note', title, desc }) => {
    if (!title) return;
    const now = new Date();
    const dateLabel = now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    const tempId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const entry = {
      id: tempId,
      dateLabel,
      timestamp: Date.now(),
      tag,
      type,
      title,
      desc: desc || 'Logged directly into farm timeline.',
    };
    setHistory((prev) => [entry, ...prev].slice(0, 60));

    if (supabase && user) {
      supabase
        .from('farm_logs')
        .insert({
          user_id: user.id,
          district: profile.district,
          log_type: type,
          tag,
          title,
          description: entry.desc,
        })
        .select('id')
        .single()
        .then(({ data, error }) => {
          if (error) {
            console.warn('[Supabase Log Save]:', error.message);
          } else if (data?.id) {
            setHistory((prev) =>
              prev.map((item) => (item.id === tempId ? { ...item, id: data.id } : item))
            );
          }
        });
    }

    return entry;
  };

  const removeHistoryEntry = (id) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    if (supabase && user && /^[0-9a-f-]{36}$/i.test(String(id))) {
      supabase
        .from('farm_logs')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id)
        .then(({ error }) => {
          if (error) console.warn('[Supabase Log Delete]:', error.message);
        });
    }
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
        user,
        syncStatus,
        isSupabaseConfigured,
        location,
        locationStatus,
        locationError,
        detectLocation,
        selectManualDistrict,
        savedInputs,
        saveRecommendedItems,
        removeSavedItem,
        clearSavedItems,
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
