from django.db import models

# Create your models here.
from django.db import models

class Cabinet(models.Model):
    nom = models.CharField(max_length=100)
    adresse = models.CharField(max_length=200)

    def __str__(self):
        return self.nom

class Medecin(models.Model):
    nom = models.CharField(max_length=100)
    cabinet = models.ForeignKey(Cabinet, on_delete=models.CASCADE)

    def __str__(self):
        return self.nom

class User(models.Model):
    username = models.CharField(max_length=100)
    email = models.EmailField()

    def __str__(self):
        return self.username

class RendezVous(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    medecin = models.ForeignKey(Medecin, on_delete=models.CASCADE)
    date = models.DateTimeField()

    def __str__(self):
        return f"{self.user} - {self.medecin} - {self.date}"
