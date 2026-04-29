from rest_framework import serializers
from .models import Promotion


class PromotionSerializer(serializers.ModelSerializer):
    produits_ids  = serializers.PrimaryKeyRelatedField(source='produits', many=True, read_only=True)
    categorie_id  = serializers.PrimaryKeyRelatedField(source='categorie', read_only=True)
    badge         = serializers.SerializerMethodField()
    is_active     = serializers.SerializerMethodField()

    class Meta:
        model  = Promotion
        fields = '__all__'
        read_only_fields = ['emails_envoyes', 'created_at', 'utilisations',
                            'produits_ids', 'categorie_id', 'badge', 'is_active']

    def get_badge(self, obj):
        return obj.badge_label()

    def get_is_active(self, obj):
        return obj.is_active()
