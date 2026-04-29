from decimal import Decimal
from django.db import models


class Promotion(models.Model):
    TYPE_CHOICES = [
        ('PERCENT', 'Réduction %'),
        ('FIXED',   'Réduction montant fixe (DT)'),
    ]

    titre          = models.CharField(max_length=200)
    description    = models.TextField()
    type_remise    = models.CharField(max_length=10, choices=TYPE_CHOICES, default='PERCENT')
    valeur         = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    # Gardé pour compatibilité email templates
    remise_pct     = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    code_promo     = models.CharField(max_length=50, blank=True)
    date_debut     = models.DateField()
    date_fin       = models.DateField()
    image          = models.ImageField(upload_to='promotions/', null=True, blank=True)
    emails_envoyes = models.BooleanField(default=False)
    created_at     = models.DateTimeField(auto_now_add=True)

    # Portée : produits spécifiques et/ou catégorie
    produits  = models.ManyToManyField(
        'products.Produit', blank=True, related_name='promotions'
    )
    categorie = models.ForeignKey(
        'products.Categorie', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='promotions'
    )

    # Limites d'utilisation
    quantite_limitee = models.BooleanField(default=False)
    quantite_max     = models.PositiveIntegerField(null=True, blank=True)
    utilisations     = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.titre

    def is_active(self):
        from django.utils import timezone
        today = timezone.now().date()
        if today < self.date_debut or today > self.date_fin:
            return False
        if self.quantite_limitee and self.quantite_max and self.utilisations >= self.quantite_max:
            return False
        return True

    def calculer_remise(self, prix):
        prix = Decimal(str(prix))
        valeur = Decimal(str(self.valeur))
        if self.type_remise == 'PERCENT':
            return (prix * valeur / Decimal('100')).quantize(Decimal('0.01'))
        elif self.type_remise == 'FIXED':
            return min(valeur, prix)
        return Decimal('0')

    def prix_apres_remise(self, prix):
        return max(Decimal('0'), Decimal(str(prix)) - self.calculer_remise(prix))

    def badge_label(self):
        if self.type_remise == 'PERCENT':
            return f'-{self.valeur}%'
        return f'-{self.valeur} DT'
