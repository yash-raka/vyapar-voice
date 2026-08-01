import React from 'react'

export default function MicButton({ isListening, onToggle, supported }) {
  if (!supported) {
    return (
      <div className="mic-unsupported">
        <span>🎙️ Voice not supported in this browser</span>
        <small>Use Chrome for voice input</small>
      </div>
    )
  }

  return (
    <button
      id="mic-toggle-btn"
      className={`mic-btn ${isListening ? 'listening' : ''}`}
      onClick={onToggle}
      title={isListening ? 'Stop listening (click to stop)' : 'Start listening (click to start)'}
      aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
    >
      {/* Waveform bars — animated only when listening */}
      <div className="mic-waveform" aria-hidden="true">
        {[...Array(5)].map((_, i) => (
          <span key={i} className={`wave-bar bar-${i + 1}`} />
        ))}
      </div>

      {/* Mic icon */}
      <svg className="mic-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 1a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4z"/>
        <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
        <line x1="12" y1="19" x2="12" y2="23"/>
        <line x1="8"  y1="23" x2="16" y2="23"/>
      </svg>

      <span className="mic-label">
        {isListening ? 'Listening…' : 'Tap to Speak'}
      </span>

      {/* Pulse ring — only when listening */}
      {isListening && <span className="mic-pulse-ring" aria-hidden="true" />}
    </button>
  )
}
