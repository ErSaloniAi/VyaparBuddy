import uuid
from django.db import models
from django.conf import settings
from users.models import BusinessProfile


class ConversationState(models.Model):
    """
    Tenant-isolated conversation state memory.
    STRICTLY KEYED BY (user, business).
    Retains a lightweight history capped at 6 turns max.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='conversation_states')
    business = models.ForeignKey(BusinessProfile, on_delete=models.CASCADE, related_name='conversation_states')
    history_json = models.JSONField(default=list, help_text="Capped at last 6 lightweight turns [(user, assistant)]")
    last_intent = models.CharField(max_length=100, blank=True, null=True)
    last_tool_used = models.CharField(max_length=100, blank=True, null=True)
    last_tool_result = models.JSONField(default=dict, blank=True)
    referenced_entities = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('user', 'business')
        ordering = ['-updated_at']

    def __str__(self):
        return f"ConversationState(user={self.user_id}, biz={self.business_id})"


class AIInteractionLog(models.Model):
    """
    Full observability append-only log for every AI Assistant query execution.
    Contains all 22 required fields for auditability, SaaS analytics, and cost monitoring.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    request_id = models.CharField(max_length=64, db_index=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    business = models.ForeignKey(BusinessProfile, on_delete=models.SET_NULL, null=True, blank=True)
    provider_name = models.CharField(max_length=50, default='Gemini')
    
    # Language & Script Analysis
    detected_language = models.CharField(max_length=10, default='en')
    detected_script = models.CharField(max_length=20, default='Latin')
    detected_intent = models.CharField(max_length=100, default='UNKNOWN')
    semantic_match_score = models.FloatField(default=0.0)
    candidate_intents = models.JSONField(default=list, blank=True)
    
    # Tool Execution & Output
    tool_calls = models.JSONField(default=list, blank=True)
    tool_results = models.JSONField(default=dict, blank=True)
    response_text = models.TextField(blank=True)
    
    # Performance & Cost Metrics
    latency_ms = models.FloatField(default=0.0)
    token_usage = models.JSONField(default=dict, blank=True)
    estimated_cost = models.DecimalField(max_digits=10, decimal_places=6, default=0.000000)
    context_turn_count = models.IntegerField(default=0)
    
    # Diagnostics & Routing Flags
    fallback_used = models.BooleanField(default=False)
    engine_used = models.CharField(max_length=50, default='PRIMARY_LLM')
    cache_hit = models.BooleanField(default=False)
    recommendation_ids = models.JSONField(default=list, blank=True)
    resolved_recommendations = models.JSONField(default=list, blank=True)
    alert_ids = models.JSONField(default=list, blank=True)
    processing_stage_timings = models.JSONField(default=dict, blank=True)
    
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f"AIInteractionLog(req={self.request_id}, intent={self.detected_intent}, fallback={self.fallback_used})"
