import { useState, useRef, useCallback, useEffect } from 'react'

const LANGUAGES = ['mr-IN', 'hi-IN', 'en-IN']

export default function useVoice({ onResult, lang = 'mr-IN' }) {
  const [isListening, setIsListening]     = useState(false)
  const [transcript, setTranscript]       = useState('')
  const [supported, setSupported]         = useState(true)
  const [currentLang, setCurrentLang]     = useState(lang)
  const recognitionRef                    = useRef(null)
  const shouldRestartRef                  = useRef(false)

  // Check support
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) setSupported(false)
  }, [])

  const buildRecognition = useCallback((language) => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return null

    const rec = new SpeechRecognition()
    rec.lang            = language
    rec.continuous      = true
    rec.interimResults  = true
    rec.maxAlternatives = 1

    rec.onresult = (event) => {
      let interim = ''
      let final   = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript
        if (event.results[i].isFinal) final += t
        else interim += t
      }
      setTranscript(interim || final)
      if (final.trim() && onResult) onResult(final.trim())
    }

    rec.onerror = (event) => {
      // Ignore no-speech (common when waiting)
      if (event.error !== 'no-speech') console.warn('Speech error:', event.error)
    }

    rec.onend = () => {
      if (shouldRestartRef.current) {
        // Continuous mode — restart automatically
        try { rec.start() } catch (_) {}
      } else {
        setIsListening(false)
        setTranscript('')
      }
    }

    return rec
  }, [onResult])

  const startListening = useCallback(() => {
    if (!supported) return
    const rec = buildRecognition(currentLang)
    if (!rec) return
    recognitionRef.current    = rec
    shouldRestartRef.current  = true
    try {
      rec.start()
      setIsListening(true)
      setTranscript('')
    } catch (err) {
      console.warn('Could not start recognition:', err)
    }
  }, [supported, buildRecognition, currentLang])

  const stopListening = useCallback(() => {
    shouldRestartRef.current = false
    recognitionRef.current?.stop()
    setIsListening(false)
    setTranscript('')
  }, [])

  const toggleListening = useCallback(() => {
    if (isListening) stopListening()
    else             startListening()
  }, [isListening, startListening, stopListening])

  // Cleanup on unmount
  useEffect(() => () => {
    shouldRestartRef.current = false
    recognitionRef.current?.abort()
  }, [])

  return {
    isListening,
    transcript,
    supported,
    currentLang,
    setCurrentLang,
    startListening,
    stopListening,
    toggleListening,
    availableLanguages: LANGUAGES,
  }
}
