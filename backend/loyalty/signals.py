from decimal import Decimal
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.contrib.auth import get_user_model

User = get_user_model()


@receiver(post_save, sender=User)
def create_loyalty_account(sender, instance, created, **kwargs):
    if created:
        from loyalty.models import LoyaltyAccount
        LoyaltyAccount.objects.get_or_create(user=instance)


@receiver(post_save, sender='products.Commande')
def award_points_on_order(sender, instance, created, **kwargs):
    """Attribue des points dès la création d'une commande (sur le montant réellement payé)."""
    if not created:
        return
    if instance.statut == 'ANNULEE':
        return
    # Montant effectivement payé (total - remise points)
    discount = Decimal(str(instance.points_utilises)) / Decimal('10')
    amount_paid = Decimal(str(instance.total_ht)) - discount
    if amount_paid <= 0:
        return
    from loyalty.models import LoyaltyAccount, LoyaltyTransaction
    account, _ = LoyaltyAccount.objects.get_or_create(user=instance.client)
    if LoyaltyTransaction.objects.filter(account=account, commande=instance, type='EARNED').exists():
        return
    account.award(
        amount_tnd=amount_paid,
        description=f'Achat commande #{instance.id}',
        commande=instance,
    )
