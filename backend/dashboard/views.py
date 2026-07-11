from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .services import DashboardService

class TodayKPIsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        business = request.user.business_profile
        stats = DashboardService.get_today_kpis(business)
        return Response(stats)
