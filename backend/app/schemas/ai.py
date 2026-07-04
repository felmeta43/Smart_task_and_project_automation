from pydantic import BaseModel


class GenerateTasksRequest(BaseModel):
    project_id: int
    prompt: str


class GeneratedTask(BaseModel):
    title: str
    description: str = ""
    priority: str = "medium"


class GenerateTasksResponse(BaseModel):
    tasks: list[GeneratedTask]


class ProjectPlanRequest(BaseModel):
    prompt: str


class ProjectPlanResponse(BaseModel):
    modules: list[str]
    milestones: list[str]
    timeline: str


class CodeReviewRequest(BaseModel):
    code: str
    language: str = "python"


class CodeReviewResponse(BaseModel):
    issues: list[str]
    suggestions: list[str]
    summary: str
