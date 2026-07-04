from sqlalchemy.orm import Session

from app.models.project import Project
from app.schemas.project import ProjectCreate, ProjectUpdate


def create_project(db: Session, user_id: int, project_in: ProjectCreate) -> Project:
    project = Project(user_id=user_id, title=project_in.title, description=project_in.description)
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


def get_project(db: Session, project_id: int, user_id: int) -> Project | None:
    return db.query(Project).filter(Project.id == project_id, Project.user_id == user_id).first()


def list_projects(db: Session, user_id: int) -> list[Project]:
    return db.query(Project).filter(Project.user_id == user_id).order_by(Project.created_at.desc()).all()


def update_project(db: Session, project: Project, project_in: ProjectUpdate) -> Project:
    if project_in.title is not None:
        project.title = project_in.title
    if project_in.description is not None:
        project.description = project_in.description
    db.commit()
    db.refresh(project)
    return project


def delete_project(db: Session, project: Project) -> None:
    db.delete(project)
    db.commit()
