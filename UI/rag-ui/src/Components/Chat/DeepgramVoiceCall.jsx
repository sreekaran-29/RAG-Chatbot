import React, { useState, useRef } from "react";

export default function DeepgramVoiceCall({ onClose, baseURI }) {
  const [isListening, setIsListening] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [transcript, setTranscript] = useState("");
  const audioContextRef = useRef(null);
  const animationIdRef = useRef(null);
  const analyserRef = useRef(null);

  /* -----------------------------
        SPEECH-TO-TEXT (UI)
  ------------------------------ */
  const startListening = async () => {
    try {
      const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;

      if (!SpeechRecognition) {
        alert("Speech Recognition not supported in this browser.");
        return;
      }

      const recognition = new SpeechRecognition();
      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.continuous = false;

      recognition.onstart = () => {
        setIsListening(true);
        setTranscript("");
      };

      recognition.onresult = async (e) => {
        const text = e.results[0][0].transcript;
        setTranscript(text);
        setIsListening(false);

        // Send recognized text to your backend
        await sendTextToBackend(text);
      };

      recognition.onerror = (err) => {
        console.error("Speech Recognition Error:", err);
        setIsListening(false);
      };

      recognition.start();
    } catch (error) {
      console.error("Mic Error:", error);
    }
  };

  /* -----------------------------
        SEND TEXT TO BACKEND
  ------------------------------ */
  const sendTextToBackend = async (text) => {
    try {
      const response = await fetch(
        `${baseURI}/synthesize?prompt=${encodeURIComponent(text)}`,
        { method: "POST" }
      );

      playStreamingAudio(response.body);
    } catch (error) {
      console.error("Backend Error:", error);
    }
  };

  /* -----------------------------
      PLAY STREAMED WAV AUDIO
  ------------------------------ */
  const playStreamingAudio = async (stream) => {
    try {
      const audioContext =
        audioContextRef.current ||
        new (window.AudioContext || window.webkitAudioContext)({
          sampleRate: 16000,
        });

      audioContextRef.current = audioContext;

      const analyser = audioContext.createAnalyser();
      analyserRef.current = analyser;

      visualizeAudio();

      const reader = stream.getReader();
      let chunks = [];
      let size = 0;

      setIsPlaying(true);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        chunks.push(value);
        size += value.length;
      }

      const audioBytes = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) {
        audioBytes.set(chunk, offset);
        offset += chunk.length;
      }

      const decoded = await audioContext.decodeAudioData(audioBytes.buffer);

      const source = audioContext.createBufferSource();
      source.buffer = decoded;
      source.connect(analyser);
      analyser.connect(audioContext.destination);

      source.onended = () => {
        setIsPlaying(false);
        setAudioLevel(0);
        cancelAnimationFrame(animationIdRef.current);
      };

      source.start(0);
    } catch (err) {
      console.error("Audio Playback Error:", err);
      setIsPlaying(false);
    }
  };

  /* -----------------------------
        AUDIO VISUALIZER
  ------------------------------ */
  const visualizeAudio = () => {
    if (!analyserRef.current) return;

    const analyser = analyserRef.current;
    const data = new Uint8Array(analyser.frequencyBinCount);

    const loop = () => {
      analyser.getByteFrequencyData(data);
      const avg = data.reduce((a, b) => a + b) / data.length;
      setAudioLevel(avg / 255);
      animationIdRef.current = requestAnimationFrame(loop);
    };

    loop();
  };

  /* -----------------------------
                UI
  ------------------------------ */
  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        background: "#000",
        color: "#fff",
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Close Button */}
      <button
        onClick={onClose}
        style={{
          position: "absolute",
          right: "20px",
          top: "20px",
          fontSize: "26px",
          background: "none",
          border: "none",
          color: "#fff",
          cursor: "pointer",
        }}
      >
        ✕
      </button>

      {/* Visualizer */}
      <div
        style={{
          width: `${180 + audioLevel * 60}px`,
          height: `${180 + audioLevel * 60}px`,
          borderRadius: "50%",
          backgroundColor: "rgba(255,255,255,0.05)",
          boxShadow: `0 0 ${20 + audioLevel * 80}px rgba(255,255,255,0.3)`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: "40px",
          transition: "0.1s linear",
        }}
      >
        <i className="bi bi-soundwave fs-1"></i>
      </div>

      {/* Transcript */}
      {transcript && (
        <div style={{ marginBottom: "20px", fontSize: "18px", opacity: 0.8 }}>
          <strong>You:</strong> {transcript}
        </div>
      )}

      {/* Status */}
      {isListening && <p>🎤 Listening...</p>}
      {isPlaying && <p>🔊 Playing response...</p>}

      {/* Main Button */}
      <button
        onClick={startListening}
        disabled={isPlaying}
        style={{
          width: "90px",
          height: "90px",
          borderRadius: "50%",
          background: isListening ? "#e63946" : "#1d3557",
          color: "#fff",
          border: "none",
          fontSize: "30px",
          cursor: isPlaying ? "not-allowed" : "pointer",
          boxShadow: "0 0 15px rgba(255,255,255,0.2)",
        }}
      >
        🎤
      </button>
    </div>
  );
}
