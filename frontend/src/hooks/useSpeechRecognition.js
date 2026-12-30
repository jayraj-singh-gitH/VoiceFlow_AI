import { useCallback, useEffect, useRef, useState } from 'react';

const getSpeechRecognitionConstructor = () => {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
};

const ERROR_MESSAGES = {
  'not-allowed':
    'Microphone permission was denied. Allow microphone access in your browser settings or use text input below.',
  'service-not-allowed':
    'Speech recognition service is unavailable or blocked in this browser. Please use text input instead.',
  'no-speech': 'No speech was detected. Please try speaking again or type your command below.',
  'audio-capture':
    'No working microphone was detected. Check your audio input device or use text input below.',
  network:
    'A network error occurred during speech recognition. Check your connection, retry, or use text input.',
  'language-not-supported':
    'The selected recognition language is not supported by this browser. Try English (US).',
  aborted: '',
};

export const SUPPORTED_SPEECH_LANGUAGES = [
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-IN', label: 'English (India)' },
  { code: 'en-GB', label: 'English (UK)' },
];

export function useSpeechRecognition({ initialLanguage = 'en-US', onFinalTranscript } = {}) {
  const [supported] = useState(() => Boolean(getSpeechRecognitionConstructor()));
  const [language, setLanguage] = useState(initialLanguage);
  const [listening, setListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');

  const recognitionRef = useRef(null);
  const onFinalRef = useRef(onFinalTranscript);
  const accumulatedFinalRef = useRef('');
  const dispatchedRef = useRef(false);

  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  const stop = useCallback(() => {
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // Ignore stop errors if recognition already ended.
      }
    }
  }, []);

  const reset = useCallback(() => {
    setInterimTranscript('');
    setFinalTranscript('');
    setError('');
    setErrorCode('');
    accumulatedFinalRef.current = '';
  }, []);

  const start = useCallback(() => {
    const SpeechRecognitionCtor = getSpeechRecognitionConstructor();
    if (!SpeechRecognitionCtor) {
      setErrorCode('unsupported');
      setError(
        'Voice recognition is not supported in this browser. Use the text input below instead.'
      );
      return;
    }

    // Stop any previous instance cleanly before starting a new session.
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors.
      }
      recognitionRef.current = null;
    }

    setError('');
    setErrorCode('');
    setInterimTranscript('');
    setFinalTranscript('');
    accumulatedFinalRef.current = '';
    dispatchedRef.current = false;

    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.lang = language;

    recognition.onstart = () => {
      setListening(true);
    };

    recognition.onresult = (event) => {
      let interim = '';
      let finalChunk = '';

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = result[0]?.transcript || '';
        if (result.isFinal) {
          finalChunk += text;
        } else {
          interim += text;
        }
      }

      if (finalChunk) {
        accumulatedFinalRef.current = `${accumulatedFinalRef.current} ${finalChunk}`.trim();
        setFinalTranscript(accumulatedFinalRef.current);
      }
      setInterimTranscript(interim.trim());
    };

    recognition.onerror = (event) => {
      const code = event.error || 'unknown';
      setErrorCode(code);
      if (code in ERROR_MESSAGES) {
        if (ERROR_MESSAGES[code]) setError(ERROR_MESSAGES[code]);
      } else {
        setError('Speech recognition failed. Please try again or type your command below.');
      }
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
      setInterimTranscript('');
      recognitionRef.current = null;

      const text = accumulatedFinalRef.current.trim();
      if (text && !dispatchedRef.current && typeof onFinalRef.current === 'function') {
        dispatchedRef.current = true;
        onFinalRef.current(text);
      }
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setListening(false);
      setErrorCode('start-failed');
      setError('Could not start the microphone. Please retry or use text input below.');
    }
  }, [language]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors.
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  return {
    supported,
    listening,
    language,
    setLanguage,
    interimTranscript,
    finalTranscript,
    error,
    errorCode,
    start,
    stop,
    reset,
  };
}
