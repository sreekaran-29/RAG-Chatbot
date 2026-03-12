import React, { useEffect, useState, useRef } from "react";
import ApiCallButton from "./ApiCallButton";
import MicInputButton from "./MicInputButton";
import { generate, getQuestions } from "../Services/ApiCalls";
import DeepgramCallButton from "./DeepgramCallButton";
import DeepgramVoiceCall from "./DeepgramVoiceCall";


function ChatInput({ prompt, setPrompt, promptlog, setPromptlog, roles, baseURI }) {
  const [loading, setloading] = useState(false);
  const [text, setText] = useState("");
  const trimmedinput = prompt.trim();
  const [islistening, setIslistening] = useState(false);
  const [questions, setQuestions] = React.useState([]);
  const questionContainerRef = useRef(null);
  const [showCall, setShowCall] = useState(false);   
  
  const loadQuestions = async () => {
    try {
      const response = await getQuestions(baseURI);
      if (response.is_success) {
        setQuestions((prev) => [...prev, ...response.data.questions]);
      }
    } catch (error) {
      console.error("Error loading questions:", error);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, []);

  useEffect(() => {
    window.addEventListener("keydown", handlekeypress);
    return () => window.removeEventListener("keydown", handlekeypress);
  });

  const handlekeypress = (event) => {
    if (!loading && event.key === "Enter") {
      event.preventDefault();
      if (trimmedinput.length > 0) handleclick(prompt);
    }
  };

  const handleQuestionClick = (question) => {
    if (loading) return;
    setloading(true);
    setPrompt("");
    setText("");
    setQuestions((prev) => prev.filter((q) => q !== question));
    apicall(question);
  };

  const handleChange = (e) => {
    setPrompt(e.target.value);
    setText(e.target.value);
  };

  const handleclick = (value) => {
    if (loading) return;
    setloading(true);
    setPrompt("");
    setText("");
    apicall(value);
  };

  const apicall = async (value) => {
    try {
      setPromptlog((prev) => [...prev, { prompt: value, response: "" }]);
      let streamedResponse = "";

      await generate({ prompt: value }, (chunk, full) => {
        streamedResponse = full;
        setPromptlog((prev) => {
          const updated = [...prev];
          updated[updated.length - 1].response = full;
          return updated;
        });
      });

      setloading(false);
    } catch (error) {
      setloading(false);
    }
  };

  return (
    <div className={`mb-1 ${promptlog?.length > 0 ? "chatgrid-bottom" : "chatgrid"}`}>
      {promptlog.length === 0 && <h3>How May I help you?</h3>}

      <div className={`border ${promptlog?.length > 0 ? "w-100" : ""} p-2 chatbox d-flex flex-column`} style={{ borderRadius: "20px" }}>

        {questions.length > 0 && (
          <div className="mb-2">
            <div className="d-flex align-items-center" style={{ overflow: "hidden" }}>
              <button className="btn btn-outline-secondary me-1" onClick={() => questionContainerRef.current.scrollBy({ left: -200, behavior: "smooth" })}>
                <i className="bi bi-chevron-left"></i>
              </button>

              <div ref={questionContainerRef} className="d-flex flex-nowrap hide-horizontal-scrollbar"
                style={{
                  overflowX: "auto",
                  scrollBehavior: "smooth",
                  gap: "8px",
                  padding: "4px 0"
                }}
              >
                {questions.map((q, i) => (
                  <div key={i}
                    className="bg-light p-2 rounded"
                    style={{ cursor: "pointer", minWidth: "fit-content" }}
                    onClick={() => handleQuestionClick(q)}
                  >
                    {q.replace("**", "")}
                  </div>
                ))}
              </div>

              <button className="btn btn-outline-secondary ms-1" onClick={() => questionContainerRef.current.scrollBy({ left: 200, behavior: "smooth" })}>
                <i className="bi bi-chevron-right"></i>
              </button>
            </div>
          </div>
        )}

        <div className="d-flex flex-row align-items-center">
          <textarea
            style={{ resize: "none", width: "90%" }}
            className="ms-2 p-1"
            placeholder="ask me anything"
            onChange={handleChange}
            onKeyDown={handlekeypress}
            value={text}
          ></textarea>

          {trimmedinput.length > 0 && !loading && !islistening && <ApiCallButton handleClick={handleclick} loading={loading} prompt={prompt} />}

          {!loading && trimmedinput.length === 0 && (
            <MicInputButton setPrompt={setPrompt} handleclick={handleclick} setIslistening={setIslistening} setText={setText} />
          )}

          <DeepgramCallButton
            onClick={() => setShowCall(true)}
            disabled={loading || islistening}
          />

          {loading && (
            <div className="d-flex justify-content-center align-items-center border px-2 py-3 rounded-5">
              <div className="loader"></div>
            </div>
          )}
        </div>
      </div>
      {showCall && <DeepgramVoiceCall onClose={() => setShowCall(false)} baseURI="http://127.0.0.1:8000/api/prompt" />}
    </div>
  );
}

export default ChatInput;