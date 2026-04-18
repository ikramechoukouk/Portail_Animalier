from django.shortcuts import render
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from .models import AnimalAdoption, AnimalLike,AnimalComment
from .serializers import AnimalAdoptionSerializer, AnimalCommentSerializer,AnimalLikeSerializer
from .permissions import IsOwnerOrAdmin
# Permet à un utilisateur connecté de publier un animal
class AnimalCreateView(generics.CreateAPIView):
    queryset = AnimalAdoption.objects.all()
    serializer_class = AnimalAdoptionSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

# Retourne uniquement les animaux disponibles pour le public
class AnimalListView(generics.ListAPIView):
    serializer_class = AnimalAdoptionSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        return AnimalAdoption.objects.filter(statut='DISPONIBLE').order_by('-created_at')

# Affiche les détails d'un animal spécifique, accessible à tous
class AnimalDetailView(generics.RetrieveAPIView):
    queryset = AnimalAdoption.objects.all()
    serializer_class = AnimalAdoptionSerializer
    permission_classes = [AllowAny]

# Permet au propriétaire ou à l'admin de marquer l'animal comme adopté
class MarkAdoptedView(generics.UpdateAPIView):
    queryset = AnimalAdoption.objects.all()
    serializer_class = AnimalAdoptionSerializer
    permission_classes = [IsAuthenticated, IsOwnerOrAdmin]

    def patch(self, request, *args, **kwargs):
        animal = self.get_object()
        self.check_object_permissions(request, animal)
        animal.statut = 'ADOPTE'
        animal.save()
        return Response(
            {'message': 'Animal marqué comme adopté'},
            status=status.HTTP_200_OK
        )
    
# Retourne les animaux du propriétaire connecté
class MyAnimalsView(generics.ListAPIView):
    serializer_class = AnimalAdoptionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # On prend seulement les animaux du propriétaire connecté
        queryset = AnimalAdoption.objects.filter(owner=self.request.user)

        # Si l'utilisateur choisit un filtre de statut
        status_filter = self.request.query_params.get('status')
        if status_filter in ['DISPONIBLE', 'ADOPTE']:
            queryset = queryset.filter(statut=status_filter)

        return queryset.order_by('-created_at')    

# Lister et créer les commentaires d'un animal
class AnimalCommentListCreateView(generics.ListCreateAPIView):
    serializer_class = AnimalCommentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        animal_id = self.kwargs['pk']
        return AnimalComment.objects.filter(animal_id=animal_id).order_by('-created_at')

    def perform_create(self, serializer):
        animal_id = self.kwargs['pk']
        animal = AnimalAdoption.objects.get(pk=animal_id)
        serializer.save(user=self.request.user, animal=animal)


# Like / unlike d'un animal
class AnimalLikeToggleView(generics.GenericAPIView):
    serializer_class = AnimalLikeSerializer
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        animal = AnimalAdoption.objects.get(pk=pk)
        like, created = AnimalLike.objects.get_or_create(
            animal=animal,
            user=request.user
        )

        if created:
            return Response(
                {
                    "message": "Animal liké",
                    "likes_count": animal.likes.count()
                },
                status=status.HTTP_201_CREATED
            )

        return Response(
            {
                "message": "Vous avez déjà liké cet animal.",
                "likes_count": animal.likes.count()
            },
            status=status.HTTP_200_OK
        )

    def delete(self, request, pk):
        animal = AnimalAdoption.objects.get(pk=pk)
        deleted, _ = AnimalLike.objects.filter(animal=animal, user=request.user).delete()

        return Response(
            {
                "message": "Like supprimé",
                "likes_count": animal.likes.count()
            },
            status=status.HTTP_200_OK
        )