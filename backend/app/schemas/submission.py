from datetime import datetime

from pydantic import Field, model_validator

from app.schemas.base import APIModel


class SubmissionCreate(APIModel):
    content_text: str | None = None
    content_url: str | None = None
    comment: str | None = None

    @model_validator(mode="after")
    def validate_content(self):
        if not self.content_text and not self.content_url:
            raise ValueError("content_text or content_url is required")
        return self


class ReviewDecision(APIModel):
    comment: str = Field(min_length=3)
    score: int = Field(ge=1, le=5)


class SubmissionResponse(APIModel):
    id: str
    task_id: str
    student_id: str
    content_text: str | None
    content_url: str | None
    comment: str | None
    revision_round: int
    created_at: datetime
