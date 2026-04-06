from decimal import Decimal

from rest_framework import serializers
from .models import AnimalType, Categorie, Produit,Commande,LigneCommande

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
    categorie = CategorieSerializer(read_only=True)
    class Meta:
        model = Produit
        fields = '__all__'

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
    lignes = LigneCommandeSerializer(many=True)
    
    class Meta:
        model = Commande
        fields = ['lignes', 'adresse_livraison', 'numero_telephone']
    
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