from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from .serializers import RegisterSerializer, CustomTokenObtainPairSerializer
from rest_framework_simplejwt.token_blacklist.models import OutstandingToken, BlacklistedToken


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
    
    return Response({
        'success': False,
        'message': 'Identifiants incorrects'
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

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout(request):
    """LOGOUT → Blackliste refresh token"""
    try:
        refresh_token = request.data["refresh"]
        token = RefreshToken(refresh_token)
        token.blacklist()
        
        return Response({
            'success': True,
            'message': 'Déconnexion réussie ! Tokens invalidés.'
        }, status=status.HTTP_205_RESET_CONTENT)
    
    except Exception as e:
        return Response({
            'success': False,
            'message': 'Erreur déconnexion',
            'error': str(e)
        }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_all(request):
    """LOGOUT TOUS → Blackliste TOUS refresh tokens user"""
    try:
        tokens = OutstandingToken.objects.filter(user=request.user)
        for token in tokens:
            BlacklistedToken.objects.get_or_create(token=token)
        
        return Response({
            'success': True,
            'message': f'{tokens.count()} sessions fermées !'
        }, status=status.HTTP_205_RESET_CONTENT)
    
    except Exception as e:
        return Response({
            'success': False,
            'message': 'Erreur',
            'error': str(e)
        }, status=status.HTTP_400_BAD_REQUEST)
