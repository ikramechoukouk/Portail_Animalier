from django.contrib import admin
from .models import Avis


@admin.register(Avis)
class AvisAdmin(admin.ModelAdmin):
    list_display  = ['nom', 'note', 'is_visible', 'created_at']
    list_filter   = ['note', 'is_visible']
    list_editable = ['is_visible']
    search_fields = ['nom', 'commentaire']
    readonly_fields = ['created_at']
