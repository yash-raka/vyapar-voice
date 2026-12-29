import { useState, useRef, useCallback, useEffect } from 'react';

const LANGUAGES = [
  { code: 'mr-IN', label: 'मराठी (Marathi)' },
  { code: 'hi-IN', label: 'हिन्दी (Hindi)' },
  { code: 'en-IN', label: 'English (India)' },
];

export default function useVoice({ onResult, lang = 'mr-IN' }) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [supported, setSupported] = useState(true);
  const [currentLang, setCurrentLang] = useState(lang);
  const recognitionRef = useRef(null);
  const shouldRestartRef = useRef(false);
  const onResultRef = useRef(onResult);

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) setSupported(false);
  }, []);

  const buildRecognition = useCallback((language) => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return null;

    const rec = new SpeechRecognition();
    rec.lang = language;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      let interim = '';
      let final = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) final += t;
        else interim += t;
      }
      setTranscript(interim || final);
      if (final.trim() && onResultRef.current) {
        onResultRef.current(final.trim());
      }
    };

    rec.onerror = (event) => {
      if (event.error !== 'no-speech') {
        console.warn('Speech error:', event.error);
      }
    };

    rec.onend = () => {
      if (shouldRestartRef.current) {
        try {
          rec.start();
        } catch (_) {}
      } else {
        setIsListening(false);
        setTranscript('');
      }
    };

    return rec;
  }, []);

  const startListening = useCallback(() => {
    if (!supported) return;
    const rec = buildRecognition(currentLang);
    if (!rec) return;
    recognitionRef.current = rec;
    shouldRestartRef.current = true;
    try {
      rec.start();
      setIsListening(true);
      setTranscript('');
    } catch (err) {
      console.warn('Could not start recognition:', err);
    }
  }, [supported, buildRecognition, currentLang]);

  const stopListening = useCallback(() => {
    shouldRestartRef.current = false;
    recognitionRef.current?.stop();
    setIsListening(false);
    setTranscript('');
  }, []);

  const toggleListening = useCallback(() => {
    if (isListening) stopListening();
    else startListening();
  }, [isListening, startListening, stopListening]);

  const changeLanguage = useCallback(
    (newLang) => {
      setCurrentLang(newLang);
      if (isListening) {
        shouldRestartRef.current = false;
        recognitionRef.current?.stop();
        setTimeout(() => {
          const rec = buildRecognition(newLang);
          if (rec) {
            recognitionRef.current = rec;
            shouldRestartRef.current = true;
            try {
              rec.start();
              setIsListening(true);
            } catch (_) {}
          }
        }, 150);
      }
    },
    [isListening, buildRecognition]
  );

  useEffect(
    () => () => {
      shouldRestartRef.current = false;
      recognitionRef.current?.abort();
    },
    []
  );

  return {
    isListening,
    transcript,
    supported,
    currentLang,
    setCurrentLang: changeLanguage,
    startListening,
    stopListening,
    toggleListening,
    availableLanguages: LANGUAGES,
  };
}
