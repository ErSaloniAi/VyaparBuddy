from rest_framework import viewsets
from .models import AIChatHistory
from .serializers import AIChatHistorySerializer


class AIChatHistoryViewSet(viewsets.ModelViewSet):
    queryset = AIChatHistory.objects.all()
    serializer_class = AIChatHistorySerializer