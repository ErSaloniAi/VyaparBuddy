"""VyaparBuddy — ai_engine/models.py

AI assistant persistence.
"""

from __future__ import annotations

import uuid

from django.db import models


class TimeStampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class AIChatHistory(TimeStampedModel):
    ROLES = [
        ("user", "User / Business Owner"),
        ("assistant", "VyaparBuddy AI"),
    ]

    business = models.ForeignKey("users.BusinessProfile", on_delete=models.CASCADE, related_name="chat_history")
    session_id = models.UUIDField(default=uuid.uuid4)
    role = models.CharField(max_length=10, choices=ROLES)
    content = models.TextField()

    context_snapshot = models.JSONField(default=dict, blank=True)

    prompt_tokens = models.PositiveIntegerField(default=0)
    completion_tokens = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["session_id", "created_at"]
        indexes = [
            models.Index(fields=["business", "session_id"]),
            models.Index(fields=["business", "-created_at"]),
        ]

    def __str__(self) -> str:
        preview = self.content[:60] + "..." if len(self.content) > 60 else self.content
        return f"[{self.role.upper()}] {preview}"

    @classmethod
    def get_session_messages(cls, business, session_id, last_n=8):
        return cls.objects.filter(business=business, session_id=session_id).order_by("-created_at")[:last_n][::-1]

