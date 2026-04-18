from django.contrib import admin
from .models import AnimalAdoption

@admin.register(AnimalAdoption)
class AnimalAdoptionAdmin(admin.ModelAdmin):
    list_display = ('nom', 'espece', 'telephone', 'statut', 'created_at')
    list_filter = ('statut', 'espece')
    search_fields = ('nom', 'espece', 'telephone')