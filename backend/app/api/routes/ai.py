from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.crud.project import get_project
from app.crud.task import create_task
from app.models.ai_request import AIRequest
from app.models.user import User
from app.schemas.ai import (
    CodeReviewRequest,
    CodeReviewResponse,
    GenerateTasksRequest,
    GenerateTasksResponse,
    ProjectPlanRequest,
    ProjectPlanResponse,
)
from app.schemas.task import TaskCreate
from app.services import ai_engine

router = APIRouter(prefix="/ai", tags=["ai"])


def _log_request(db: Session, user_id: int, request_type: str, input_text: str, output_text: str) -> None:
    db.add(AIRequest(user_id=user_id, type=request_type, input_text=input_text, output_text=output_text))
    db.commit()


@router.post("/generate-tasks", response_model=GenerateTasksResponse)
def generate_tasks(
    payload: GenerateTasksRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = get_project(db, payload.project_id, current_user.id)
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    raw_tasks = ai_engine.generate_tasks(payload.prompt)
    for raw_task in raw_tasks:
        create_task(
            db,
            project.id,
            TaskCreate(
                title=raw_task.get("title", "Untitled task"),
                description=raw_task.get("description", ""),
                priority=raw_task.get("priority", "medium"),
            ),
        )

    response = GenerateTasksResponse(tasks=raw_tasks)
    _log_request(db, current_user.id, "task_generation", payload.prompt, response.model_dump_json())
    return response


@router.post("/project-plan", response_model=ProjectPlanResponse)
def project_plan(
    payload: ProjectPlanRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    plan = ai_engine.generate_project_plan(payload.prompt)
    response = ProjectPlanResponse(**plan)
    _log_request(db, current_user.id, "project_plan", payload.prompt, response.model_dump_json())
    return response


@router.post("/code-review", response_model=CodeReviewResponse)
def code_review(
    payload: CodeReviewRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    review = ai_engine.review_code(payload.code, payload.language)
    response = CodeReviewResponse(**review)
    _log_request(db, current_user.id, "code_review", payload.code, response.model_dump_json())
    return response
