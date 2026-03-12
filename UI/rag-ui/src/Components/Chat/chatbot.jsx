import React, { useEffect, useState } from "react";
import ApiCallButton from "./ApiCallButton";
import MicInputButton from "./MicInputButton";
import AgoraCallButton from "./AgoraCallButton";
import AgoraVoiceCall from "./AgoraVoiceCall";
import { generate } from "../../Services/ApiCalls";

const Chatbot = ({ prompt, setPrompt, promptlog, setPromptlog, roles, baseURI }) => {
    const [loading, setLoading] = useState(false);
    const [text, setText] = useState("");
    const trimmedinput = prompt.trim();
    const [islistening, setIslistening] = useState(false);

    const [showCall, setShowCall] = useState(false); // Agora Call Screen

    // ----------------------------------------
    // ENTER KEY HANDLER
    // ----------------------------------------
    useEffect(() => {
        window.addEventListener("keydown", handleKeyPress);
        return () => {
            window.removeEventListener("keydown", handleKeyPress);
        };
    });

    const handleKeyPress = (event) => {
        if (!loading && event.key === "Enter") {
            event.preventDefault();
            if (trimmedinput.length > 0) {
                handleClick(prompt);
            }
        }
    };

    // ----------------------------------------
    // TEXT INPUT
    // ----------------------------------------
    const handleChange = (e) => {
        setPrompt(e.target.value);
        setText(e.target.value);
    };

    // ----------------------------------------
    // SEND BUTTON CLICK
    // ----------------------------------------
    const handleClick = (value) => {
        setLoading(true);
        setPromptlog([...promptlog, { prompt: value }]);
        callAPI(value);
        setPrompt("");
        setText("");
    };

    // ----------------------------------------
    // API CALL
    // ----------------------------------------
    const callAPI = async (value) => {
        try {
            const payload = { prompt: value, role: roles };
            const response = await generate(payload, baseURI);

            if (response.status === 200) {
                setPromptlog([
                    ...promptlog,
                    {
                        prompt: value,
                        response: response.data.response
                    }
                ]);
            }
        } finally {
            setLoading(false);
        }
    };

    // ----------------------------------------
    // UI
    // ----------------------------------------
    return (
        <>
            <div className={`mb-4 ${promptlog?.length > 0 ? "chatgrid-bottom" : "chatgrid"}`}>
                {promptlog.length === 0 && <h3>How May I help you?</h3>}

                <div className="border p-2 chatbox" style={{ borderRadius: "20px" }}>
                    <div className="d-flex justify-content-between">
                        <textarea
                            style={{ resize: "none", width: "100%" }}
                            className="my-2"
                            placeholder="ask me anything"
                            onChange={handleChange}
                            onKeyDown={handleKeyPress}
                            value={text}
                        ></textarea>
                    </div>

                    {/* Bottom Button Section */}
                    <div className="d-flex justify-content-end gap-2">

                        {/* Send */}
                        {trimmedinput.length > 0 && !loading && !islistening && (
                            <ApiCallButton
                                handleClick={handleClick}
                                loading={loading}
                                prompt={prompt}
                            />
                        )}

                        {/* {!loading && trimmedinput.length === 0 && (
                            <MicInputButton
                                setPrompt={setPrompt}
                                handleclick={handleClick}
                                setIslistening={setIslistening}
                                setText={setText}
                            />
                        )} */}

                        {/* AGORA CALL BUTTON */}
                        {!loading && (
                            <AgoraCallButton
                                onClick={() => setShowCall(true)}
                                disabled={loading || islistening}
                            />
                        )}

                        {/* Loading Spinner */}
                        {loading && (
                            <div className="d-flex justify-content-center align-items-center border px-2 py-3 rounded-5">
                                <div className="loader"></div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* AGORA FULL-SCREEN CALL UI */}
            {showCall && <AgoraVoiceCall onClose={() => setShowCall(false)} />}
        </>
    );
};

export default Chatbot;
