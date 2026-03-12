import io
import os
import wave
import asyncio
from deepgram import DeepgramClient
from deepgram.extensions.types.sockets import (
    SpeakV1TextMessage,
    SpeakV1ControlMessage
)

DEEPGRAM_API_KEY = os.getenv("DEEPGRAM_API_KEY")
client = DeepgramClient(api_key=DEEPGRAM_API_KEY)

class DeepgramTTSService:

    @staticmethod
    async def synthesize_speech(text: str, model: str) -> bytes:
        """
        Streams Deepgram TTS audio into memory and returns PCM bytes.
        """
        audio_buffer = io.BytesIO()
        try:
            with client.speak.v1.connect(
                model=model,
                encoding="linear16",
                sample_rate=16000
            ) as connection:

                def on_message(message):
                    if isinstance(message, bytes):
                        audio_buffer.write(message)

                connection.on("message", on_message)
                connection.start_listening()

                connection.send_text(SpeakV1TextMessage(text=text))
                connection.send_control(SpeakV1ControlMessage(type="Flush"))

                await asyncio.sleep(2)
                connection.send_control(SpeakV1ControlMessage(type="Close"))
                await asyncio.sleep(0.5)

            return audio_buffer.getvalue()
        except Exception as e:
            print(f"Error in synthesize_speech: {e}")
            return b""

    @staticmethod
    def convert_to_wav(self, audio_data: bytes) -> io.BytesIO:
        wav_buffer = io.BytesIO()
        try:
            with wave.open(wav_buffer, "wb") as wav_file:
                wav_file.setnchannels(1)
                wav_file.setsampwidth(2)
                wav_file.setframerate(16000)
                wav_file.writeframes(audio_data)
            wav_buffer.seek(0)
            return wav_buffer
        except Exception as e:
            print(f"Error in convert_to_wav: {e}")
            return io.BytesIO()
