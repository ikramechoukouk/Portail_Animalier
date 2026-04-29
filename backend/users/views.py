from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from .serializers import RegisterSerializer, CustomTokenObtainPairSerializer
from rest_framework_simplejwt.token_blacklist.models import OutstandingToken, BlacklistedToken
from django.db.models import Sum, Count, Max, Q
from products.permissions import IsProprietaire
from products.models import Commande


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

class AdminClientListView(APIView):
    """Liste tous les clients avec stats agrégées, classés par total dépensé."""
    permission_classes = [IsProprietaire]

    def get(self, request):
        from django.contrib.auth import get_user_model
        User = get_user_model()
        PAID = ['PAIEMENT_CONFIRME', 'EN_PREPARATION', 'EXPEDIEE', 'LIVREE']
        clients = (
            User.objects.filter(role='client')
            .annotate(
                nb_commandes=Count('commandes', distinct=True),
                total_depenses=Sum('commandes__total_ht',
                    filter=Q(commandes__statut__in=PAID)),
                derniere_commande=Max('commandes__date_creation'),
            )
            .order_by('-nb_commandes', '-total_depenses', 'username')
        )
        data = []
        for c in clients:
            data.append({
                'id':               c.id,
                'username':         c.username,
                'email':            c.email,
                'phone':            c.phone or '',
                'ville':            c.ville or '',
                'date_joined':      c.date_joined.strftime('%d/%m/%Y'),
                'nb_commandes':     c.nb_commandes or 0,
                'total_depenses':   round(float(c.total_depenses or 0), 2),
                'derniere_commande': (
                    c.derniere_commande.strftime('%d/%m/%Y')
                    if c.derniere_commande else None
                ),
            })
        return Response(data)


class AdminClientDetailView(APIView):
    """Détail d'un client + historique de ses commandes."""
    permission_classes = [IsProprietaire]

    def get(self, request, pk):
        from django.contrib.auth import get_user_model
        User = get_user_model()
        try:
            client = User.objects.get(id=pk, role='client')
        except User.DoesNotExist:
            return Response({'error': 'Client introuvable'}, status=404)

        commandes = Commande.objects.filter(client=client).prefetch_related('lignes__produit').order_by('-date_creation')
        orders = []
        for cmd in commandes:
            orders.append({
                'id':          cmd.id,
                'date':        cmd.date_creation.strftime('%d/%m/%Y'),
                'statut':      cmd.statut,
                'total_ht':    float(cmd.total_ht),
                'nb_produits': cmd.lignes.count(),
                'produits':    [l.produit.nom for l in cmd.lignes.all()],
            })

        PAID = ['PAIEMENT_CONFIRME', 'EN_PREPARATION', 'EXPEDIEE', 'LIVREE']
        total = sum(o['total_ht'] for o in orders if o['statut'] in PAID)

        return Response({
            'id':             client.id,
            'username':       client.username,
            'email':          client.email,
            'phone':          client.phone or '',
            'ville':          client.ville or '',
            'date_joined':    client.date_joined.strftime('%d/%m/%Y'),
            'total_depenses': round(total, 2),
            'commandes':      orders,
        })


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
