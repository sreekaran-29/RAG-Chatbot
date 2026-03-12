from pydantic import BaseModel
from typing import Any, List, Optional

class AgoraRequest(BaseModel):
    ques: str