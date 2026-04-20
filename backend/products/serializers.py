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

    class Meta:
        model  = Produit
        fields = '_all_'

    def get_likes_count(self, obj):
        return obj.likes.count()

    def get_user_liked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.likes.filter(user=request.user).exists()
        return False

class ProduitCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Produit
        fields = '_all_'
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
    lignes = LigneCommandeSerializer(many=True)
    id        = serializers.IntegerField(read_only=True)
    total_ht  = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    
    class Meta:
        model  = Commande
        fields = ['id', 'lignes', 'adresse_livraison', 'numero_telephone', 'total_ht']
        read_only_fields = ['id', 'total_ht']
    
    def create(self, validated_data):
        lignes_data = validated_data.pop('lignes')
        commande = Commande.objects.create(client=self.context['request'].user, **validated_data)
        
        total_ht = Decimal('0')
        for ligne_data in lignes_data:
            # ✅ FIX : produit_id direct
            produit = Produit.objects.get(id=ligne_data['produit'].id)  # ID brut OK maintenant
            
            ligne = LigneCommande.objects.create(
                commande=commande,
                produit=produit,
                quantite=ligne_data['quantite'],
                prix_unitaire=produit.prix
            )
            total_ht += produit.prix * ligne_data['quantite']
        
        commande.total_ht = total_ht
        commande.save()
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
        fields = '_all_'
        read_only_fields = ('user', 'created_at', 'product')


class ProductFavoriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductFavorite
        fields = '_all_'
        read_only_fields = ('user', 'created_at', 'product')