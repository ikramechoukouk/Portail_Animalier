from rest_framework import permissions

class IsProprietaire(permissions.BasePermission):
    """
    SEUL role='vendeur' peut POST/PUT/DELETE
    TOUS peuvent GET (consultation)
    """
    def has_permission(self, request, view):
        # GET/HEAD/OPTIONS = TOUS (clients + vendeurs)
        if request.method in permissions.SAFE_METHODS:
            return True
            
        # POST/PUT/DELETE = SEUL vendeur
        return (
            request.user.is_authenticated and 
            hasattr(request.user, 'role') and 
            request.user.role == 'vendeur'
        )

class ProduitPermission(permissions.BasePermission):
    """
    Detail produit : TOUS peuvent voir, SEUL vendeur modifie
    """
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True  # GET detail = TOUS
        return (
            request.user.is_authenticated and 
            request.user.role == 'vendeur'
        )

class IsClient(permissions.BasePermission):
    """
    SEUL role='client' peut créer/voir SES commandes
    """
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and 
            hasattr(request.user, 'role') and 
            request.user.role == 'client'
        )

class IsVendeur(permissions.BasePermission):
    """
    SEUL role='vendeur' gère produits/admin
    """
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and 
            hasattr(request.user, 'role') and 
            request.user.role == 'vendeur'
        )