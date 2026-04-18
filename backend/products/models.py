from django.db import models
from django.contrib.auth import get_user_model
from django.db import models
from django.contrib.auth import get_user_model
from django.core.validators import MinValueValidator

User = get_user_model()

# TES CLASSES (INCHANGÉES)
class AnimalType(models.Model):
    nom = models.CharField(max_length=50, unique=True)
    emoji = models.CharField(max_length=5, default='🐾')

    def __str__(self):
        return self.nom

class Categorie(models.Model):
    nom = models.CharField(max_length=100)
    animal_type = models.ForeignKey(AnimalType, on_delete=models.CASCADE)
    image = models.ImageField(upload_to='categories/', blank=True)

    class Meta:
        unique_together = ['nom', 'animal_type']

    def __str__(self):
        return f"{self.nom} ({self.animal_type.nom})"

class Produit(models.Model):
    categorie = models.ForeignKey(Categorie, on_delete=models.CASCADE)
    nom = models.CharField(max_length=200)
    prix = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0.01)])
    stock = models.PositiveIntegerField(default=0)
    description = models.TextField()
    image = models.ImageField(upload_to='produits/', null=True)
    poids = models.CharField(max_length=20, blank=True)
    marque = models.CharField(max_length=100, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.nom

# ✅ COMMANDE CORRIGÉE (SEUL CHANGEMENT)
class Commande(models.Model):
    STATUT_CHOICES = [
        ('EN_ATTENTE', 'En attente'),
        ('PAIEMENT_CONFIRME', 'Paiement confirmé'),
        ('EN_PREPARATION', 'En préparation'),
        ('EXPEDIEE', 'Expédiée'),
        ('LIVREE', 'Livrée'),
        ('ANNULEE', 'Annulée'),
    ]

    # ✅ FIX : get_user_model() au lieu de 'auth.User'
    client = models.ForeignKey(User, on_delete=models.CASCADE, related_name='commandes')
    date_creation = models.DateTimeField(auto_now_add=True)
    statut = models.CharField(max_length=20, choices=STATUT_CHOICES, default='EN_ATTENTE')
    total_ht = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    numero_telephone = models.CharField(max_length=20, blank=True) 
    adresse_livraison = models.TextField()

    class Meta:
        ordering = ['-date_creation']

    def __str__(self):
        return f"Cmd #{self.id}"

# ✅ LIGNE COMMANDE CORRIGÉE
class LigneCommande(models.Model):
    commande = models.ForeignKey(Commande, on_delete=models.CASCADE, related_name='lignes')
    produit = models.ForeignKey(Produit, on_delete=models.PROTECT)
    quantite = models.PositiveIntegerField(default=1)
    prix_unitaire = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        ordering = ['id']

    def __str__(self):
        return f"{self.quantite}x {self.produit.nom}"
    
class ProductComment(models.Model):
    product = models.ForeignKey(Produit, on_delete=models.CASCADE, related_name='comments')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='product_comments')
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'Comment by {self.user} on {self.product}'


class ProductLike(models.Model):
    product = models.ForeignKey(Produit, on_delete=models.CASCADE, related_name='likes')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='product_likes')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('product', 'user')


class ProductFavorite(models.Model):
    product = models.ForeignKey(Produit, on_delete=models.CASCADE, related_name='favorites')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='product_favorites')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('product', 'user')