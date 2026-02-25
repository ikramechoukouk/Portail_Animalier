from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.core.exceptions import ValidationError
from django.contrib.auth import get_user_model, authenticate
from .models import User

User = get_user_model()

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6, max_length=128)
    password_confirm = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ('username', 'email', 'first_name', 'last_name', 'ville', 'phone', 'password', 'password_confirm')
        extra_kwargs = {
            'email': {'validators': []},  # Validation custom
            'phone': {'validators': []},
        }

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("Nom d'utilisateur déjà utilisé")
        return value.lower()

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Cet email est déjà enregistré")
        return value.lower()

    def validate_phone(self, value):
        if value and User.objects.filter(phone=value).exists():
            raise serializers.ValidationError("Ce numéro est déjà utilisé")
        return value

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({"password": "Les mots de passe ne correspondent pas"})
        
        if len(attrs['password']) < 8:
            raise serializers.ValidationError({"password": "Mot de passe trop court (min 8 caractères)"})
        
        return attrs

    def create(self, validated_data):
        # Suppression de password_confirm avant la création
        validated_data.pop('password_confirm', None)
        # Utilisation de create_user pour hacher le mot de passe correctement
        return User.objects.create_user(**validated_data)
        
        
class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        # Permettre la connexion par Email
        username = attrs.get(self.username_field)
        if username and '@' in username:
            try:
                user = User.objects.get(email=username)
                attrs[self.username_field] = user.username
            except User.DoesNotExist:
                pass # Laisse l'authentification échouer normalement
        return super().validate(attrs)

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['role'] = user.role
        token['ville'] = user.ville
        token['phone'] = user.phone
        return token
