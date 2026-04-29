from rest_framework import serializers
from .models import Avis


class AvisPublicSerializer(serializers.ModelSerializer):
    """Serializer lecture publique — sans l'email."""
    class Meta:
        model  = Avis
        fields = ['id', 'nom', 'note', 'commentaire', 'created_at']


class AvisCreateSerializer(serializers.ModelSerializer):
    """Serializer pour la soumission d'un avis."""
    class Meta:
        model  = Avis
        fields = ['nom', 'email', 'note', 'commentaire', 'suggestion']
