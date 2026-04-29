from django.http import HttpResponse
from django.db.models import Count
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

# ===============================
# 🤖 RECOMMANDATIONS INTELLIGENTES
# ===============================
class ProductRecommendationsView(APIView):
    """
    Content-based filtering:
    - Avec historique : produits du même animal_type / catégorie préférés, non encore commandés
    - Sans historique (cold start) : produits les plus likés / populaires
    Retourne max 8 produits + la raison.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from collections import Counter

        user = request.user
        all_products = list(
            Produit.objects.filter(stock__gt=0)
                   .select_related('categorie__animal_type')
        )

        # ── Collecter les préférences depuis l'historique ──────────
        animal_type_score = Counter()
        cat_score         = Counter()
        ordered_ids       = set()

        for ligne in LigneCommande.objects.filter(
            commande__client=user
        ).select_related('produit__categorie__animal_type'):
            p = ligne.produit
            ordered_ids.add(p.id)
            if p.categorie_id and p.categorie.animal_type_id:
                animal_type_score[p.categorie.animal_type_id] += ligne.quantite
                cat_score[p.categorie_id] += ligne.quantite

        # Depuis les favoris (field = 'product', not 'produit')
        for fav in ProductFavorite.objects.filter(user=user).select_related(
            'product__categorie__animal_type'
        ):
            p = fav.product
            if p.categorie_id and p.categorie.animal_type_id:
                animal_type_score[p.categorie.animal_type_id] += 2
                cat_score[p.categorie_id] += 2

        has_history = bool(animal_type_score)

        if has_history:
            preferred_at  = [at_id for at_id, _ in animal_type_score.most_common()]
            preferred_cat = [cat_id for cat_id, _ in cat_score.most_common()]

            def score(p):
                s = 0
                if not p.categorie_id:
                    return 0
                if p.categorie.animal_type_id in preferred_at:
                    rank = preferred_at.index(p.categorie.animal_type_id)
                    s += max(0, 10 - rank) * 10  # +100 pour le 1er animal type
                if p.categorie_id in preferred_cat:
                    rank = preferred_cat.index(p.categorie_id)
                    s += max(0, 5 - rank) * 8    # +40 pour la 1ère catégorie
                if p.id in ordered_ids:
                    s -= 30  # pénaliser déjà commandé → préférer du nouveau
                return s

            # Garder uniquement les produits des animal_types préférés
            pool = [p for p in all_products if p.categorie and
                    p.categorie.animal_type_id in preferred_at]
            if len(pool) < 4:
                pool = all_products  # fallback si trop peu

            recommended = sorted(pool, key=score, reverse=True)[:8]
            reason = 'based_on_history'

        else:
            # Cold start : sélection diversifiée (2 produits par type d'animal, triés par stock)
            by_animal: dict = {}
            for p in all_products:
                if p.categorie and p.categorie.animal_type_id:
                    at_id = p.categorie.animal_type_id
                    by_animal.setdefault(at_id, []).append(p)

            recommended = []
            # Trier chaque groupe par stock descendant et prendre 2 produits par type
            for at_id, prods in by_animal.items():
                prods_sorted = sorted(prods, key=lambda p: p.stock, reverse=True)
                recommended.extend(prods_sorted[:2])

            # Si moins de 8 produits après la diversification, compléter avec les mieux stockés
            if len(recommended) < 8:
                already = {p.id for p in recommended}
                rest = sorted(
                    [p for p in all_products if p.id not in already],
                    key=lambda p: p.stock, reverse=True
                )
                recommended += rest[:8 - len(recommended)]

            # Mélange léger pour éviter un ordre prévisible par animal type
            import random
            random.shuffle(recommended)
            recommended = recommended[:8]
            reason = 'popular'

        data = ProduitDetailSerializer(recommended, many=True, context={'request': request}).data
        return Response({'reason': reason, 'products': data})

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
                            "unit_amount": round(produit.prix * 100),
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


class UserFavoritesView(ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class   = ProduitDetailSerializer

    def get_queryset(self):
        fav_ids = ProductFavorite.objects.filter(
            user=self.request.user
        ).values_list('product_id', flat=True)
        return Produit.objects.filter(id__in=fav_ids)

    def get_serializer_context(self):
        return {'request': self.request}


class RepayCommandeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        commande = get_object_or_404(Commande, id=pk, client=request.user)
        if commande.statut != 'EN_ATTENTE':
            return Response({'detail': 'Cette commande ne peut plus être payée.'}, status=400)

        line_items = []
        for ligne in commande.lignes.all():
            line_items.append({
                'price_data': {
                    'currency': 'eur',
                    'product_data': {
                        'name': ligne.produit.nom,
                        'description': (ligne.produit.description or '')[:100],
                    },
                    'unit_amount': round(ligne.prix_unitaire * 100),
                },
                'quantity': ligne.quantite,
            })

        if not line_items:
            return Response({'detail': 'Commande sans produits.'}, status=400)

        session = stripe.checkout.Session.create(
            mode='payment',
            line_items=line_items,
            success_url=settings.STRIPE_SUCCESS_URL,
            cancel_url=settings.STRIPE_CANCEL_URL,
            metadata={'commande_id': str(commande.id)},
        )
        commande.stripe_session_id = session.id
        commande.save()
        return Response({'checkout_url': session.url})


class SessionStatusView(APIView):
    permission_classes     = [AllowAny]
    authentication_classes = []

    def get(self, request):
        session_id = request.query_params.get('session_id')
        if not session_id:
            return Response({'detail': 'session_id requis'}, status=400)

        try:
            session = stripe.checkout.Session.retrieve(session_id)
        except stripe.error.InvalidRequestError as e:
            return Response({'detail': f'Session Stripe introuvable: {str(e)}'}, status=404)
        except stripe.error.AuthenticationError as e:
            return Response({'detail': f'Clé API Stripe invalide — vérifier settings.py: {str(e)}'}, status=500)
        except Exception as e:
            return Response({'detail': f'Erreur serveur: {str(e)}'}, status=500)

        email = None
        if session.customer_details:
            email = session.customer_details.email

        return Response({
            'status': session.status,
            'payment_status': session.payment_status,
            'is_paid': session.payment_status == 'paid',
            'customer_email': email,
        })


class GenerateSEOView(APIView):
    """Génère title/description/slug SEO via Groq (llama-3.3-70b)."""
    permission_classes = [IsProprietaire]

    def post(self, request):
        nom = request.data.get('nom', '').strip()
        if not nom:
            return Response({'error': 'Nom du produit requis'}, status=400)

        api_key = getattr(settings, 'GROQ_API_KEY', None)
        if not api_key:
            return Response({'error': 'GROQ_API_KEY non configuré'}, status=500)

        from groq import Groq
        import json, re

        description = request.data.get('description', '')[:300]
        marque      = request.data.get('marque', '')
        categorie   = request.data.get('categorie', '')

        prompt = (
            "Tu es un expert SEO e-commerce. Génère les métadonnées SEO en JSON pour ce produit animalier.\n\n"
            f"Produit: {nom}\n"
            f"Marque: {marque or 'N/A'}\n"
            f"Catégorie: {categorie or 'N/A'}\n"
            f"Description: {description or 'N/A'}\n\n"
            "Retourne UNIQUEMENT ce JSON (sans markdown, sans explication):\n"
            '{"seo_title":"titre SEO 50-60 caractères accrocheur",'
            '"seo_description":"description meta 140-160 caractères avec appel à l\'action",'
            '"seo_slug":"slug-url-minuscules-tirets-sans-accents"}'
        )

        try:
            client = Groq(api_key=api_key)
            response = client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[{"role": "user", "content": prompt}],
                max_tokens=300,
                temperature=0.7,
            )
            content = response.choices[0].message.content.strip()
            match = re.search(r'\{.*\}', content, re.DOTALL)
            if not match:
                return Response({'error': 'Réponse IA invalide'}, status=500)
            data = json.loads(match.group())
            return Response({
                'seo_title':       data.get('seo_title', ''),
                'seo_description': data.get('seo_description', ''),
                'seo_slug':        data.get('seo_slug', ''),
            })
        except Exception as e:
            return Response({'error': str(e)}, status=500)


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

class AdminDashboardStatsView(APIView):
    """Stats complètes pour le tableau de bord admin."""
    permission_classes = [IsProprietaire]

    def get(self, request):
        from django.contrib.auth import get_user_model
        from django.db.models import Sum, Count, F, DecimalField, ExpressionWrapper
        from django.utils import timezone
        from datetime import timedelta

        User = get_user_model()
        PAID = ['PAIEMENT_CONFIRME', 'EN_PREPARATION', 'EXPEDIEE', 'LIVREE']
        today = timezone.now().date()

        # ── Stat cards ──────────────────────────────────────
        total_commandes   = Commande.objects.count()
        commandes_attente = Commande.objects.filter(statut='EN_ATTENTE').count()
        total_revenue     = Commande.objects.filter(statut__in=PAID).aggregate(
            s=Sum('total_ht'))['s'] or 0
        total_produits    = Produit.objects.count()
        total_clients     = User.objects.filter(role='client').count()

        # ── Ventes 7 derniers jours ──────────────────────────
        ventes_semaine = []
        for i in range(6, -1, -1):
            day   = today - timedelta(days=i)
            total = Commande.objects.filter(
                date_creation__date=day, statut__in=PAID
            ).aggregate(s=Sum('total_ht'))['s'] or 0
            ventes_semaine.append({
                'date':  day.strftime('%d/%m'),
                'total': round(float(total), 2),
            })

        # ── Top 5 produits par revenu ────────────────────────
        revenu_expr = ExpressionWrapper(
            F('quantite') * F('prix_unitaire'),
            output_field=DecimalField(max_digits=12, decimal_places=2)
        )
        top_qs = (
            LigneCommande.objects
            .filter(commande__statut__in=PAID)
            .values('produit__nom')
            .annotate(
                total_vendu=Sum('quantite'),
                revenu=Sum(revenu_expr),
            )
            .order_by('-revenu')[:5]
        )
        top_produits = [
            {
                'nom':         p['produit__nom'],
                'total_vendu': p['total_vendu'] or 0,
                'revenu':      round(float(p['revenu'] or 0), 2),
            }
            for p in top_qs
        ]

        # ── Répartition des statuts ──────────────────────────
        statuts_qs = (
            Commande.objects.values('statut')
            .annotate(count=Count('id'))
            .order_by('-count')
        )
        repartition_statuts = [
            {'statut': s['statut'], 'count': s['count']} for s in statuts_qs
        ]

        # ── 5 dernières commandes ────────────────────────────
        recentes = (
            Commande.objects
            .select_related('client')
            .order_by('-date_creation')[:5]
        )
        commandes_recentes = [
            {
                'id':       c.id,
                'client':   c.client.username,
                'statut':   c.statut,
                'total_ht': float(c.total_ht),
                'date':     c.date_creation.strftime('%d/%m/%Y'),
            }
            for c in recentes
        ]

        return Response({
            'total_commandes':    total_commandes,
            'commandes_attente':  commandes_attente,
            'total_revenue':      round(float(total_revenue), 2),
            'total_produits':     total_produits,
            'total_clients':      total_clients,
            'ventes_semaine':     ventes_semaine,
            'top_produits':       top_produits,
            'repartition_statuts': repartition_statuts,
            'commandes_recentes': commandes_recentes,
        })
