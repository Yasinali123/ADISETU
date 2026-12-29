import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { translations } from './translations';
import {
  playSarvamAudio,
  stopSarvamAudio,
  sarvamTranslate,
  DEFAULT_SARVAM_KEY,
  INDIAN_VOICES
} from '../api/sarvamApi';

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  // Default to Hindi ('hi') for Jharkhand farmer focus, easily switchable to 'en' or 'sat'
  const [lang, setLang] = useState('hi');

  // Keep <html lang="..."> synced with selected UI language
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioText, setAudioText] = useState('');
  const playbackTokenRef = useRef(0);

  // Sarvam AI Voice & Translation Settings
  const [isSarvamVoiceActive, setIsSarvamVoiceActive] = useState(true);
  const [selectedVoice, setSelectedVoice] = useState('ritu'); // 'ritu', 'simran', 'shubh', 'aditya', etc.
  const [sarvamApiKey, setSarvamApiKey] = useState(
    localStorage.getItem('sarvam_api_key') || DEFAULT_SARVAM_KEY
  );

  const t = (key) => {
    const langDict = translations[lang] || translations['en'];
    return langDict[key] || translations['en'][key] || key;
  };

  // Indian Accent Text-to-Speech via Sarvam AI with single-shot WebSpeech fallback (never repeats)
  const playAudioResponse = async (textToSpeak, targetLangOverride = null, customSpeaker = null) => {
    const speakLang = targetLangOverride || lang;
    const speakerToUse = customSpeaker || selectedVoice || (speakLang === 'hi' ? 'ritu' : 'simran');

    stopAudio();
    if (!textToSpeak || !textToSpeak.trim()) return;

    const myToken = ++playbackTokenRef.current;
    setAudioText(textToSpeak);
    setIsPlayingAudio(true);

    // Optional Kurukh TTS route (strictly gated behind VITE_ENABLE_KURUKH=true)
    if (speakLang === 'kru' && import.meta.env?.VITE_ENABLE_KURUKH === 'true') {
      try {
        const res = await fetch('/api/kurukh-tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: textToSpeak }),
        });
        if (res.ok) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          audio.onended = () => {
            URL.revokeObjectURL(url);
            if (playbackTokenRef.current === myToken) setIsPlayingAudio(false);
          };
          audio.onerror = () => {
            URL.revokeObjectURL(url);
            if (playbackTokenRef.current === myToken) fallbackWebSpeech(textToSpeak, 'hi', myToken);
          };
          if (playbackTokenRef.current === myToken) await audio.play();
          return;
        }
      } catch (err) {
        console.warn('[Kurukh TTS] Falling back to hi-IN speech:', err?.message || err);
      }
      fallbackWebSpeech(textToSpeak, 'hi', myToken);
      return;
    }

    if (isSarvamVoiceActive) {
      let fellBack = false;
      try {
        await playSarvamAudio(
          textToSpeak,
          speakLang,
          speakerToUse,
          () => {
            if (playbackTokenRef.current === myToken) setIsPlayingAudio(true);
            else stopSarvamAudio();
          },
          () => {
            if (playbackTokenRef.current === myToken) setIsPlayingAudio(false);
          },
          () => {
            // Do not double-trigger fallback here; catch block handles it exactly once
          },
          sarvamApiKey
        );
        return;
      } catch (err) {
        if (playbackTokenRef.current !== myToken) return;
        console.warn('[Sarvam AI TTS Error] Falling back once to browser speech:', err?.message || err);
        if (!fellBack) {
          fellBack = true;
          fallbackWebSpeech(textToSpeak, speakLang, myToken);
        }
        return;
      }
    }

    fallbackWebSpeech(textToSpeak, speakLang, myToken);
  };

  const fallbackWebSpeech = (textToSpeak, speakLang, token) => {
    if (token !== undefined && playbackTokenRef.current !== token) return;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const langMap = {
        hi: 'hi-IN',
        sat: 'hi-IN',
        bn: 'bn-IN',
        or: 'or-IN',
        ta: 'ta-IN',
        te: 'te-IN',
        kn: 'kn-IN',
        ml: 'ml-IN',
        gu: 'gu-IN',
        pa: 'pa-IN',
        en: 'en-IN',
      };
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.lang = langMap[speakLang] || 'en-IN';
      utterance.rate = 0.95;

      utterance.onend = () => {
        if (token === undefined || playbackTokenRef.current === token) setIsPlayingAudio(false);
      };
      utterance.onerror = () => {
        if (token === undefined || playbackTokenRef.current === token) setIsPlayingAudio(false);
      };

      window.speechSynthesis.speak(utterance);
    } else {
      setTimeout(() => {
        if (token === undefined || playbackTokenRef.current === token) setIsPlayingAudio(false);
      }, 4000);
    }
  };

  const stopAudio = () => {
    playbackTokenRef.current += 1;
    stopSarvamAudio();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingAudio(false);
  };

  // Live Sarvam AI Translation Helper
  const translateWithSarvam = async (text, targetLang = 'hi', sourceLang = 'auto') => {
    try {
      return await sarvamTranslate({
        input: text,
        targetLang,
        sourceLang,
        customKey: sarvamApiKey
      });
    } catch (err) {
      console.error('[LanguageContext Translate Error]:', err);
      return text;
    }
  };

  const updateSarvamKey = (key) => {
    setSarvamApiKey(key);
    if (key) {
      localStorage.setItem('sarvam_api_key', key);
    } else {
      localStorage.removeItem('sarvam_api_key');
    }
  };

  return (
    <LanguageContext.Provider value={{
      lang,
      setLang,
      t,
      playAudioResponse,
      stopAudio,
      isPlayingAudio,
      audioText,
      // Sarvam AI Indian Accent Voice & Translation exports
      isSarvamVoiceActive,
      setIsSarvamVoiceActive,
      selectedVoice,
      setSelectedVoice,
      sarvamApiKey,
      setSarvamApiKey: updateSarvamKey,
      translateWithSarvam,
      indianVoices: INDIAN_VOICES
    }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

