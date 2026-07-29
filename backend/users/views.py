from django.contrib.auth import get_user_model
from django.db import models
from rest_framework import generics, status, viewsets
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .models import BusinessProfile, UserBusinessMembership, Employee, EmployeeLog, SalaryPayment
from .serializers import (
    BusinessProfileSerializer, RegisterSerializer, UserSerializer,
    UserBusinessMembershipSerializer, EmployeeSerializer, EmployeeLogSerializer, SalaryPaymentSerializer
)
from .throttles import LoginRateThrottle, RegisterRateThrottle, TokenRefreshRateThrottle
from .permissions import HasBusinessPermission, IsBusinessMember

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]
    throttle_classes = [RegisterRateThrottle]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        
        # Embed active business_id in JWT claims on register
        biz = user.business_profiles.first()
        if biz:
            refresh["business_id"] = str(biz.id)
            
        businesses = BusinessProfile.objects.filter(
            models.Q(user=user) | models.Q(memberships__user=user)
        ).distinct()

        return Response(
            {
                "user": UserSerializer(user).data,
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "businesses": BusinessProfileSerializer(businesses, many=True).data,
            },
            status=status.HTTP_201_CREATED,
        )


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    default_error_messages = {"no_active_account": "Invalid email or password."}

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["email"] = user.email
        biz = user.business_profiles.first()
        if not biz:
            mem = user.memberships.first()
            if mem:
                biz = mem.business
        if biz:
            token["business_id"] = str(biz.id)
        return token

    def validate(self, attrs):
        if self.username_field in attrs and isinstance(attrs[self.username_field], str):
            attrs[self.username_field] = attrs[self.username_field].lower().strip()
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        
        # Include list of user's businesses in login response
        businesses = BusinessProfile.objects.filter(
            models.Q(user=self.user) | models.Q(memberships__user=self.user)
        ).distinct()
        data["businesses"] = BusinessProfileSerializer(businesses, many=True).data
        return data


class LoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer
    permission_classes = [AllowAny]
    throttle_classes = [LoginRateThrottle]


class CustomTokenRefreshView(TokenRefreshView):
    permission_classes = [AllowAny]
    throttle_classes = [TokenRefreshRateThrottle]


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            refresh_token = request.data["refresh"]
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response(status=status.HTTP_205_RESET_CONTENT)
        except (KeyError, TokenError):
            return Response({"detail": "Invalid token."}, status=status.HTTP_400_BAD_REQUEST)


class MeView(generics.RetrieveAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class SwitchBusinessView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        biz_id = request.data.get("business_id")
        old_refresh_token = request.data.get("refresh")
        
        if not biz_id:
            return Response({"error": "business_id is required"}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            # Look up by UUID field (business_id)
            biz = BusinessProfile.objects.filter(
                models.Q(user=request.user) | models.Q(memberships__user=request.user)
            ).filter(business_id=biz_id).distinct().first()
            
            if not biz:
                return Response({"error": "You do not have access to this business"}, status=status.HTTP_403_FORBIDDEN)
            
            # Blacklist old refresh token on business switch
            if old_refresh_token:
                try:
                    token_to_blacklist = RefreshToken(old_refresh_token)
                    token_to_blacklist.blacklist()
                except Exception:
                    pass

            refresh = RefreshToken.for_user(request.user)
            # Store integer PK in claims for fast indexing
            refresh["business_id"] = biz.id
            
            return Response({
                "access": str(refresh.access_token),
                "refresh": str(refresh),
            })
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)


class TenantScopedViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsBusinessMember]
    lookup_field = 'uuid'

    def get_queryset(self):
        business_id = self.request.auth.get('business_id') if self.request.auth else None
        return self.queryset.filter(business_id=business_id)

    def perform_create(self, serializer):
        business_id = self.request.auth.get('business_id') if self.request.auth else None
        serializer.save(business_id=business_id)


class BusinessProfileViewSet(viewsets.ModelViewSet):
    serializer_class = BusinessProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Allow viewing businesses owned or membership linked
        return BusinessProfile.objects.filter(
            models.Q(user=self.request.user) | models.Q(memberships__user=self.request.user)
        ).distinct()

    def get_object(self):
        if self.kwargs.get("pk") == "me":
            # Fallback to first profile
            profile = BusinessProfile.objects.filter(
                models.Q(user=self.request.user) | models.Q(memberships__user=self.request.user)
            ).distinct().first()
            
            if not profile:
                profile = BusinessProfile.objects.create(
                    user=self.request.user,
                    name=self.request.user.business_name or "My Business",
                    owner_name=self.request.user.full_name or "Owner"
                )
            return profile
        return super().get_object()


class UserLanguageView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        profile = BusinessProfile.objects.filter(
            models.Q(user=request.user) | models.Q(memberships__user=request.user)
        ).distinct().first()
        lang = profile.language if profile else "en"
        return Response({"language": lang})

    def patch(self, request):
        lang = request.data.get("language") or request.data.get("lang")
        if not lang:
            return Response({"error": "language is required"}, status=status.HTTP_400_BAD_REQUEST)
        
        profile = BusinessProfile.objects.filter(
            models.Q(user=request.user) | models.Q(memberships__user=request.user)
        ).distinct().first()

        if profile:
            profile.language = lang
            profile.save(update_fields=["language"])
            return Response({"success": True, "language": profile.language})
        
        return Response({"error": "No business profile found"}, status=status.HTTP_404_NOT_FOUND)



class UserBusinessMembershipViewSet(viewsets.ModelViewSet):
    serializer_class = UserBusinessMembershipSerializer
    permission_classes = [IsAuthenticated, HasBusinessPermission]

    def get_queryset(self):
        business_id = self.request.auth.get('business_id') if self.request.auth else None
        return UserBusinessMembership.objects.filter(business_id=business_id)

    def perform_create(self, serializer):
        business_id = self.request.auth.get('business_id') if self.request.auth else None
        serializer.save(business_id=business_id)


class EmployeeViewSet(TenantScopedViewSet):
    queryset = Employee.objects.all()
    serializer_class = EmployeeSerializer


class EmployeeLogViewSet(viewsets.ModelViewSet):
    serializer_class = EmployeeLogSerializer
    permission_classes = [IsAuthenticated, HasBusinessPermission]

    def get_queryset(self):
        business_id = self.request.auth.get('business_id') if self.request.auth else None
        return EmployeeLog.objects.filter(business_id=business_id)

    def perform_create(self, serializer):
        business_id = self.request.auth.get('business_id') if self.request.auth else None
        serializer.save(business_id=business_id)


class SalaryPaymentViewSet(TenantScopedViewSet):
    queryset = SalaryPayment.objects.all().select_related('employee')
    serializer_class = SalaryPaymentSerializer