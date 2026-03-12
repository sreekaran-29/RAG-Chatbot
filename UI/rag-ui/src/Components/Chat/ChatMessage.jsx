/*  ChatMessage.jsx  */
import React, { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import {
  PlayArrow,
  Pause,
  Stop,
  ContentCopy,
  VolumeUp,
} from "@mui/icons-material";
import { IconButton, Tooltip } from "@mui/material";
import { toast } from "react-toastify";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

function ChatMessage({ promptlog, num }) {
  // Auto-scroll when promptlog changes (new message added)
  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [promptlog]);
  const chatRef = useRef(null);
  const [displayedResponses, setDisplayedResponses] = useState({});
  const [isRendering, setIsRendering] = useState({});

  const [speakingIdx, setSpeakingIdx] = useState(null);
  const [pausedIdx, setPausedIdx] = useState(null);
  const utteranceRef = useRef(null);

  const allowedLangs = ["en-US", "en-GB", "en-CA", "en-AU", "en-NZ", "en-IN"];

  useEffect(() => {
    if (promptlog.length === 0) return;
    const idx = promptlog.length - 1;
    const full = String(promptlog[idx].response ?? "");
    const cur = displayedResponses[idx] ?? "";

    if (cur === full || isRendering[idx]) return;

    const start = cur.length;
    let pos = start;
    setIsRendering((p) => ({ ...p, [idx]: true }));

    const iv = setInterval(() => {
      if (pos < full.length) {
        pos++;
        setDisplayedResponses((p) => ({
          ...p,
          [idx]: full.slice(0, pos),
        }));
      } else {
        clearInterval(iv);
        setIsRendering((p) => ({ ...p, [idx]: false }));
      }
    }, 30);

    return () => clearInterval(iv);
  }, [promptlog, displayedResponses, isRendering]);

  const getVoices = () => {
    return window.speechSynthesis
      .getVoices()
      .filter((v) => allowedLangs.includes(v.lang))
      .slice(0, 8);
  };

  const startSpeaking = (text, idx) => {
    window.speechSynthesis.cancel();
    const voices = getVoices();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voices[num] ?? voices[1] ?? null;

    utterance.onstart = () => setSpeakingIdx(idx);
    utterance.onend = () => {
      setSpeakingIdx(null);
      setPausedIdx(null);
      utteranceRef.current = null;
    };
    utterance.onerror = () => {
      setSpeakingIdx(null);
      setPausedIdx(null);
      utteranceRef.current = null;
    };

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const togglePlayPause = (idx) => {
    const text = promptlog[idx].response ?? "";
    if (speakingIdx === idx) {
      // currently speaking → pause
      window.speechSynthesis.pause();
      setPausedIdx(idx);
    } else if (pausedIdx === idx) {
      // paused → resume
      window.speechSynthesis.resume();
      setPausedIdx(null);
    } else {
      // start fresh
      startSpeaking(text, idx);
    }
  };

  const stopSpeaking = () => {
    window.speechSynthesis.cancel();
    setSpeakingIdx(null);
    setPausedIdx(null);
    utteranceRef.current = null;
  };

  const copyText = (idx) => {
    const plain = promptlog[idx].response ?? "";
    navigator.clipboard.writeText(plain).then(() => {
      toast.success("Copied to clipboard!");
    });
  };

  useEffect(() => {
    return () => window.speechSynthesis.cancel();
  }, []);

  return (
    <div
      ref={chatRef}
      style={{
        maxHeight: "79vh",
        overflowY: "auto",
        marginTop: "1rem",
        zIndex: 0,
        width: "100%",
        height: "100%",
        scrollBehavior: "smooth",
      }}
      className="px-2 d-flex flex-column align-items-md-center totalprompt"
    >
      {promptlog.map((msg, idx) => (
        <div className="prompt w-100" key={idx}>
          {/* USER PROMPT */}
          {msg.prompt && (
            <div className="d-flex justify-content-end my-2">
              <div
                className="rounded-4 p-3 ragchatbox-white-color ragchatbox-lightblack-bg fw-semibold"
                style={{ maxWidth: "75%" }}
              >
                <p className="mb-0">{msg.prompt}</p>
              </div>
            </div>
          )}

          {/* AI RESPONSE + CONTROLS */}
          {msg.response && (
            <div className="d-flex flex-column w-100 my-2">
              <div
                className="rounded-4 p-3 chat-response"
                style={{
                  maxWidth: "90%",
                  alignSelf: "flex-start",
                  backgroundColor:
                    speakingIdx === idx ? "#e3f2fd" : "#f5f5f5",
                }}
              >
                {/* <Markdown>
                  {displayedResponses[idx] ?? msg.response}
                </Markdown> */}
                <div className="markdown">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {displayedResponses[idx] ?? msg.response}
                  </ReactMarkdown>
                </div>

              </div>

              {/* ICON CONTROLS */}
              <div className="d-flex gap-1 mt-1 align-self-start">
                {/* PLAY / PAUSE / RESUME */}
                <Tooltip
                  title={
                    speakingIdx === idx
                      ? "Pause"
                      : pausedIdx === idx
                        ? "Resume"
                        : "Play"
                  }
                >
                  <IconButton
                    size="small"
                    onClick={() => togglePlayPause(idx)}
                    color="primary"
                  >
                    {speakingIdx === idx ? (
                      <Pause fontSize="small" />
                    ) : pausedIdx === idx ? (
                      <PlayArrow fontSize="small" />
                    ) : (
                      <VolumeUp fontSize="small" />
                    )}
                  </IconButton>
                </Tooltip>

                {/* STOP */}
                <Tooltip title="Stop">
                  <IconButton
                    size="small"
                    onClick={stopSpeaking}
                    disabled={speakingIdx !== idx && pausedIdx !== idx}
                    color="error"
                  >
                    <Stop fontSize="small" />
                  </IconButton>
                </Tooltip>

                {/* COPY */}
                <Tooltip title="Copy">
                  <IconButton
                    size="small"
                    onClick={() => copyText(idx)}
                    color="default"
                  >
                    <ContentCopy fontSize="small" />
                  </IconButton>
                </Tooltip>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default ChatMessage;