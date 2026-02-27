from django.db import models

from django.db import models
from django.contrib.auth import get_user_model
from django.core.validators import MinValueValidator

User = get_user_model()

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
    poids = models.CharField(max_length=20, blank=True)  # "2kg", "500g"
    marque = models.CharField(max_length=100, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.nom
