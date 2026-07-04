import json
import re

from openai import OpenAI

from app.core.config import settings

_client: OpenAI | None = None


def _get_client() -> OpenAI | None:
    global _client
    if not settings.OPENAI_API_KEY:
        return None
    if _client is None:
        _client = OpenAI(api_key=settings.OPENAI_API_KEY)
    return _client


def _ask_llm(system_prompt: str, user_prompt: str) -> str | None:
    client = _get_client()
    if client is None:
        return None
    response = client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.3,
    )
    return response.choices[0].message.content


def _extract_json(text: str) -> dict | None:
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if not match:
        return None
    try:
        return json.loads(match.group(0))
    except json.JSONDecodeError:
        return None


def generate_tasks(prompt: str) -> list[dict]:
    system_prompt = (
        "You are a senior software project planner. Break the user's project idea into a list of "
        "concrete engineering tasks. Respond ONLY with JSON in the form "
        '{"tasks": [{"title": str, "description": str, "priority": "low"|"medium"|"high"}]}.'
    )
    content = _ask_llm(system_prompt, prompt)
    if content:
        data = _extract_json(content)
        if data and "tasks" in data:
            return data["tasks"]

    # Fallback heuristic when no LLM is configured/available.
    return [
        {"title": "Design database schema", "description": f"Model the core entities for: {prompt}", "priority": "high"},
        {"title": "Set up authentication", "description": "Implement signup/login and session/token handling.", "priority": "high"},
        {"title": "Build core API endpoints", "description": f"Implement REST endpoints to support: {prompt}", "priority": "medium"},
        {"title": "Build frontend UI", "description": "Create the main user-facing screens.", "priority": "medium"},
        {"title": "Write tests", "description": "Add unit/integration tests for the core flows.", "priority": "low"},
    ]


def generate_project_plan(prompt: str) -> dict:
    system_prompt = (
        "You are a software architect. Break the user's project idea into modules, milestones, and a rough "
        'timeline. Respond ONLY with JSON: {"modules": [str], "milestones": [str], "timeline": str}.'
    )
    content = _ask_llm(system_prompt, prompt)
    if content:
        data = _extract_json(content)
        if data and "modules" in data:
            return data

    return {
        "modules": ["Auth Service", "Core Domain Logic", "API Layer", "Frontend UI", "Deployment"],
        "milestones": [
            "Milestone 1: Project setup & auth",
            "Milestone 2: Core feature implementation",
            "Milestone 3: Frontend integration",
            "Milestone 4: Testing & deployment",
        ],
        "timeline": "Estimated 4-6 weeks for an MVP, depending on scope.",
    }


def review_code(code: str, language: str) -> dict:
    system_prompt = (
        "You are an expert code reviewer. Review the given code snippet for bugs, code smells, and "
        'improvements. Respond ONLY with JSON: {"issues": [str], "suggestions": [str], "summary": str}.'
    )
    content = _ask_llm(system_prompt, f"Language: {language}\n\nCode:\n{code}")
    if content:
        data = _extract_json(content)
        if data and "summary" in data:
            return data

    return {
        "issues": ["AI review unavailable (no OPENAI_API_KEY configured) - showing a generic checklist instead."],
        "suggestions": [
            "Check for unhandled exceptions and edge cases.",
            "Verify input validation at all boundaries.",
            "Add or update tests covering this change.",
        ],
        "summary": "Configure OPENAI_API_KEY to enable full AI-powered code review.",
    }
