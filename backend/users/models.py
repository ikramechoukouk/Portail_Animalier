from django.db import models
from django.contrib.auth.models import AbstractUser
from django.utils.translation import gettext_lazy as _

class User(AbstractUser):
    first_name = models.CharField(_('prénom'), max_length=50)
    last_name = models.CharField(_('nom'), max_length=50)
    email = models.EmailField(_('email'), unique=True)  # ✅ UNIQUE
    phone = models.CharField(_('téléphone'), max_length=20, unique=True, blank=True, null=True)  # ✅ UNIQUE
    ville = models.CharField(_('ville'), max_length=100)
    role = models.CharField(_('role'), max_length=20, choices=[('client', 'Client'), ('vendeur', 'Vendeur')])
    accept_emails = models.BooleanField(_('recevoir les promotions'), default=False)

    USERNAME_FIELD = 'username'
    REQUIRED_FIELDS = ['email', 'first_name', 'last_name']

    def __str__(self):
        return self.username
