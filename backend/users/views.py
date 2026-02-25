from django.views.decorators.csrf import csrf_exempt
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from .serializers import RegisterSerializer, CustomTokenObtainPairSerializer

@csrf_exempt
@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    """Crée utilisateur UNIQUEMENT si email/phone dispo"""
    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        access = refresh.access_token
        
        return Response({
            'success': True,
            'message': f'Compte {user.role} créé avec succès !',
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'role': user.role,
                'ville': user.ville
            },
            'tokens': {
                'access': str(access),
                'refresh': str(refresh),
                'expires_in': 3600  # 1h
            }
        }, status=status.HTTP_201_CREATED)
    
    return Response({
        'success': False,
        'message': 'Erreur validation',
        'errors': serializer.errors
    }, status=status.HTTP_400_BAD_REQUEST)

@csrf_exempt
@api_view(['POST'])
@permission_classes([AllowAny])
def login(request):
    serializer = CustomTokenObtainPairSerializer(data=request.data)
    if serializer.is_valid():
        refresh = serializer.validated_data['refresh']
        access = serializer.validated_data['access']
        user = serializer.user

        return Response({
            'success': True,
            'message': f'Connecté en tant que {user.role}',
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'role': user.role
            },
            'tokens': {
                'access': str(access),
                'refresh': str(refresh)
            }
        })
    else:
        # Retourne une erreur 401 claire si les identifiants sont faux
        return Response({
            'success': False,
            'message': 'Identifiants incorrects',
            'errors': serializer.errors
        }, status=status.HTTP_401_UNAUTHORIZED)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def profile(request):
    return Response({
        'success': True,
        'user': {
            'id': request.user.id,
            'username': request.user.username,
            'email': request.user.email,
            'role': request.user.role,
            'ville': request.user.ville,
            'phone': request.user.phone
        }
    })
