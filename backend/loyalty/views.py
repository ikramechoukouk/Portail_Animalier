from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .models import LoyaltyAccount
from .serializers import LoyaltyAccountSerializer


class MyLoyaltyView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        account, _ = LoyaltyAccount.objects.get_or_create(user=request.user)
        serializer = LoyaltyAccountSerializer(account)
        return Response(serializer.data)
