from decimal import Decimal

from rest_framework import serializers
from .models import AnimalType, Categorie, ProductLike, Produit,Commande,LigneCommande,ProductComment,ProductFavorite

# ANIMAL TYPES
class AnimalTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = AnimalType
        fields = ['id', 'nom', 'emoji']

class AnimalTypeCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = AnimalType
        fields = ['nom', 'emoji']

# CATÉGORIES
class CategorieSerializer(serializers.ModelSerializer):
    animal_type = AnimalTypeSerializer(read_only=True)
    class Meta:
        model = Categorie
        fields = ['id', 'nom', 'animal_type', 'image']

class CategorieCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Categorie
        fields = ['nom', 'animal_type', 'image']
        extra_kwargs = {'image': {'required': False, 'allow_null': True}}

# PRODUITS
class ProduitDetailSerializer(serializers.ModelSerializer):
    categorie   = CategorieSerializer(read_only=True)
    likes_count = serializers.SerializerMethodField()
    user_liked  = serializers.SerializerMethodField()
    promo_info  = serializers.SerializerMethodField()

    class Meta:
        model  = Produit
        fields = '__all__'

    def get_likes_count(self, obj):
        return obj.likes.count()

    def get_user_liked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.likes.filter(user=request.user).exists()
        return False

    def get_promo_info(self, obj):
        from django.utils import timezone
        from promotions.models import Promotion
        today = timezone.now().date()

        promo = (
            Promotion.objects.filter(
                produits=obj, date_debut__lte=today, date_fin__gte=today
            ).first()
            or
            Promotion.objects.filter(
                categorie=obj.categorie,
                date_debut__lte=today,
                date_fin__gte=today,
            ).first()
        )

        if not promo or not promo.is_active():
            return None

        remise    = promo.calculer_remise(obj.prix)
        prix_promo = promo.prix_apres_remise(obj.prix)

        return {
            'id':          promo.id,
            'titre':       promo.titre,
            'type_remise': promo.type_remise,
            'valeur':      float(promo.valeur),
            'badge':       promo.badge_label(),
            'remise':      float(remise),
            'prix_promo':  float(prix_promo),
        }

class ProduitCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Produit
        fields = '__all__'
        extra_kwargs = {
            'image': {'required': False},
        }
#commande         
class LigneCommandeSerializer(serializers.ModelSerializer):
    produit = serializers.PrimaryKeyRelatedField(queryset=Produit.objects.all())
    
    class Meta:
        model = LigneCommande
        fields = ['produit', 'quantite']
class CommandeCreateSerializer(serializers.ModelSerializer):
    lignes        = LigneCommandeSerializer(many=True)
    id            = serializers.IntegerField(read_only=True)
    total_ht      = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    points_used   = serializers.IntegerField(write_only=True, required=False, default=0, min_value=0)
    code_promo    = serializers.CharField(write_only=True, required=False, allow_blank=True, default='')
    total_payable = serializers.SerializerMethodField()

    class Meta:
        model  = Commande
        fields = ['id', 'lignes', 'adresse_livraison', 'numero_telephone',
                  'total_ht', 'points_used', 'code_promo', 'total_payable',
                  'points_utilises', 'remise_promo']
        read_only_fields = ['id', 'total_ht', 'total_payable', 'points_utilises', 'remise_promo']

    def get_total_payable(self, obj):
        pts_discount   = Decimal(str(obj.points_utilises)) / Decimal('10')
        promo_discount = Decimal(str(obj.remise_promo))
        return max(Decimal('0'), obj.total_ht - pts_discount - promo_discount)

    def create(self, validated_data):
        points_used = validated_data.pop('points_used', 0)
        code_promo  = validated_data.pop('code_promo', '').strip()
        lignes_data = validated_data.pop('lignes')
        user = self.context['request'].user

        # Calcul du total avant toute écriture DB
        total_ht = Decimal('0')
        produit_objs = {}
        for ld in lignes_data:
            p = ld['produit']
            produit_objs[p.id] = p
            total_ht += p.prix * ld['quantite']

        # Remise code promo
        promo_discount = Decimal('0')
        if code_promo:
            from django.utils import timezone
            from promotions.models import Promotion as PromoModel
            today = timezone.now().date()
            try:
                promo = PromoModel.objects.get(
                    code_promo=code_promo,
                    date_debut__lte=today,
                    date_fin__gte=today,
                )
                if promo.remise_pct:
                    promo_discount = (total_ht * Decimal(str(promo.remise_pct)) / Decimal('100')).quantize(Decimal('0.01'))
            except PromoModel.DoesNotExist:
                pass

        # Remise fidélité
        pts = 0
        account = None
        if points_used > 0:
            from loyalty.models import LoyaltyAccount
            account, _ = LoyaltyAccount.objects.get_or_create(user=user)
            pts = min(points_used, account.points)

        pts_discount  = Decimal(str(pts)) / Decimal('10')
        total_payable = max(Decimal('0'), total_ht - pts_discount - promo_discount)
        free          = total_payable == Decimal('0') and (pts > 0 or promo_discount > 0)
        statut        = 'PAIEMENT_CONFIRME' if free else 'EN_ATTENTE'

        commande = Commande.objects.create(
            client=user,
            total_ht=total_ht,
            points_utilises=pts,
            remise_promo=promo_discount,
            statut=statut,
            **validated_data
        )

        for ld in lignes_data:
            p = produit_objs[ld['produit'].id]
            LigneCommande.objects.create(
                commande=commande,
                produit=p,
                quantite=ld['quantite'],
                prix_unitaire=p.prix,
            )

        if pts > 0 and account:
            account.spend_points(pts, f'Remise commande #{commande.id}', commande)

        return commande
    
class CommandeListSerializer(serializers.ModelSerializer):
    lignes = LigneCommandeSerializer(many=True, read_only=True)
    nb_produits = serializers.SerializerMethodField()
    
    class Meta:
        model = Commande
        fields = ['id', 'date_creation', 'statut',  'nb_produits', 'lignes', 'total_ht', 'adresse_livraison', 'numero_telephone']
    
    def get_nb_produits(self, obj):
        return sum(ligne.quantite for ligne in obj.lignes.all())
class CommandeStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Commande
        fields = ['statut']

class CommandeAdminSerializer(serializers.ModelSerializer):
    client_nom = serializers.SerializerMethodField()
    nb_produits = serializers.SerializerMethodField()

    class Meta:
        model = Commande
        fields = ['id', 'client_nom', 'date_creation', 'statut', 'nb_produits', 'total_ht', 'adresse_livraison', 'numero_telephone']

    def get_client_nom(self, obj):
        nom = f"{obj.client.first_name} {obj.client.last_name}".strip()
        return nom if nom else obj.client.username

    def get_nb_produits(self, obj):
        return sum(ligne.quantite for ligne in obj.lignes.all())
    
class CommandeUpdateSerializer(serializers.ModelSerializer):
    lignes = LigneCommandeSerializer(many=True)
    
    class Meta:
        model = Commande
        fields = ['lignes', 'adresse_livraison', 'statut', 'numero_telephone']
    
    def update(self, instance, validated_data):
        lignes_data = validated_data.pop('lignes', None)
        
        # Update champs commande
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        
        if lignes_data:
            # Supprime anciennes lignes
            instance.lignes.all().delete()
            
            # Recrée nouvelles lignes
            total_ht = Decimal('0')
            for ligne_data in lignes_data:
                produit = ligne_data['produit']
                ligne = LigneCommande.objects.create(
                    commande=instance,
                    produit=produit,
                    quantite=ligne_data['quantite'],
                    prix_unitaire=produit.prix
                )
                total_ht += produit.prix * ligne_data['quantite']
            
            instance.total_ht = total_ht
        
        instance.save()
        return instance
class ProductCommentReplySerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = ProductComment
        fields = ['id', 'user', 'username', 'content', 'created_at']
        read_only_fields = ('user', 'created_at', 'username')

class ProductCommentSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    replies  = ProductCommentReplySerializer(many=True, read_only=True)

    class Meta:
        model = ProductComment
        fields = ['id', 'product', 'user', 'username', 'content', 'created_at', 'parent', 'replies']
        read_only_fields = ('user', 'created_at', 'product', 'username')


class ProductLikeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductLike
        fields = '__all__'
        read_only_fields = ('user', 'created_at', 'product')


class ProductFavoriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductFavorite
        fields = '__all__'
        read_only_fields = ('user', 'created_at', 'product')