from django.urls import path
from .views import AIInsightsView, AIChatView, AIBusinessIntelligenceView

urlpatterns = [
    path('insights/', AIInsightsView.as_view(), name='ai-insights'),
    path('chat/', AIChatView.as_view(), name='ai-chat'),
    path('business-intelligence/', AIBusinessIntelligenceView.as_view(), name='ai-business-intelligence'),
]