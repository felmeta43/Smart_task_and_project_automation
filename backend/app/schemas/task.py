from datetime import datetime

from pydantic import BaseModel


class TaskCreate(BaseModel):
    title: str
    description: str = ""
    priority: str = "medium"


class TaskUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    status: str | None = None
    priority: str | None = None


class TaskRead(BaseModel):
    id: int
    project_id: int
    title: str
    description: str
    status: str
    priority: str
    created_at: datetime

    class Config:
        from_attributes = True
