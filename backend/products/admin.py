from django.contrib import admin
from .models import AnimalType, Categorie, Produit,ProductComment, ProductLike, ProductFavorite

@admin.register(AnimalType)
class AnimalTypeAdmin(admin.ModelAdmin):
    list_display = ['nom', 'emoji']

@admin.register(Categorie)
class CategorieAdmin(admin.ModelAdmin):
    list_display = ['nom', 'animal_type']
    list_filter = ['animal_type']

@admin.register(Produit)
class ProduitAdmin(admin.ModelAdmin):
    list_display = ['nom', 'categorie', 'prix', 'stock']
    list_filter = ['categorie__animal_type', 'created_at']
    search_fields = ['nom', 'marque']
admin.site.register(ProductComment)
admin.site.register(ProductLike)
admin.site.register(ProductFavorite)
