from fastapi import Request
import io
import os
from googleapiclient.discovery import build
from googleapiclient.http import MediaIoBaseUpload
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
import asyncio

# Scopes for Google Drive access
SCOPES = ['https://www.googleapis.com/auth/drive.file']

async def authenticate():
    try:
        creds = None

        if os.path.exists("token.json"):
            creds = Credentials.from_authorized_user_file("token.json", SCOPES)

        if not creds or not creds.valid:
            if creds and creds.expired and creds.refresh_token:
                await asyncio.to_thread(creds.refresh, Request())
            else:
                flow = InstalledAppFlow.from_client_secrets_file("credentials.json", SCOPES)
                creds = await asyncio.to_thread(flow.run_local_server, port=0)

            with open("token.json", "w") as token:
                token.write(creds.to_json())

        return creds
    except Exception as e:
        return {"error": str(e)}


async def upload_file(file) -> tuple[dict, bool]:
    try:
        creds = await authenticate()
        if "error" in creds:
            return creds, False

        service = build("drive", "v3", credentials=creds)

        file_stream = io.BytesIO(await file.read())
        media = MediaIoBaseUpload(file_stream, mimetype=file.content_type, resumable=True)

        file_metadata = {"name": file.filename}
        uploaded_file = service.files().create(
            body=file_metadata,
            media_body=media,
            fields="id, name, webViewLink"
        ).execute()

        return uploaded_file, True
    
    except Exception as e:
        return {"error": str(e)}, False