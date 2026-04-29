import random
import string
from decimal import Decimal
from django.db import models
from django.contrib.auth import get_user_model
from django.utils import timezone
from datetime import timedelta

User = get_user_model()

TIERS = [
    ('BRONZE',  0,    499,  5,  'Bronze'),
    ('SILVER',  500,  999,  8,  'Silver'),
    ('GOLD',    1000, 1999, 12, 'Gold'),
    ('PLATINE', 2000, None, 18, 'Platine'),
]

def compute_tier(total_earned: int) -> str:
    for code, low, high, *_ in TIERS:
        if high is None or total_earned <= high:
            return code
    return 'PLATINE'

POINTS_PER_TND = 10  # 10 points pour chaque 1 TND dépensé


class LoyaltyAccount(models.Model):
    user             = models.OneToOneField(User, on_delete=models.CASCADE, related_name='loyalty')
    points           = models.IntegerField(default=0)
    total_earned     = models.IntegerField(default=0)
    tier             = models.CharField(max_length=20, default='BRONZE')
    created_at       = models.DateTimeField(auto_now_add=True)

    def award(self, amount_tnd, description, commande=None):
        pts = int(Decimal(str(amount_tnd)) * POINTS_PER_TND)
        self.points      += pts
        self.total_earned += pts
        self.tier = compute_tier(self.total_earned)
        self.save()
        LoyaltyTransaction.objects.create(
            account=self, points=pts, type='EARNED',
            description=description, commande=commande
        )
        return pts

    def spend_points(self, pts: int, description: str, commande=None) -> bool:
        """Déduit des points directement (remise commande). Retourne True si ok."""
        if self.points < pts:
            return False
        self.points -= pts
        self.save()
        LoyaltyTransaction.objects.create(
            account=self, points=-pts, type='REDEEMED',
            description=description, commande=commande
        )
        return True

    def __str__(self):
        return f'{self.user.username} — {self.tier} ({self.points} pts)'


class LoyaltyTransaction(models.Model):
    TYPE_CHOICES = [('EARNED', 'Gagné'), ('REDEEMED', 'Échangé'), ('BONUS', 'Bonus')]

    account     = models.ForeignKey(LoyaltyAccount, on_delete=models.CASCADE, related_name='transactions')
    points      = models.IntegerField()
    type        = models.CharField(max_length=10, choices=TYPE_CHOICES)
    description = models.CharField(max_length=255)
    commande    = models.ForeignKey('products.Commande', null=True, blank=True, on_delete=models.SET_NULL)
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        sign = '+' if self.points > 0 else ''
        return f'{sign}{self.points} pts — {self.description}'


def _generate_code():
    chars = string.ascii_uppercase + string.digits
    suffix = ''.join(random.choices(chars, k=8))
    return f'LOY-{suffix}'


class LoyaltyVoucher(models.Model):
    account     = models.ForeignKey(LoyaltyAccount, on_delete=models.CASCADE, related_name='vouchers')
    code        = models.CharField(max_length=20, unique=True, default=_generate_code)
    reward_id   = models.IntegerField()
    reward_name = models.CharField(max_length=255)
    used        = models.BooleanField(default=False)
    used_at     = models.DateTimeField(null=True, blank=True)
    expires_at  = models.DateTimeField()
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    @property
    def is_expired(self):
        return timezone.now() > self.expires_at

    def __str__(self):
        return f'{self.code} — {self.reward_name}'
