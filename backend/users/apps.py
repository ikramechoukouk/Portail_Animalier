from django.apps import AppConfig
from django.apps import AppConfig

class UsersConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'users'

    def ready(self):
        from .create_test_user import create_test_user
        create_test_user()