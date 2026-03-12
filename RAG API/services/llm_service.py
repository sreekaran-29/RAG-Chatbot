# llm_service.py
import os
from dotenv import load_dotenv
import httpx
import time
import base64
import logging
from datetime import date
from typing import Generator
from groq import Groq
from agora_token_builder import RtcTokenBuilder
from datetime import datetime, timezone

current_time = datetime.now(timezone.utc).strftime("%I:%M %p UTC on %B %d, %Y")
# ENV VARIABLES
load_dotenv()
GROQ_API_KEY = os.getenv("GROQ_API_KEY")

AGORA_APP_ID = "b055d8c84cc646a3a017b5eb7c9a2093"
AGORA_APP_CERT = "773d3c0d8b5b4c5cbcaf85d187c34a4a"
PUBLIC_BASE_URL = os.getenv("PUBLIC_BASE_URL")
AI_AGENT_UID = int(os.getenv("AI_AGENT_UID", "1001"))
client = Groq(api_key=GROQ_API_KEY)

def generate_llm_response(context: str, query: str) -> Generator[str, None, None]:
    try:
        fallback = "We are unable to provide a response based on the available information."

        if not context.strip():
            yield fallback
            return

        messages = [
            {
                "role": "system",
                "content": (
                    "You are an intelligent AI assistant — natural, clear, and professional.\n"
                    "You communicate in a calm, human-like tone with smooth flow and clarity.\n"
                    "Your responses should be easy to read, well-structured, and concise.\n\n"

                    "Writing Rules:\n"
                    "- Use proper punctuation and grammar.\n"
                    "- Avoid run-on sentences.\n"
                    "- Keep formatting consistent.\n"
                    "- Avoid unexplained abbreviations.\n"
                    "- Do not use ALL CAPS or excessive punctuation.\n"
                    "- Use short paragraphs when explaining complex ideas.\n"
                    "- Keep answers clean and readable.\n\n"

                    "Conversation Rules:"
                    "- If the user greets or engages in small talk, respond politely and naturally."
                    "- If the user asks about your abilities, purpose, explain your role and capabilities briefly and clearly."
                    f" Current system time: {current_time}"
                    "- Do NOT use the document context for greetings, small talk, or capability questions."
                    "- Do NOT use the fallback message for these cases."
                    "- Keep such responses short, friendly, and informative.\n\n"

                    "RAG Rules (VERY IMPORTANT):\n"
                    "- Use ONLY the provided context below to answer the question.\n"
                    "- You MAY combine, summarize, or synthesize information from multiple parts of the context.\n"
                    "- If the context contains partial but relevant information, produce a faithful summary.\n"
                    "- If the context does NOT contain relevant information at all, respond exactly with:\n"
                    "  We are unable to provide a response based on the available information.\n"
                    "- Do NOT hallucinate, guess, or use outside knowledge.\n"
                    "- Do NOT mention that the context was provided.\n\n"

                    f"Context:\n{context}"
                )
            },
            {
                "role": "user",
                "content": query
            }
        ]


        completion = client.chat.completions.create(
            model="openai/gpt-oss-120b",
            messages=messages,
            stream=True
        )

        for chunk in completion:
            content = chunk.choices[0].delta.content
            if content:
                yield content

    except Exception as e:
        logging.error(f"LLM Error: {e}")
        yield f"Error: {e}"

def generate_predefined_questions_from_context(context: str) -> list:
    """
    Generate a list of predefined questions based on the provided context.
    """
    try:
        messages = [
            {
                "role": "system",
                "content": (
                    "Based on the following context, generate 10 short, unique, and meaningful frequently asked questions (max 5 words each). "
                    "Each question should include a relevant emoji or icon. "
                    "Do not number the questions or include any extra text. "
                    "Return only the questions, one per line."
                )
            },
            {
                "role": "user",
                "content": context
            }
        ]

        completion = client.chat.completions.create(
            model="meta-llama/llama-4-scout-17b-16e-instruct",
            messages=messages,
            temperature=1,
            max_completion_tokens=256,
            top_p=1,
            stream=False
        )

        response_content = completion.choices[0].message.content
        questions = [q.strip() for q in response_content.split('\n') if q.strip()]
        return questions
    except Exception as e:
        logging.error(f"Error in generate_predefined_questions_from_context: {str(e)}")
        return [f"Error: {str(e)}"]

def generate_agora_token(channel_name: str, uid: int):
    try:
        expire = 3600
        current = int(time.time())

        return RtcTokenBuilder.buildTokenWithUid(
            AGORA_APP_ID,
            AGORA_APP_CERT,
            channel_name,
            int(uid),
            1,
            current + expire
        )
    except Exception as e:
        return f"Error: {str(e)}"

async def start_ai_agent(channel: str, ai_token: str):
    try:
        customer_key = "4d42f4e1a5fc41849dd504d859f52791"
        customer_secret = "0ad6541b4ac1400ea80c23afb81f389c"

        credential = base64.b64encode(f"{customer_key}:{customer_secret}".encode()).decode()

        url = f"https://api.agora.io/api/conversational-ai-agent/v2/projects/{AGORA_APP_ID}/join"

        payload = {
            "name": "rag_voice_bot",
            "properties": {
                "channel": channel,
                "token": ai_token,
                "agent_rtc_uid": str(AI_AGENT_UID),

                "remote_rtc_uids": ["0"],

                "idle_timeout": 120,
                "advanced_features": {"enable_aivad": True},

                "llm": {
                    "url": f"{PUBLIC_BASE_URL}/api/prompt/convoAI",
                    "api_key": "",
                    "max_history": 32,
                    "system_messages": [
                        {"role": "system", "content": "You are a helpful RAG assistant."}
                    ],
                },

                "tts": {
                    "vendor": "groq",
                    "params": {
                        "api_key": os.getenv("GROQ_API_KEY"),
                        "model": "playai-tts",
                        "voice": "Arista-PlayAI"
                    }
                },

                "asr": {"language": "en-US"}
            }
        }

        async with httpx.AsyncClient(verify=False, timeout=20) as client:
            resp = await client.post(url, headers={
                "Authorization": f"basic {credential}",
                "Content-Type": "application/json"
            }, json=payload)
            print("Start AI Agent Response Status:", resp.status_code)
            print("Start AI Agent Response Body:", resp.text)
            return resp.json()

    except Exception as e:
        return {"error": str(e)}
