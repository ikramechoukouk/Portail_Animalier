from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator


class Avis(models.Model):
    nom         = models.CharField(max_length=100)
    email       = models.EmailField(blank=True)
    note        = models.IntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    commentaire = models.TextField()
    suggestion  = models.TextField(blank=True)
    is_visible  = models.BooleanField(default=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.nom} — {self.note}★"
