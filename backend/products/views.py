from rest_framework import generics
from rest_framework.generics import ListAPIView, ListCreateAPIView, RetrieveUpdateDestroyAPIView
from rest_framework.permissions import IsAuthenticated 
from rest_framework import permissions 
from .models import AnimalType, Categorie, Commande, Produit
from .serializers import (
    AnimalTypeSerializer, AnimalTypeCreateSerializer,
    CategorieSerializer, CategorieCreateSerializer, CommandeCreateSerializer, CommandeUpdateSerializer,
    ProduitDetailSerializer, ProduitCreateSerializer,
    CommandeListSerializer, LigneCommandeSerializer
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