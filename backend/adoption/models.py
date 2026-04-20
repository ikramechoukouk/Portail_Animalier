from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()

class AnimalAdoption(models.Model):
    STATUT_CHOICES = [
        ('DISPONIBLE', 'Disponible'),
        ('ADOPTE', 'Adopté'),
    ]

    nom = models.CharField(max_length=100)
    espece = models.CharField(max_length=50)
    description = models.TextField(blank=True)
    photo = models.ImageField(upload_to='adoptions/', null=True, blank=True)
    telephone = models.CharField(max_length=20)
    statut = models.CharField(max_length=20, choices=STATUT_CHOICES, default='DISPONIBLE')
    created_at = models.DateTimeField(auto_now_add=True)
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='adoptions')

    def __str__(self):
        return self.nom

# Commentaires sur un animal à adopter
class AnimalComment(models.Model):
    animal = models.ForeignKey(AnimalAdoption, on_delete=models.CASCADE, related_name='comments')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='animal_comments')
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    parent = models.ForeignKey('self', on_delete=models.CASCADE, null=True, blank=True, related_name='replies')
# Likes sur un animal à adopter
class AnimalLike(models.Model):
    animal = models.ForeignKey(AnimalAdoption, on_delete=models.CASCADE, related_name='likes')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='animal_likes')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('animal', 'user')

