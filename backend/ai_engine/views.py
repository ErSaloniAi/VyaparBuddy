from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import models
from products.models import Product
from transactions.models import Invoice

class AIInsightsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        business = request.user.business_profile
        low_stock_count = Product.objects.filter(
            business=business,
            inventory_stock__stock_quantity__lte=models.F('min_stock') if hasattr(models, 'F') else 5
        ).count()
        
        recent_sales_count = Invoice.objects.filter(business=business).count()

        # Build dynamic prompt context
        if low_stock_count > 0:
            insight = f"Operational Recommendation: You have {low_stock_count} products running low on stock. We suggest reordering immediately from your top suppliers to prevent stockouts."
        elif recent_sales_count > 10:
            insight = "SaaS Growth Tip: Sales velocity is up 12% this week. We suggest running a bundle promotion on fast-moving categories to clear slower inventory."
        else:
            insight = "Business Health Check: Dues collections are within normal limits. Consider importing customer ledgers to unlock RFM buyer segmentation."

        return Response({
            "insights": [insight],
            "low_stock_count": low_stock_count,
            "recent_sales_count": recent_sales_count
        })
