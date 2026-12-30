import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { askGrokAI, detectLanguageFromText } from '../../api/grokApi';
import { transcribeAudioWithWhisper } from '../../api/sttApi';
import { extractRecommendations } from '../../utils/extractRecommendations';
import { RecommendedInputsBar } from './RecommendedInputsBar';
import { SarvamStudio } from './SarvamStudio';
import {
  SANTHALI_STT_MODELS,
  DEFAULT_SANTHALI_MODEL,
  transcribeSanthaliAudio
} from '../../api/santhaliSttApi';
import {
  Mic,
  Volume2,
  Sprout,
  Send,
  Settings,
  AlertCircle,
  Loader2,
  Languages,
  Radio,
  Key,
  Disc,
  ArrowRight,
  Trash2,
  User,
  MessageSquare
} from 'lucide-react';

export const VoiceInterface = ({ autoStartToken = 0 }) => {
  const {
    lang,
    setLang,
    t,
    playAudioResponse,
    stopAudio,
    isPlayingAudio,
    isSarvamVoiceActive,
    setIsSarvamVoiceActive,
    selectedVoice,
    setSelectedVoice,
    indianVoices,
    sarvamApiKey,
    setSarvamApiKey
  } = useLanguage();

  // State Management
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [textInput, setTextInput] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  // API Keys & Model States
  const [customKey, setCustomKey] = useState(localStorage.getItem('groq_api_key') || localStorage.getItem('xai_api_key') || '');
  const [customSarvamKey, setCustomSarvamKey] = useState(sarvamApiKey);
  const [hfApiKey, setHfApiKey] = useState(localStorage.getItem('hf_api_key') || '');
  const [santhaliModel, setSanthaliModel] = useState(
    localStorage.getItem('santhali_stt_model') || DEFAULT_SANTHALI_MODEL
  );

  const [activeSubTab, setActiveSubTab] = useState('assistant'); // 'assistant' | 'studio'
  const [chatHistory, setChatHistory] = useState([]);

  // Speech Recognition & Recording Refs
  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const latestTranscriptRef = useRef('');
  const queryProcessedRef = useRef(false);
  const textInputRef = useRef(null);
  const lastAutoStartRef = useRef(0);
  const isHoldingRef = useRef(false);
  const inFlightQueryRef = useRef(false);
  const lastSpokenIdRef = useRef('');

  // Diverse quick agricultural questions for testing and quick access
  const quickQuestionsByLang = {
    hi: [
      { id: 'q1', label: 'धान में पीलापन', text: 'धान के पौधों में पीलापन दूर करने के लिए कौन सी खाद या स्प्रे डालें?' },
      { id: 'q2', label: 'टमाटर झुलसा रोग', text: 'टमाटर के पत्तों पर काले धब्बे और झुलसा रोग का क्या उपचार है?' },
      { id: 'q3', label: 'तना छेदक कीट', text: 'धान में तना छेदक (stem borer) कीट से बचाव का जैविक उपाय क्या है?' },
      { id: 'q4', label: 'मक्का बुवाई', text: 'झारखंड की लाल मिट्टी में मक्के की अच्छी पैदावार के लिए क्या सलाह है?' },
      { id: 'q5', label: 'यूरिया और डीएपी', text: 'गेहूं और सब्जियों में यूरिया और डीएपी का सही अनुपात कितना होना चाहिए?' }
    ],
    en: [
      { id: 'q1', label: 'Paddy Yellowing', text: 'What is the best fertilizer or treatment for yellowing leaves in paddy?' },
      { id: 'q2', label: 'Tomato Blight', text: 'How do I identify and treat early blight on tomato crop leaves?' },
      { id: 'q3', label: 'Stem Borer Control', text: 'What is the most effective organic control for paddy stem borer in Khunti?' },
      { id: 'q4', label: 'Red Soil Maize', text: 'Which maize practices and varieties work best in Jharkhand red soils?' },
      { id: 'q5', label: 'Fertilizer Ratio', text: 'What is the recommended ratio of urea and DAP for vegetable farming?' }
    ],
    sat: [
      { id: 'q1', label: 'ᱦᱩᱲᱩ ᱥᱤᱛᱷ ᱵᱞᱟᱭᱤᱴ', text: 'ᱦᱩᱲᱩ ᱪᱟᱥ ᱨᱮ ᱥᱤᱛᱷ ᱵᱞᱟᱭᱤᱴ ᱨᱚᱜᱽ ᱞᱟᱹᱜᱤᱫ ᱪᱮᱫ ᱨᱟᱱ ᱪᱟᱯᱟᱰᱟ?' },
      { id: 'q2', label: 'ᱴᱚᱢᱟᱴᱚ ᱨᱚᱜᱽ', text: 'ᱴᱚᱢᱟᱴᱚ ᱪᱟᱥ ᱨᱮ ᱮᱨᱞᱤ ᱵᱞᱟᱭᱤᱴ ᱨᱚᱜᱽ ᱠᱷᱚᱱ ᱪᱮᱫ ᱞᱮᱠᱟ ᱵᱟᱧᱪᱟᱣ ᱦᱩᱭᱩᱜ-ᱟ?' },
      { id: 'q3', label: 'ᱡᱚᱱᱰᱨᱟ ᱪᱟᱥ', text: 'ᱡᱷᱟᱨᱠᱷᱚᱸᱰ ᱨᱮᱱᱟᱜ ᱟᱨᱟᱜ ᱦᱟᱥᱟ ᱨᱮ ᱡᱚᱱᱰᱨᱟ ᱪᱟᱥ ᱞᱟᱹᱜᱤᱫ ᱪᱮᱫ ᱥᱚᱞᱦᱮ ᱢᱮᱱᱟᱜ-ᱟ?' }
    ],
    kru: [
      { id: 'q1', label: 'खैस अतखा पीलापन', text: 'खैस के अतखा पीले क्यों हो रहे हैं?' },
      { id: 'q2', label: 'चेप की जानकारी', text: 'अगले 3 दिन में चेप कब होगा?' },
      { id: 'q3', label: 'पोचगो से बचाव', text: 'खेत में पोचगो से फसल कैसे बचाएं?' },
      { id: 'q4', label: 'हाट में दाम', text: 'हाट में खैस और टमाटर का दाम क्या है?' }
    ]
  };

  const samplePrompts = quickQuestionsByLang[lang] || quickQuestionsByLang.hi;

  useEffect(() => {
    // Setup Web Speech Recognition for standard languages (hi / en)
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;

      recognitionRef.current.onstart = () => {
        setIsListening(true);
        setErrorMessage('');
      };

      recognitionRef.current.onresult = (event) => {
        const currentTranscript = Array.from(event.results)
          .map(result => result[0].transcript)
          .join('');
        setTranscript(currentTranscript);
        latestTranscriptRef.current = currentTranscript;
      };

      recognitionRef.current.onerror = (err) => {
        console.warn('[SpeechRecognition] Error:', err.error);
        setIsListening(false);
        if (err.error === 'not-allowed' || err.error === 'service-not-allowed') {
          setErrorMessage('Microphone access was denied. Please allow microphone permission in browser settings or type your question below.');
        } else if (err.error === 'no-speech') {
          setErrorMessage('No speech detected. Please tap the mic and speak clearly, or type your question below.');
        } else if (err.error !== 'aborted' && lang !== 'sat') {
          setErrorMessage('Speech recognition encountered an issue. Try typing your question or using Santhali AI recording.');
        }
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
        // Automatically submit voice query when user finishes speaking!
        const finalQuery = latestTranscriptRef.current?.trim();
        if (finalQuery && !queryProcessedRef.current) {
          queryProcessedRef.current = true;
          latestTranscriptRef.current = '';
          processQuery(finalQuery);
        }
      };
    }

    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) { }
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        try { mediaRecorderRef.current.stop(); } catch (e) { }
      }
    };
  }, [lang]);

  const handleSaveSettings = (e) => {
    e.preventDefault();
    localStorage.setItem('groq_api_key', customKey);
    localStorage.setItem('hf_api_key', hfApiKey);
    localStorage.setItem('santhali_stt_model', santhaliModel);
    setSarvamApiKey(customSarvamKey);
    setShowSettings(false);
  };

  // Helper: pick best supported MediaRecorder MIME type across Android/iOS/Desktop
  const getSupportedAudioMime = () => {
    if (typeof MediaRecorder === 'undefined') return '';
    const candidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus',
      'audio/ogg',
    ];
    for (const mime of candidates) {
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    }
    return '';
  };

  // Real microphone recorder -> /api/stt (Groq Whisper) or HF Santhali STT
  const startRealMicRecording = async (silentOnFail = false) => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      // Fallback to Web Speech API only if MediaRecorder/getUserMedia is missing
      startStandardMic(silentOnFail);
      return;
    }

    // Prevent multiple concurrent sessions
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chosenMime = getSupportedAudioMime();
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        stream.getTracks().forEach((track) => track.stop());
        setIsListening(false);
        setErrorMessage('Recording error occurred. Please check your microphone and try again.');
      };

      recorder.onstop = async () => {
        const mime = recorder.mimeType || chosenMime || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: mime });
        stream.getTracks().forEach((track) => track.stop());
        mediaRecorderRef.current = null;

        if (audioBlob.size < 500) {
          setIsListening(false);
          setErrorMessage('Recording was too short. Please tap the mic and speak clearly for at least 1 second.');
          return;
        }

        setIsProcessing(true);
        setErrorMessage('');
        setTranscript(lang === 'hi' ? 'आपकी आवाज पहचानी जा रही है...' : 'Recognizing your speech...');

        try {
          let recognizedText = '';

          // Optional Kurukh (`kru`) ASR route (strictly gated behind VITE_ENABLE_KURUKH=true)
          if (lang === 'kru' && import.meta.env?.VITE_ENABLE_KURUKH === 'true') {
            try {
              const reader = new FileReader();
              const audioBase64 = await new Promise((resolve, reject) => {
                reader.onloadend = () => resolve(String(reader.result || '').split('base64,')[1] || '');
                reader.onerror = reject;
                reader.readAsDataURL(audioBlob);
              });
              const kruRes = await fetch('/api/kurukh-stt', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ audioBase64, mimeType: audioBlob.type || 'audio/webm' }),
              });
              const kruData = await kruRes.json().catch(() => ({}));
              recognizedText = (kruData?.text || '').trim();
              if (!recognizedText) {
                console.warn('[Kurukh STT] No transcript from primary route, falling back to Whisper:', kruData?.error);
              }
            } catch (kruErr) {
              console.warn('[Kurukh STT] Primary route failed, falling back to Whisper:', kruErr.message);
            }
          }

          // For Santhali: try dedicated HF Santhali STT when token is configured, otherwise Groq Whisper auto-detect
          if (!recognizedText && lang === 'sat' && hfApiKey) {
            const hfResult = await transcribeSanthaliAudio({
              audioBlob,
              model: santhaliModel,
              hfApiKey,
            });
            recognizedText = (hfResult?.text || '').trim();
          }

          if (!recognizedText) {
            const sttResult = await transcribeAudioWithWhisper({
              audioBlob,
              language: lang === 'kru' ? 'hi' : lang === 'sat' ? 'auto' : lang,
              apiKey: customKey,
            });
            recognizedText = (sttResult?.text || '').trim();
          }

          if (recognizedText) {
            setTranscript(recognizedText);
            setTextInput(recognizedText);
            // Automatically answer & speak immediately once finger is released (no second tap!)
            processQuery(recognizedText);
          } else {
            setIsProcessing(false);
            setTranscript('');
            setErrorMessage('No speech recognized. Please speak closer to the mic and try again.');
          }
        } catch (err) {
          console.error('[STT Error]:', err);
          setIsProcessing(false);
          setTranscript('');
          setErrorMessage(err.message || 'Could not recognize your speech. Please try again or type below.');
        }
      };

      recorder.start();
      setIsListening(true);
      setErrorMessage('');
    } catch (err) {
      console.warn('[Microphone Permission/Error]:', err);
      setIsListening(false);
      if (silentOnFail) return;
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setErrorMessage('Microphone permission denied. Please allow microphone access in your browser/phone settings and tap again.');
      } else if (err.name === 'NotFoundError') {
        setErrorMessage('No microphone found on this device. Please type your question below.');
      } else {
        // Fallback to Web Speech API if MediaRecorder fails
        startStandardMic(false);
      }
    }
  };

  // Dedicated Santhali alias pointing to real mic recorder
  const startSanthaliMicRecording = (silentOnFail = false) => startRealMicRecording(silentOnFail);

  // Helper to safely create and start a fresh SpeechRecognition instance
  const startStandardMic = (silentOnFail = false) => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      if (!silentOnFail) {
        setErrorMessage('Speech recognition is not supported in this browser. Please type your question below.');
        textInputRef.current?.focus();
      }
      return;
    }

    // Abort any stale instance to prevent InvalidStateError on mobile Chrome
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch { }
    }

    const recognition = new SpeechRecognition();
    recognition.lang = lang === 'hi' ? 'hi-IN' : 'en-US';
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onstart = () => {
      setIsListening(true);
      setErrorMessage('');
    };

    recognition.onresult = (event) => {
      const currentTranscript = Array.from(event.results)
        .map(result => result[0].transcript)
        .join('');
      setTranscript(currentTranscript);
      latestTranscriptRef.current = currentTranscript;
    };

    recognition.onerror = (err) => {
      console.warn('[SpeechRecognition] Error:', err.error);
      setIsListening(false);
      if (silentOnFail) return;
      if (err.error === 'not-allowed' || err.error === 'service-not-allowed') {
        setErrorMessage('Microphone access was denied. Please allow microphone permission in browser settings or type your question below.');
      } else if (err.error === 'no-speech') {
        setErrorMessage('No speech detected. Please tap the mic and speak clearly, or type your question below.');
      } else if (err.error !== 'aborted' && lang !== 'sat') {
        setErrorMessage('Speech recognition encountered an issue. Please tap again or type your question below.');
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      const finalQuery = latestTranscriptRef.current?.trim();
      if (finalQuery && !queryProcessedRef.current) {
        queryProcessedRef.current = true;
        latestTranscriptRef.current = '';
        processQuery(finalQuery);
      }
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch (e) {
      console.warn('[SpeechRecognition] Start error:', e);
      setIsListening(false);
      if (!silentOnFail) {
        setErrorMessage('Could not activate microphone. Please tap the mic button again or type below.');
      }
    }
  };

  // One-tap auto-listen when opened via any Speak/Mic button in the app
  useEffect(() => {
    if (!autoStartToken || autoStartToken === lastAutoStartRef.current) return;
    lastAutoStartRef.current = autoStartToken;

    const timer = setTimeout(() => {
      if (isListening || isProcessing) return;
      stopAudio();
      setTranscript('');
      setAiResponse('');
      latestTranscriptRef.current = '';
      queryProcessedRef.current = false;
      setErrorMessage('');

      if (lang === 'sat') {
        startSanthaliMicRecording(true);
      } else {
        // Silent on fail so mobile browsers that block async auto-start never show an error banner
        startRealMicRecording(true);
      }
    }, 150);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStartToken]);

  const stopSanthaliMicRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      setIsListening(false);
    }
  };

  const handleMicToggle = () => {
    stopAudio();

    if (isListening) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        stopSanthaliMicRecording();
      } else if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch { }
        setIsListening(false);
        const queryToProcess = latestTranscriptRef.current?.trim() || transcript.trim();
        if (queryToProcess && !queryProcessedRef.current) {
          queryProcessedRef.current = true;
          latestTranscriptRef.current = '';
          setTextInput(queryToProcess);
        }
      }
    } else {
      if (isProcessing) return; // Prevent duplicate sessions while transcribing/answering
      setTranscript('');
      setAiResponse('');
      latestTranscriptRef.current = '';
      queryProcessedRef.current = false;
      setErrorMessage('');

      // Use real MediaRecorder -> Groq Whisper STT for all languages (most reliable on Android/Desktop)
      startRealMicRecording(false);
    }
  };

  const handleSendText = (e) => {
    e?.preventDefault();
    if (!textInput.trim()) return;

    const query = textInput.trim();
    setTextInput('');
    stopAudio();
    processQuery(query);
  };

  const handleQuickPrompt = (promptText) => {
    setTextInput('');
    stopAudio();
    processQuery(promptText);
  };

  const handleClearHistory = () => {
    stopAudio();
    setChatHistory([]);
    setTranscript('');
    setAiResponse('');
    setErrorMessage('');
  };

  const handleMicPressStart = (e) => {
    e?.preventDefault();
    if (isHoldingRef.current || isProcessing || inFlightQueryRef.current) return;
    isHoldingRef.current = true;
    stopAudio(); // Immediately silence any previous voice playback
    setTranscript('');
    setAiResponse('');
    latestTranscriptRef.current = '';
    queryProcessedRef.current = false;
    setErrorMessage('');
    startRealMicRecording(false);
  };

  const handleMicPressEnd = (e) => {
    e?.preventDefault();
    if (!isHoldingRef.current) return;
    isHoldingRef.current = false;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      setIsListening(false);
    } else if (recognitionRef.current && isListening) {
      try { recognitionRef.current.stop(); } catch { }
      setIsListening(false);
    }
  };

  const processQuery = async (queryText) => {
    if (!queryText || !queryText.trim()) return;
    if (inFlightQueryRef.current) return; // Prevent duplicate requests & repeated speech
    inFlightQueryRef.current = true;
    stopAudio();
    const cleanQuery = queryText.trim();

    // Add user question to multi-turn conversation history
    const userMsg = {
      id: 'usr_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      role: 'user',
      content: cleanQuery,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatHistory(prev => [...prev, userMsg]);
    setTranscript(cleanQuery);
    setAiResponse('');
    setIsProcessing(true);
    setErrorMessage('');

    try {
      let answer = '';
      let answerLangCode = lang;

      if (lang === 'kru' && import.meta.env?.VITE_ENABLE_KURUKH === 'true') {
        const kruRes = await fetch('/api/kurukh-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: cleanQuery, history: chatHistory }),
        });
        const kruData = await kruRes.json().catch(() => ({}));
        if (!kruRes.ok || !kruData.answer) {
          throw new Error(kruData.error || 'Kurukh advisory failed.');
        }
        answer = kruData.answer;
        answerLangCode = 'kru';
      } else {
        const detectedQueryLang = detectLanguageFromText(cleanQuery, lang);
        answer = await askGrokAI(cleanQuery, detectedQueryLang.code, customKey, chatHistory);
        answerLangCode = detectLanguageFromText(answer, detectedQueryLang.code).code;
      }

      const detectedAnswerLang = { code: answerLangCode };
      const answerId = 'ai_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4);

      const assistantMsg = {
        id: answerId,
        role: 'assistant',
        content: answer,
        lang: detectedAnswerLang.code,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setChatHistory(prev => [...prev, assistantMsg]);
      setAiResponse(answer);
      setIsProcessing(false);
      inFlightQueryRef.current = false;

      // Speak answer strictly ONCE for this answerId
      if (
        answer &&
        !answer.startsWith('[AI Notice]') &&
        !answer.startsWith('[AI Error]') &&
        lastSpokenIdRef.current !== answerId
      ) {
        lastSpokenIdRef.current = answerId;
        playAudioResponse(answer, detectedAnswerLang.code);
      } else if (answer.startsWith('[AI Notice]') || answer.startsWith('[AI Error]')) {
        setErrorMessage(answer);
      }
    } catch (err) {
      console.error('[Process Query Error]:', err);
      inFlightQueryRef.current = false;
      setIsProcessing(false);
      setErrorMessage('Failed to fetch response. Please check your internet connection and try again.');
    }
  };

  return (
    <section className="py-2 sm:py-6 max-w-4xl mx-auto space-y-3 sm:space-y-5 animate-fadeIn">
      {/* Compact Header on Mobile so the Mic stays right in the center of the screen */}
      <div className="text-center space-y-2 relative">
        <div className="hidden sm:flex items-center justify-center gap-2">
          <span className="text-xs font-black uppercase tracking-widest text-harvest bg-harvest-pale px-3 py-1 rounded-full flex items-center gap-1.5 shadow-sm">
            <Sprout className="w-3.5 h-3.5 text-harvest" />
            Auto Same-Language Reply • Santhali, Hindi & More
          </span>
        </div>

        <div className="flex items-center justify-center gap-2">
          <h2 className="text-2xl sm:text-4xl font-black text-forest leading-tight">
            {t('voiceTitle')}
          </h2>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 rounded-full bg-paper-card border border-paper-dark text-charcoal hover:text-forest transition-all"
            title="Configure API Keys & Voice Models"
          >
            <Settings className="w-4 h-4 text-forest" />
          </button>
        </div>
        <p className="hidden sm:block text-sm sm:text-base text-charcoal-muted max-w-md mx-auto">
          {t('voiceSub')}
        </p>

        {/* Compact Single-Row Sub-Tab Switcher */}
        <div className="flex justify-center">
          <div className="bg-paper-card border border-paper-dark p-1 rounded-2xl grid grid-cols-2 gap-1 shadow-inner w-full sm:w-auto">
            <button
              onClick={() => setActiveSubTab('assistant')}
              className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${activeSubTab === 'assistant'
                  ? 'bg-forest text-paper shadow-md'
                  : 'text-charcoal-muted hover:text-forest'
                }`}
            >
              <Mic className="w-3.5 h-3.5 text-harvest shrink-0" />
              <span className="truncate">{lang === 'hi' ? 'सलाहकार' : lang === 'sat' ? 'ᱥᱟᱞᱟᱦᱠᱟᱨ' : 'Voice Advisor'}</span>
            </button>

            <button
              onClick={() => setActiveSubTab('studio')}
              className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${activeSubTab === 'studio'
                  ? 'bg-forest text-paper shadow-md'
                  : 'text-charcoal-muted hover:text-forest'
                }`}
            >
              <Languages className="w-3.5 h-3.5 text-harvest shrink-0" />
              <span className="truncate">{lang === 'hi' ? 'अनुवाद' : lang === 'sat' ? 'ᱛᱚᱨᱡᱚᱢᱟ' : 'Translate'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Settings Modal Drawer */}
      {showSettings && (
        <div className="bg-paper-card border-2 border-forest-light rounded-3xl p-6 shadow-xl animate-fadeIn space-y-4">
          <div className="flex items-center justify-between border-b border-paper-dark pb-3">
            <h3 className="text-lg font-bold text-forest flex items-center gap-2">
              <Settings className="w-5 h-5 text-harvest" />
              AI Voice, API & Santhali STT Settings
            </h3>
            <button
              onClick={() => setShowSettings(false)}
              className="text-xs text-charcoal-muted hover:text-charcoal font-bold"
            >
              ✕ Close
            </button>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-4">
            {/* Santhali Hugging Face API Key */}
            <div className="space-y-1 bg-amber-500/10 p-3.5 rounded-2xl border border-amber-500/30">
              <label className="text-xs font-bold text-forest uppercase flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-harvest" />
                Hugging Face Token (HF_TOKEN) for Santhali Speech-to-Text
              </label>
              <input
                type="password"
                value={hfApiKey}
                onChange={(e) => setHfApiKey(e.target.value)}
                placeholder="hf_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                className="w-full px-4 py-2 rounded-xl border border-paper-dark bg-paper text-sm text-forest font-mono focus:ring-2 focus:ring-forest outline-none"
              />
              <p className="text-xxs text-amber-800 font-semibold">
                Required for direct Santhali Ol Chiki speech transcription via Whisper / IndicConformer AI models.
              </p>
            </div>

            {/* Santhali Model Picker */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-forest uppercase flex items-center gap-1.5">
                <Disc className="w-3.5 h-3.5 text-harvest" />
                Santhali STT AI Model Architecture
              </label>
              <select
                value={santhaliModel}
                onChange={(e) => setSanthaliModel(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-paper-dark bg-paper text-xs text-forest font-bold focus:ring-2 focus:ring-forest outline-none"
              >
                {SANTHALI_STT_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.provider})
                  </option>
                ))}
              </select>
            </div>

            {/* Sarvam AI API Key */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-forest uppercase flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-harvest" />
                Sarvam AI API Key (Translation & Indian Accent TTS)
              </label>
              <input
                type="password"
                value={customSarvamKey}
                onChange={(e) => setCustomSarvamKey(e.target.value)}
                placeholder="sk_q7qre2sd_skbmTZP7ExF7j4YxeumJT0KT"
                className="w-full px-4 py-2.5 rounded-xl border border-paper-dark bg-paper text-sm text-forest font-mono focus:ring-2 focus:ring-forest outline-none"
              />
            </div>

            {/* Indian Speaker Voice Selection */}
            <div className="space-y-1 pt-1">
              <label className="text-xs font-bold text-forest uppercase">
                Default Indian Accent Voice (Bulbul:v3 Model)
              </label>
              <select
                value={selectedVoice}
                onChange={(e) => setSelectedVoice(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-paper-dark bg-paper text-sm text-forest font-bold focus:ring-2 focus:ring-forest outline-none"
              >
                {indianVoices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.gender})
                  </option>
                ))}
              </select>
            </div>

            {/* Groq API Key */}
            <div className="space-y-1 pt-1 border-t border-paper-dark">
              <label className="text-xs font-bold text-charcoal uppercase">
                Groq AI API Key (Qwen 3.8-27b Live Reasoning)
              </label>
              <input
                type="password"
                value={customKey}
                onChange={(e) => setCustomKey(e.target.value)}
                placeholder="gsk_7MNLaJ4WwA600fpx..."
                className="w-full px-4 py-2.5 rounded-xl border border-paper-dark bg-paper text-sm text-forest font-mono focus:ring-2 focus:ring-forest outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-forest text-xs font-bold text-paper hover:bg-forest-dark transition-all"
              >
                Save Settings
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RENDER ACTIVE SUB TAB */}
      {activeSubTab === 'studio' ? (
        <SarvamStudio />
      ) : (
        <>
          {/* Main Ambient Voice Focal Card */}
          <div className="bg-gradient-to-b from-forest to-forest-dark rounded-3xl sm:rounded-4xl p-4 sm:p-10 text-paper text-center shadow-elevated-farm border-2 sm:border-4 border-paper-card space-y-4 sm:space-y-6 relative overflow-hidden">

            {/* Status Header Bar */}
            <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2 border-b border-forest-light/30 pb-3">

              {/* Status Badge */}
              <div className="flex items-center gap-2">
                <span className={`w-3 h-3 rounded-full ${isListening ? 'bg-emerald-400 animate-ping' :
                    isProcessing ? 'bg-amber-400 animate-spin' :
                      isPlayingAudio ? 'bg-harvest animate-pulse' :
                        'bg-emerald-400'
                  }`} />
                <span className="text-xs font-bold uppercase tracking-wider text-paper-muted">
                  {isListening ? (lang === 'sat' ? 'Recording Santhali voice...' : 'Listening to your voice...') :
                    isProcessing ? 'AI Generating Advice...' :
                      isPlayingAudio ? 'Speaking Voice Answer...' : 'AI Ready to Help'}
                </span>
              </div>

              {/* Language Switcher Bar (hidden on mobile because top bar already has full switcher) */}
              <div className="hidden sm:flex items-center gap-2">
                <span className="text-xs text-paper-muted font-bold hidden sm:inline">{t('voiceLanguagesSupported')}</span>
                <div className="flex bg-forest-light p-1 rounded-xl border border-leaf-soft/30">
                  <button
                    onClick={() => setLang('en')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${lang === 'en' ? 'bg-harvest text-forest-dark font-black' : 'text-paper-muted'}`}
                  >
                    EN
                  </button>
                  <button
                    onClick={() => setLang('hi')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${lang === 'hi' ? 'bg-harvest text-forest-dark font-black' : 'text-paper-muted'}`}
                  >
                    हिन्दी
                  </button>
                  <button
                    onClick={() => setLang('sat')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${lang === 'sat' ? 'bg-harvest text-forest-dark font-black' : 'text-paper-muted'}`}
                  >
                    ᱥᱟᱱᱛᱟᱲᱤ
                  </button>
                </div>
              </div>

            </div>

            {/* Error Alert Display */}
            {errorMessage && (
              <div className="bg-amber-500/20 border border-amber-400/40 rounded-2xl p-3 text-xs text-amber-200 flex items-center justify-between gap-2 text-left">
                <span className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  {errorMessage}
                </span>
                <button
                  onClick={() => setErrorMessage('')}
                  className="text-amber-300 hover:text-white text-xs font-bold px-2 py-0.5 rounded"
                >
                  ✕
                </button>
              </div>
            )}

            {/* Giant Hold-to-Talk Mic Centerpiece */}
            <div className="py-4 flex justify-center">
              <div className="relative select-none">

                {/* Wave Ripple Effects */}
                {isListening && (
                  <>
                    <div className="absolute -inset-6 rounded-full bg-harvest/30 animate-ping pointer-events-none" />
                    <div className="absolute -inset-12 rounded-full bg-leaf-highlight/20 animate-pulse pointer-events-none" />
                  </>
                )}

                <button
                  type="button"
                  onPointerDown={handleMicPressStart}
                  onPointerUp={handleMicPressEnd}
                  onPointerCancel={handleMicPressEnd}
                  onPointerLeave={handleMicPressEnd}
                  onContextMenu={(e) => e.preventDefault()}
                  disabled={isProcessing}
                  style={{ touchAction: 'none', WebkitUserSelect: 'none' }}
                  className={`w-36 h-36 sm:w-44 sm:h-44 rounded-full flex flex-col items-center justify-center border-4 border-paper shadow-glow-mic transition-all select-none ${isListening
                      ? 'bg-harvest text-forest-dark scale-110 shadow-glow-harvest'
                      : isPlayingAudio
                        ? 'bg-emerald-500 text-paper scale-105'
                        : isProcessing
                          ? 'bg-forest-subtle text-paper opacity-80 cursor-wait'
                          : 'bg-forest-light text-harvest-amber hover:bg-forest-subtle active:scale-105'
                    }`}
                  title="Hold to speak, release to get instant answer"
                >
                  <Mic className={`w-14 h-14 sm:w-16 sm:h-16 ${isListening ? 'animate-pulse text-forest-dark' : 'text-harvest-amber'}`} />
                  <span className="text-[11px] font-black uppercase tracking-wider mt-1 px-2 text-center leading-tight">
                    {isListening
                      ? (lang === 'hi' || lang === 'kru' ? 'सुन रहे हैं... छोड़ें' : lang === 'sat' ? 'ᱟᱸᱡᱚᱢᱮᱫᱟ... ᱟᱲᱟᱜ ᱢᱮ' : 'Release to Send')
                      : isProcessing
                        ? (lang === 'hi' || lang === 'kru' ? 'उत्तर बन रहा है...' : 'Thinking...')
                        : (lang === 'hi' || lang === 'kru' ? 'दबाकर बोलें' : lang === 'sat' ? 'ᱚᱛᱟ ᱠᱟᱛᱮ ᱨᱚᱲ ᱢᱮ' : 'Hold to Speak')}
                  </span>
                </button>

              </div>
            </div>

            {/* Dynamic Waveform Visualizer */}
            {(isListening || isPlayingAudio || isProcessing) && (
              <div className="flex items-center justify-center gap-1.5 h-8">
                <span className="w-1.5 bg-harvest animate-wave-1 rounded-full h-8" />
                <span className="w-1.5 bg-harvest animate-wave-2 rounded-full h-8" />
                <span className="w-1.5 bg-harvest animate-wave-3 rounded-full h-8" />
                <span className="w-1.5 bg-harvest animate-wave-4 rounded-full h-8" />
                <span className="w-1.5 bg-harvest animate-wave-5 rounded-full h-8" />
              </div>
            )}

            {/* Live Speaking Indicator */}
            {isListening && transcript && (
              <div className="bg-forest-light/60 px-4 py-2.5 rounded-2xl border border-harvest/40 max-w-md mx-auto animate-fadeIn">
                <p className="text-xs text-harvest uppercase font-bold tracking-wider">Hearing you say:</p>
                <p className="text-sm font-semibold italic text-paper">"{transcript}"</p>
              </div>
            )}

            {/* Status Subtext */}
            <p className="text-sm font-semibold text-paper-muted">
              {isListening
                ? (lang === 'sat' ? 'Recording Santhali audio... tap to finish' : t('voiceListening'))
                : isProcessing
                  ? "ADISETU AI is analyzing your specific agricultural question..."
                  : isPlayingAudio
                    ? "Speaking advisory answer aloud..."
                    : t('voicePlaceholder')}
            </p>

            {/* Direct Text Question Input */}
            <form onSubmit={handleSendText} className="pt-2 flex items-center gap-2 w-full max-w-lg mx-auto min-w-0">
              <input
                ref={textInputRef}
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={
                  lang === 'hi'
                    ? "फसल, खाद या कीट का सवाल लिखें..."
                    : lang === 'kru'
                      ? "खेत, खाद या मंदर का सवाल लिखें..."
                      : lang === 'sat'
                        ? "ᱪᱟᱥ ᱟᱨ ᱨᱟᱱ ᱵᱟᱵᱚᱛ ᱠᱩᱠᱞᱤ ᱚᱞ ᱢᱮ..."
                        : "Type any farming question here..."
                }
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-2xl bg-forest-light/90 border border-leaf-soft/40 text-paper placeholder-paper-muted/60 text-sm focus:outline-none focus:ring-2 focus:ring-harvest"
              />
              <button
                type="submit"
                disabled={isProcessing || !textInput.trim()}
                className="shrink-0 px-4 py-2.5 rounded-2xl bg-harvest text-forest-dark font-black text-sm hover:bg-harvest-amber transition-all flex items-center gap-1.5 shadow-md disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>Ask</span>
              </button>
            </form>

            {/* Diverse Agricultural Quick Questions Chips */}
            <div className="pt-4 border-t border-forest-light/40 space-y-2.5">
              <p className="text-xs text-paper-muted uppercase font-bold tracking-wider">
                Ask a Specific Question (Click to test):
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {samplePrompts.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleQuickPrompt(item.text)}
                    disabled={isProcessing}
                    className="px-3 py-1.5 rounded-xl bg-forest-light/80 border border-leaf-soft/40 text-xs font-bold text-paper hover:bg-forest-light hover:border-harvest transition-all flex items-center gap-1.5 shadow-xs"
                    title={item.text}
                  >
                    <span className="text-harvest font-black">•</span>
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* MULTI-TURN CONVERSATION THREAD */}
          {chatHistory.length > 0 && (
            <div className="bg-paper-card rounded-3xl p-6 sm:p-8 border border-paper-dark shadow-soft-natural space-y-5 animate-fadeIn">

              {/* Thread Header */}
              <div className="flex items-center justify-between border-b border-paper-dark pb-3">
                <div className="flex items-center gap-2 text-forest font-black text-sm uppercase tracking-wider">
                  <MessageSquare className="w-4 h-4 text-harvest" />
                  <span>Farm Consultation Thread ({chatHistory.filter(m => m.role === 'user').length} questions)</span>
                </div>

                <button
                  onClick={handleClearHistory}
                  className="px-3 py-1 rounded-xl bg-paper border border-paper-dark text-xs font-bold text-charcoal-muted hover:text-red-600 flex items-center gap-1.5 transition-all"
                  title="Clear conversation history and start fresh"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Conversation</span>
                </button>
              </div>

              {/* Chat Messages Feed */}
              <div className="space-y-4">
                {chatHistory.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-4 sm:p-5 rounded-2xl transition-all ${msg.role === 'user'
                        ? 'bg-paper border border-paper-dark text-forest ml-4 sm:ml-12 space-y-1'
                        : 'bg-forest text-paper mr-4 sm:mr-12 space-y-2 shadow-md'
                      }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className={`flex items-center gap-1.5 uppercase tracking-wider ${msg.role === 'user' ? 'text-harvest' : 'text-harvest-amber'
                        }`}>
                        {msg.role === 'user' ? (
                          <>
                            <User className="w-3.5 h-3.5" />
                            <span>Farmer Question</span>
                          </>
                        ) : (
                          <>
                            <Sprout className="w-3.5 h-3.5" />
                            <span>ADISETU AI Advisory</span>
                          </>
                        )}
                      </span>

                      <div className="flex items-center gap-3">
                        <span className="text-xxs opacity-70">{msg.timestamp}</span>
                        {msg.role === 'assistant' && (
                          <button
                            onClick={() => playAudioResponse(msg.content)}
                            className="px-2.5 py-0.5 rounded-lg bg-forest-light text-paper text-xxs font-bold hover:bg-forest-light/80 flex items-center gap-1 transition-all"
                            title="Play this response out loud"
                          >
                            <Volume2 className="w-3 h-3 text-harvest" />
                            <span>Replay Voice</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <p className={`text-sm leading-relaxed ${msg.role === 'user' ? 'font-bold italic' : 'font-medium'}`}>
                      {msg.content}
                    </p>

                    {msg.role === 'assistant' && (
                      <RecommendedInputsBar
                        items={extractRecommendations(msg.content)}
                        source="Voice Advisory"
                        dark
                      />
                    )}
                  </div>
                ))}

                {/* Processing Bubble */}
                {isProcessing && (
                  <div className="p-4 rounded-2xl bg-forest/80 text-paper mr-8 space-y-2 animate-pulse">
                    <span className="text-xs font-bold text-harvest-amber flex items-center gap-1.5 uppercase">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Analyzing your question with live agricultural intelligence...
                    </span>
                    <div className="flex gap-1.5 py-1">
                      <span className="w-2 h-2 rounded-full bg-harvest animate-bounce" />
                      <span className="w-2 h-2 rounded-full bg-harvest animate-bounce [animation-delay:0.2s]" />
                      <span className="w-2 h-2 rounded-full bg-harvest animate-bounce [animation-delay:0.4s]" />
                    </div>
                  </div>
                )}
              </div>

            </div>
          )}
        </>
      )}

    </section>
  );
};
