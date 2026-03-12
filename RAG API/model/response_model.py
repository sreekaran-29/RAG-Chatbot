
from pydantic import BaseModel, Field, field_validator
from typing import Any, Optional, Dict, List

class ResponseModel(BaseModel):
	data: Optional[dict] | Any
	is_success: bool 
	status_code: int 
	message: Optional[str] 

