from rest_framework import generics, status
from rest_framework.generics import ListAPIView, ListCreateAPIView, RetrieveAPIView, RetrieveUpdateDestroyAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated 
from rest_framework import permissions 
from rest_framework.response import Response
from .models import AnimalType, Categorie, Commande, Produit,ProductComment, ProductLike, ProductFavorite
from .serializers import (
    AnimalTypeSerializer, AnimalTypeCreateSerializer,
    CategorieSerializer, CategorieCreateSerializer, CommandeCreateSerializer, CommandeUpdateSerializer,CommandeListSerializer, CommandeAdminSerializer, CommandeStatusSerializer,
    ProduitDetailSerializer, ProduitCreateSerializer,
    CommandeListSerializer,ProductCommentSerializer, ProductLikeSerializer, ProductFavoriteSerializer
)
from .permissions import IsProprietaire , IsClient

# ===============================
# 📱 VUES PUBLIQUES - TOUS
# ===============================
class AnimalTypeListView(ListAPIView):
    queryset = AnimalType.objects.all()
    serializer_class = AnimalTypeSerializer

class CategorieListView(ListAPIView):
    queryset = Categorie.objects.all()
    serializer_class = CategorieSerializer

class CategorieByAnimalView(ListAPIView):
    serializer_class = CategorieSerializer
    
    def get_queryset(self):
        animal_id = self.kwargs['animal_id']
        return Categorie.objects.filter(animal_type_id=animal_id).order_by('nom')

class ProduitCatalogueView(ListAPIView):
    queryset = Produit.objects.filter(stock__gt=0).order_by('-created_at')
    serializer_class = ProduitDetailSerializer
    permission_classes = [AllowAny] 

# ===============================
# 👑 VENDEUR CRUD - ANIMAL TYPES
# ===============================
class AnimalTypeListCreateView(ListCreateAPIView):
    permission_classes = [IsProprietaire]
    
    def get_serializer_class(self):
        if self.request.method == 'POST':
            return AnimalTypeCreateSerializer
        return AnimalTypeSerializer
    
    queryset = AnimalType.objects.all()

class AnimalTypeDetailView(RetrieveUpdateDestroyAPIView):
    serializer_class = AnimalTypeSerializer
    permission_classes = [IsProprietaire]
    queryset = AnimalType.objects.all()

# ===============================
# 🏷️ VENDEUR CRUD - CATÉGORIES
# ===============================
class CategorieListCreateView(ListCreateAPIView):
    permission_classes = [IsProprietaire]
    
    def get_serializer_class(self):
        if self.request.method == 'POST':
            return CategorieCreateSerializer
        return CategorieSerializer
    
    queryset = Categorie.objects.all()

class CategorieDetailView(RetrieveUpdateDestroyAPIView):
    serializer_class = CategorieSerializer
    permission_classes = [IsProprietaire]
    queryset = Categorie.objects.all()

# =============================== 
# 📱 PRODUIT DETAIL PUBLIC - TOUS
# ===============================
class ProduitPublicDetailView(RetrieveAPIView):
    queryset = Produit.objects.filter(stock__gt=0)
    serializer_class = ProduitDetailSerializer
    permission_classes = [permissions.AllowAny]

# ===============================
# 🛍️ VENDEUR CRUD - PRODUITS
# ===============================
class ProduitListCreateView(ListCreateAPIView):
    permission_classes = [IsProprietaire]
    
    def get_serializer_class(self):
        if self.request.method == 'POST':
            return ProduitCreateSerializer
        return ProduitDetailSerializer
    
    queryset = Produit.objects.all()

class ProduitDetailView(RetrieveUpdateDestroyAPIView):
    serializer_class = ProduitDetailSerializer
    permission_classes = [IsProprietaire]
    queryset = Produit.objects.all()

class MesProduitsView(ListAPIView):
    serializer_class = ProduitDetailSerializer
    permission_classes = [IsAuthenticated]
    queryset = Produit.objects.all()

class CommandeListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated, IsClient]
    
    def get_serializer_class(self):
        if self.request.method == 'POST':
            return CommandeCreateSerializer
        return CommandeListSerializer
    
    def get_queryset(self):
        return Commande.objects.filter(client=self.request.user).order_by('-date_creation')
    
class CommandeDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAuthenticated, IsClient]
    
    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return CommandeUpdateSerializer  #  Update
        return CommandeListSerializer       # GET/DELETE
    
    def get_queryset(self):
        return Commande.objects.filter(client=self.request.user)
    
# ===============================
# 👑 ADMIN - TOUTES LES COMMANDES
# ===============================
class AdminCommandeListView(generics.ListAPIView):
    """Vendeur/Admin voit TOUTES les commandes de tous les clients."""
    permission_classes = [IsProprietaire]
    serializer_class = CommandeAdminSerializer
    queryset = Commande.objects.all().order_by('-date_creation')

class AdminCommandeDetailView(generics.RetrieveUpdateAPIView):
    """Vendeur/Admin peut voir et modifier le statut d'une commande."""
    permission_classes = [IsProprietaire]
    queryset = Commande.objects.all()

    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return CommandeStatusSerializer
        return CommandeAdminSerializer
    
class ProductCommentListCreateView(generics.ListCreateAPIView):
    serializer_class = ProductCommentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return ProductComment.objects.filter(product_id=self.kwargs['pk']).order_by('-created_at')

    def perform_create(self, serializer):
        product = Produit.objects.get(pk=self.kwargs['pk'])
        serializer.save(user=self.request.user, product=product)


class ProductLikeToggleView(generics.GenericAPIView):
    serializer_class = ProductLikeSerializer
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        product = Produit.objects.get(pk=pk)
        like, created = ProductLike.objects.get_or_create(product=product, user=request.user)

        if created:
            return Response(
                {
                    "message": "Produit liké",
                    "likes_count": product.likes.count()
                },
                status=status.HTTP_201_CREATED
            )

        return Response(
            {
                "message": "Déjà liké",
                "likes_count": product.likes.count()
            },
            status=status.HTTP_200_OK
        )

    def delete(self, request, pk):
        product = Produit.objects.get(pk=pk)
        ProductLike.objects.filter(product=product, user=request.user).delete()

        return Response(
            {
                "message": "Like supprimé",
                "likes_count": product.likes.count()
            },
            status=status.HTTP_200_OK
        )


class ProductFavoriteToggleView(generics.GenericAPIView):
    serializer_class = ProductFavoriteSerializer
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        product = Produit.objects.get(pk=pk)
        fav, created = ProductFavorite.objects.get_or_create(product=product, user=request.user)

        if created:
            return Response(
                {
                    "message": "Produit ajouté aux favoris"
                },
                status=status.HTTP_201_CREATED
            )

        return Response(
            {
                "message": "Déjà dans les favoris"
            },
            status=status.HTTP_200_OK
        )

    def delete(self, request, pk):
        product = Produit.objects.get(pk=pk)
        ProductFavorite.objects.filter(product=product, user=request.user).delete()

        return Response(
            {
                "message": "Produit retiré des favoris"
            },
            status=status.HTTP_200_OK
        )