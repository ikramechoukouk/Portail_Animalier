from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db.models import Avg

from .models import Avis
from .serializers import AvisPublicSerializer, AvisCreateSerializer


class AvisView(APIView):
    """
    GET  /api/reviews/ — liste des avis visibles
    POST /api/reviews/ — soumettre un avis
    """
    permission_classes = [AllowAny]

    def get(self, request):
        qs = Avis.objects.filter(is_visible=True)
        serializer = AvisPublicSerializer(qs, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = AvisCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        serializer.save()
        return Response(
            {'message': 'Merci pour votre avis !'},
            status=status.HTTP_201_CREATED
        )


class AvisStatsView(APIView):
    """GET /api/reviews/stats/ — note moyenne et total."""
    permission_classes = [AllowAny]

    def get(self, request):
        qs    = Avis.objects.filter(is_visible=True)
        total = qs.count()
        if total == 0:
            return Response({'moyenne': 0, 'total': 0, 'distribution': {}})

        moyenne = qs.aggregate(m=Avg('note'))['m'] or 0
        dist    = {str(i): qs.filter(note=i).count() for i in range(1, 6)}
        return Response({
            'moyenne':      round(moyenne, 1),
            'total':        total,
            'distribution': dist,
        })
