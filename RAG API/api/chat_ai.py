# chat_ai.py
from fastapi import APIRouter, HTTPException, Request, Query, WebSocket, WebSocketDisconnect
from fastapi.security import HTTPBearer
from fastapi.responses import StreamingResponse
from helper.chroma_helper import collection, embed_texts
from model.response_model import ResponseModel
from services.llm_service import (
    generate_llm_response,
    generate_predefined_questions_from_context,
    start_ai_agent,
    generate_agora_token,
)
import io
import wave
import random
import os
import json
import time
import threading
import asyncio
from deepgram import DeepgramClient
import queue
from services.deepgram_service import DeepgramTTSService
from model.deepgram_model import TTSRequest
from deepgram.extensions.types.sockets import (
    SpeakV1TextMessage,
    SpeakV1ControlMessage
)

router = APIRouter()
security = HTTPBearer()
DEEPGRAM_API_KEY = os.getenv("DEEPGRAM_API_KEY")
dg = DeepgramClient(api_key=DEEPGRAM_API_KEY)
ACTIVE_AGENTS = {}

AI_AGENT_UID = int(os.getenv("AI_AGENT_UID", 1001))

@router.post("/generateResponse")
async def generate_response(request: Request, prompt: str = Query(...)):
    try:
        query_embedding = embed_texts([prompt])[0]

        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=10
        )

        context_chunks = results.get("documents", [[]])[0]
        context = "\n".join(context_chunks)

        def stream_llm():
            for chunk in generate_llm_response(context, prompt):
                yield chunk

        return StreamingResponse(stream_llm(), media_type="text/plain")

    except Exception as e:
        return ResponseModel(None, False, 500, str(e))

@router.get("/predefinedQuestions")
async def get_predefined_questions():
    try:
        results = collection.get()

        if results is None or "documents" not in results or len(results["documents"]) == 0:
            return ResponseModel(
                data={"questions": []},
                is_success=True,
                status_code=404,
                message="No documents found"
            )

        context_chunks = results["documents"][0]
        context = "\n".join(context_chunks)

        questions = generate_predefined_questions_from_context(context)

        return ResponseModel(
            data={"questions": questions},
            is_success=True,
            status_code=200,
            message="Success"
        )

    except Exception as e:
        return ResponseModel(None, False, 500, str(e))

def wrap_pcm_as_wav(pcm: bytes, sample_rate=16000, channels=1, sampwidth=2):
    """
    Wraps raw PCM bytes into a proper WAV container.
    Returns full WAV file bytes.
    """
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as wav_file:
        wav_file.setnchannels(channels)
        wav_file.setsampwidth(sampwidth)
        wav_file.setframerate(sample_rate)
        wav_file.writeframes(pcm)
    return buffer.getvalue()


@router.post("/synthesize")
async def synthesize_tts(prompt: str = Query(...)):
    """
    RAG → LLM → TTS → Stream WAV audio to UI.
    """
    try:
        query_embedding = embed_texts([prompt])[0]
        results = collection.query(query_embeddings=[query_embedding], n_results=3)

        context = "\n".join(results.get("documents", [[]])[0])
        rag_answer = "".join(generate_llm_response(context, prompt))
        print("RAG+LLM Answer:", rag_answer)
        async def audio_streamer():
            with dg.speak.v1.connect(
                model="aura-asteria-en",
                encoding="linear16",
                sample_rate=16000
            ) as conn:

                pcm_queue = asyncio.Queue()
                
                def on_message(msg):
                    if isinstance(msg, bytes):
                        pcm_queue.put_nowait(msg)

                conn.on("message", on_message)
                conn.start_listening()

                conn.send_text(SpeakV1TextMessage(text=rag_answer))
                conn.send_control(SpeakV1ControlMessage(type="Flush"))

                pcm_collected = bytearray()

                while True:
                    try:
                        pcm_chunk = await asyncio.wait_for(pcm_queue.get(), timeout=1)
                        pcm_collected.extend(pcm_chunk)
                    except asyncio.TimeoutError:
                        print("No more audio chunks received, ending stream.")
                        break

                conn.send_control(SpeakV1ControlMessage(type="Close"))
                await asyncio.sleep(0.2)

                wav_bytes = wrap_pcm_as_wav(bytes(pcm_collected))

                yield wav_bytes

        return StreamingResponse(
            audio_streamer(),
            media_type="audio/wav"
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/convoAI")
async def agora_llm(prompt: str = Query(...)):
    try:
        query_embedding = embed_texts([prompt])[0]

        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=3
        )

        context_chunks = results.get("documents", [[]])[0]
        context = "\n".join(context_chunks)

        rag_answer = "".join([chunk for chunk in generate_llm_response(context, prompt)])

        return {
            "choices": [
                {
                    "message": {
                        "role": "assistant",
                        "content": rag_answer
                    }
                }
            ]
        }

    except Exception as e:
        return {
            "choices": [
                {
                    "message": {
                        "role": "assistant",
                        "content": f"Error: {str(e)}"
                    }
                }
            ]
        }

@router.post("/agora/start-agent")
async def route_start_agent():
    try:
        channel = "convai_voice_demo"

        ai_token = generate_agora_token(channel, AI_AGENT_UID)
        print("AI Agent Token:", ai_token)

        result = await start_ai_agent(channel, ai_token)

        return result

    except Exception as e:
        return {"error": str(e)}

@router.get("/agora/client-token")
async def get_client_token(channel: str):
    try:
        uid = random.randint(10000, 99999999)   

        rtc_token = generate_agora_token(channel, uid)

        return {"rtc_token": rtc_token, "uid": uid}

    except Exception as e:
        return {"error": str(e)}

async def run_rag_llm(user_text: str) -> str:
    try:
        embedding = embed_texts([user_text])[0]
        result = collection.query(query_embeddings=[embedding], n_results=3)
        ctx_chunks = result.get("documents", [[]])[0]
        context = "\n".join(ctx_chunks)
    except Exception:
        context = ""

    response = ""
    for chunk in generate_llm_response(context, user_text):
        response += chunk
    return response




# @router.websocket("/ws/voice-agent")
# async def voice_agent(websocket: WebSocket):
#     await websocket.accept()

#     audio_q = queue.Queue()        # thread-safe bridging queue (async -> thread)
#     stop_event = threading.Event()
#     loop = asyncio.get_running_loop()

#     # Agent runner (runs in a background thread)
#     def agent_thread_fn():
#         conn_cm = None
#         try:
#             # connect() returns a context manager; enter it to get the connection object
#             conn_cm = deepgram.agent.v1.connect()
#             conn = conn_cm.__enter__()

#             # keepalive sender
#             def keepalive_loop():
#                 while not stop_event.is_set():
#                     time.sleep(5)
#                     try:
#                         conn.send(json.dumps({"type": "keepalive"}))
#                     except Exception:
#                         pass
#             threading.Thread(target=keepalive_loop, daemon=True).start()

#             # handler: when agent gives us TTS audio bytes -> forward to browser
#             def on_audio_data(data, **kwargs):
#                 # schedule websocket.send_bytes on the asyncio loop
#                 try:
#                     loop.call_soon_threadsafe(asyncio.create_task, websocket.send_bytes(data))
#                 except Exception:
#                     pass

#             # handler: when agent emits conversation text / transcript, call your RAG+LLM
#             def on_conversation_text(event_data, **kwargs):
#                 # coerce to dict / extract text safely
#                 user_text = None
#                 try:
#                     if isinstance(event_data, (bytes, bytearray)):
#                         payload = json.loads(event_data.decode("utf-8", errors="ignore") or "{}")
#                     elif isinstance(event_data, str):
#                         payload = json.loads(event_data or "{}")
#                     else:
#                         payload = event_data or {}
#                 except Exception:
#                     payload = event_data or {}

#                 # try few common places for text
#                 if isinstance(payload, dict):
#                     user_text = payload.get("text") or payload.get("transcript") or (
#                         (payload.get("conversation") or {}).get("text")
#                     )

#                 if not user_text:
#                     # nothing to do
#                     return

#                 # Run your async RAG/LLM on the main loop and block here until it's done
#                 try:
#                     future = asyncio.run_coroutine_threadsafe(run_rag_llm(user_text), loop)
#                     answer = future.result(timeout=60)  # block here in thread until result
#                     # send the agent_response payload so Deepgram will TTS it
#                     conn.send(json.dumps({"type": "agent_response", "text": answer}))
#                 except Exception as e:
#                     print("RAG error in agent thread:", e)

#             # Attach handlers (string names are used for portability)
#             # You might need to adjust event names according to SDK output; keep generic prints otherwise.
#             try:
#                 conn.on("audio.data", on_audio_data)
#                 conn.on("conversation.text", on_conversation_text)
#             except Exception:
#                 # If event names differ, attach a generic catch-all to inspect payloads
#                 def generic_handler(payload, **kw):
#                     print("Agent event:", payload)
#                 conn.on("event", generic_handler)

#             # now forward queued audio to the agent
#             while not stop_event.is_set():
#                 data = audio_q.get()
#                 if data is None:
#                     break
#                 try:
#                     conn.send(data)
#                 except Exception as e:
#                     print("Error sending audio to agent:", e)
#                     break

#         except Exception as outer:
#             print("Agent thread error:", outer)
#         finally:
#             try:
#                 if conn_cm:
#                     conn_cm.__exit__(None, None, None)
#             except Exception:
#                 pass

#     # start the background thread
#     t = threading.Thread(target=agent_thread_fn, daemon=True)
#     t.start()

#     # now the async loop: receive bytes from client and push to thread queue
#     try:
#         while True:
#             audio_chunk = await websocket.receive_bytes()
#             audio_q.put(audio_chunk)

#     except WebSocketDisconnect:
#         pass

#     except Exception as e:
#         print("Websocket error:", e)

#     finally:
#         # signal thread to stop
#         stop_event.set()
#         audio_q.put(None)   # unblock queue
#         t.join(timeout=2)
#         try:
#             await websocket.close()
#         except Exception:
#             pass