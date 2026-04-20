from django.http import HttpResponse
from rest_framework import generics, status
from rest_framework.generics import ListAPIView, ListCreateAPIView, RetrieveAPIView, RetrieveUpdateDestroyAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated 
from rest_framework import permissions 
from rest_framework.response import Response
from .models import AnimalType, Categorie, Commande,LigneCommande, Produit,ProductComment, ProductLike, ProductFavorite
from .serializers import (
    AnimalTypeSerializer, AnimalTypeCreateSerializer,
    CategorieSerializer, CategorieCreateSerializer, CommandeCreateSerializer, CommandeUpdateSerializer,CommandeListSerializer, CommandeAdminSerializer, CommandeStatusSerializer,
    ProduitDetailSerializer, ProduitCreateSerializer,
    CommandeListSerializer,ProductCommentSerializer, ProductLikeSerializer, ProductFavoriteSerializer
)
from .permissions import IsProprietaire , IsClient
from django.shortcuts import get_object_or_404
import uuid
from rest_framework.views import APIView
from django.conf import settings
import stripe
from django.conf import settings
stripe.api_key = settings.STRIPE_SECRET_KEY
from django.views.decorators.csrf import csrf_exempt    
from decimal import Decimal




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
    
class StripeCheckoutSessionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        items = request.data.get("items", [])
        telephone = request.data.get("telephone", "")
        adresse = request.data.get("adresse", "")

        if not items:
            return Response({"detail": "Panier vide"}, status=400)

        total = Decimal("0.00")
        commande = Commande.objects.create(
            client=request.user,
            total_ht=0,
            numero_telephone=telephone,
            adresse_livraison=adresse,
            statut="EN_ATTENTE",
        )

        line_items = []
        for item in items:
            produit = get_object_or_404(Produit, id=item["produit_id"])
            quantite = int(item.get("quantite", 1))
            LigneCommande.objects.create(
                commande=commande,
                produit=produit,
                quantite=quantite,
                prix_unitaire=produit.prix,
            )

            total += produit.prix * quantite

            line_items.append(
                    {
                        "price_data": {
                            "currency": "eur",
                            "product_data": {
                                "name": produit.nom,
                                "description": produit.description[:100],
                            },
                            "unit_amount": int(produit.prix * 100),  # for EUR/USD = cents
                        },
                        "quantity": quantite,
                    }
                )

        commande.total_ht = total
        commande.save()

        session = stripe.checkout.Session.create(
            mode="payment",
            line_items=line_items,
            success_url=settings.STRIPE_SUCCESS_URL,
            cancel_url=settings.STRIPE_CANCEL_URL,
            metadata={"commande_id": str(commande.id)},
            currency="eur"  # or usd
        )
        commande.stripe_session_id = session.id
        commande.save()

        return Response(
            {
                "success": True,
                "commande_id": commande.id,
                "checkout_url": session.url,
            }
        )


@csrf_exempt
def stripe_webhook(request):
    stripe.api_key = settings.STRIPE_SECRET_KEY
    payload = request.body
    sig_header = request.META.get("HTTP_STRIPE_SIGNATURE", "")
    endpoint_secret = settings.STRIPE_WEBHOOK_SECRET

    try:
        event = stripe.Webhook.construct_event(payload, sig_header, endpoint_secret)
    except ValueError:
        return HttpResponse(status=400)
    except stripe.error.SignatureVerificationError:
        return HttpResponse(status=400)

    if event["type"] == "checkout.session.completed":
        session = event["data"]["object"]
        commande_id = session.get("metadata", {}).get("commande_id")
        if commande_id:
            commande = get_object_or_404(Commande, id=commande_id)
            commande.statut = "PAIEMENT_CONFIRME"
            commande.stripe_payment_intent = session.get("payment_intent", "")
            commande.save()

    return HttpResponse(status=200)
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