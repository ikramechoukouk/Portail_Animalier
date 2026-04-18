from rest_framework import serializers
from .models import AnimalAdoption, AnimalLike,AnimalComment

class AnimalAdoptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = AnimalAdoption
        fields = '__all__'
        read_only_fields = ('owner', 'created_at')

class AnimalCommentSerializer(serializers.ModelSerializer):
    class Meta:
        model = AnimalComment
        fields = '__all__'
        read_only_fields = ('animal', 'user', 'created_at')

class AnimalLikeSerializer(serializers.ModelSerializer):
    class Meta:
        model = AnimalLike
        fields = '__all__'
        read_only_fields = ('user', 'created_at')