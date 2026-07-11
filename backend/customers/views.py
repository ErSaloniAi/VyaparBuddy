from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from .models import Customer, CustomerSegment
from .serializers import CustomerSerializer, CustomerSegmentSerializer

class CustomerViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = CustomerSerializer

    def get_queryset(self):
        return Customer.objects.filter(business=self.request.user.business_profile)


class CustomerSegmentViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = CustomerSegmentSerializer

    def get_queryset(self):
        return CustomerSegment.objects.filter(customer__business=self.request.user.business_profile)
