from rest_framework.views import APIView
from rest_framework.response import Response


class DashboardAPIView(APIView):

    def get(self, request):
        return Response({
            "message": "Reports API Working"
        })