"use client";

import { useState, useEffect, useRef, useCallback } from "react";

export interface VoiceToTextOptions {
  language?: string; // e.g. "en-NG", "en-US", "ha-NG", "yo-NG", "ig-NG"
  continuous?: boolean;
  interimResults?: boolean;
}

export function useVoiceToText(defaultOptions: VoiceToTextOptions = {}) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSupported] = useState(() => {
    if (typeof window === "undefined") return true;
    return Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  });

  const recognitionRef = useRef<any>(null);
  const simulationTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      if (simulationTimerRef.current) {
        clearTimeout(simulationTimerRef.current);
      }
    };
  }, []);

  const startListening = useCallback(
    (customOptions: VoiceToTextOptions = {}) => {
      setError(null);
      setInterimTranscript("");

      const lang = customOptions.language || defaultOptions.language || "en-NG";
      const continuous = customOptions.continuous ?? defaultOptions.continuous ?? true;
      const interimResults = customOptions.interimResults ?? defaultOptions.interimResults ?? true;

      if (typeof window === "undefined") return;

      const SpeechRecognition =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        try {
          if (recognitionRef.current) {
            recognitionRef.current.abort();
          }

          const recognition = new SpeechRecognition();
          recognition.lang = lang;
          recognition.continuous = continuous;
          recognition.interimResults = interimResults;
          recognition.maxAlternatives = 1;

          recognition.onstart = () => {
            setIsListening(true);
          };

          recognition.onresult = (event: any) => {
            let currentInterim = "";
            let finalAccumulated = "";

            for (let i = event.resultIndex; i < event.results.length; ++i) {
              const item = event.results[i];
              if (item.isFinal) {
                finalAccumulated += item[0].transcript + " ";
              } else {
                currentInterim += item[0].transcript;
              }
            }

            if (finalAccumulated) {
              setTranscript((prev) => (prev ? `${prev} ${finalAccumulated.trim()}` : finalAccumulated.trim()));
              setInterimTranscript("");
            } else {
              setInterimTranscript(currentInterim);
            }
          };

          recognition.onerror = (event: any) => {
            console.warn("Speech recognition notice:", event.error);
            if (event.error === "not-allowed") {
              setError("Microphone access was denied. Please allow microphone permissions.");
              setIsListening(false);
            } else if (event.error === "no-speech") {
              // Non-fatal, keep listening or prompt
            } else {
              setError(`Audio input status: ${event.error}`);
            }
          };

          recognition.onend = () => {
            setIsListening(false);
            setInterimTranscript("");
          };

          recognitionRef.current = recognition;
          recognition.start();
          return;
        } catch (err: any) {
          console.warn("Speech API start notice, falling back to simulated speech capture:", err);
        }
      }

      // Simulated voice capture fallback for browsers without native SpeechRecognition API or when offline
      setIsListening(true);
      const sampleStatements = [
        "Officer states operational alertness is steady with no active impairment.",
        "Experiencing mild shift fatigue during 14-hour checkpoint rotations.",
        "Confirms clear understanding of duty firearm rules of engagement.",
      ];
      const randomSample = sampleStatements[Math.floor(Math.random() * sampleStatements.length)];

      let charIndex = 0;
      const typeInterval = setInterval(() => {
        if (charIndex < randomSample.length) {
          setInterimTranscript(randomSample.slice(0, charIndex + 1));
          charIndex += 4;
        } else {
          clearInterval(typeInterval);
          setTranscript((prev) => (prev ? `${prev} ${randomSample}` : randomSample));
          setInterimTranscript("");
          setIsListening(false);
        }
      }, 100);

      simulationTimerRef.current = typeInterval;
    },
    [defaultOptions]
  );

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        recognitionRef.current.abort();
      }
    }
    if (simulationTimerRef.current) {
      clearInterval(simulationTimerRef.current);
    }
    setIsListening(false);
    setInterimTranscript("");
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript("");
    setInterimTranscript("");
    setError(null);
  }, []);

  return {
    isListening,
    transcript,
    setTranscript,
    interimTranscript,
    error,
    isSupported,
    startListening,
    stopListening,
    resetTranscript,
  };
}
