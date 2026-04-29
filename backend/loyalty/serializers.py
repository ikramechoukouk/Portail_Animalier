from rest_framework import serializers
from .models import LoyaltyAccount, LoyaltyTransaction, TIERS, compute_tier

TIER_META = {
    'BRONZE':  {'label': 'Bronze',  'icon': 'fa-medal',   'color': '#CD7F32', 'min': 0,    'max': 499,  'discount': 5  },
    'SILVER':  {'label': 'Silver',  'icon': 'fa-medal',   'color': '#9CA3AF', 'min': 500,  'max': 999,  'discount': 8  },
    'GOLD':    {'label': 'Gold',    'icon': 'fa-trophy',  'color': '#FBBF24', 'min': 1000, 'max': 1999, 'discount': 12 },
    'PLATINE': {'label': 'Platine', 'icon': 'fa-gem',     'color': '#818CF8', 'min': 2000, 'max': None, 'discount': 18 },
}


class LoyaltyTransactionSerializer(serializers.ModelSerializer):
    commande_id = serializers.IntegerField(source='commande.id', read_only=True, allow_null=True)

    class Meta:
        model  = LoyaltyTransaction
        fields = ['id', 'points', 'type', 'description', 'commande_id', 'created_at']


class LoyaltyAccountSerializer(serializers.ModelSerializer):
    tier_meta      = serializers.SerializerMethodField()
    next_tier_meta = serializers.SerializerMethodField()
    progress_pct   = serializers.SerializerMethodField()
    pts_to_next    = serializers.SerializerMethodField()
    transactions   = LoyaltyTransactionSerializer(many=True, read_only=True)
    all_tiers      = serializers.SerializerMethodField()

    class Meta:
        model  = LoyaltyAccount
        fields = ['points', 'total_earned', 'tier', 'tier_meta',
                  'next_tier_meta', 'progress_pct', 'pts_to_next',
                  'transactions', 'all_tiers']

    def get_tier_meta(self, obj):
        return TIER_META.get(obj.tier, TIER_META['BRONZE'])

    def get_next_tier_meta(self, obj):
        keys = list(TIER_META.keys())
        idx = keys.index(obj.tier)
        if idx + 1 < len(keys):
            return TIER_META[keys[idx + 1]]
        return None

    def get_progress_pct(self, obj):
        meta = TIER_META.get(obj.tier)
        if not meta or meta['max'] is None:
            return 100
        span = meta['max'] - meta['min'] + 1
        done = obj.total_earned - meta['min']
        return min(100, round(done / span * 100))

    def get_pts_to_next(self, obj):
        meta = TIER_META.get(obj.tier)
        if not meta or meta['max'] is None:
            return 0
        return max(0, meta['max'] + 1 - obj.total_earned)

    def get_all_tiers(self, obj):
        return [
            {**v, 'code': k, 'current': k == obj.tier}
            for k, v in TIER_META.items()
        ]
