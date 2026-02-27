from rest_framework import serializers
from .models import AnimalType, Categorie, Produit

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
