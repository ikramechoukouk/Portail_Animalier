from rest_framework import serializers
from .models import AnimalAdoption, AnimalLike,AnimalComment

class AnimalAdoptionSerializer(serializers.ModelSerializer):
    likes_count = serializers.SerializerMethodField()
    user_liked  = serializers.SerializerMethodField()

    class Meta:
        model  = AnimalAdoption
        fields = '__all__'
        read_only_fields = ('owner', 'created_at')

    def get_likes_count(self, obj):
        return obj.likes.count()

    def get_user_liked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.likes.filter(user=request.user).exists()
        return False

class AnimalCommentReplySerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = AnimalComment
        fields = ['id', 'user', 'username', 'content', 'created_at']
        read_only_fields = ('user', 'created_at', 'username')

class AnimalCommentSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    replies  = AnimalCommentReplySerializer(many=True, read_only=True)

    class Meta:
        model = AnimalComment
        fields = ['id', 'animal', 'user', 'username', 'content', 'created_at', 'parent', 'replies']
        read_only_fields = ('animal', 'user', 'created_at', 'username')

class AnimalLikeSerializer(serializers.ModelSerializer):
    class Meta:
        model = AnimalLike
        fields = '__all__'
        read_only_fields = ('user', 'created_at')