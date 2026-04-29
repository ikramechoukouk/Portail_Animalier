from django.urls import path
from . import views

urlpatterns = [
    #  PUBLIC - Clients (lecture seule)
    path('animal-types/', views.AnimalTypeListView.as_view(), name='animal-types'),
    path('categories/', views.CategorieListView.as_view(), name='categories'),
    path('categories/<int:animal_id>/', views.CategorieByAnimalView.as_view(), name='categories-by-animal'),
    path('catalogue/', views.ProduitCatalogueView.as_view(), name='catalogue'),
    path('detail/<int:pk>/', views.ProduitPublicDetailView.as_view(), name='product-detail'),
    #  VENDEUR CRUD - PRODUITS
    path('admin/generate-seo/', views.GenerateSEOView.as_view(), name='generate-seo'),
    path('admin/products/', views.ProduitListCreateView.as_view(), name='admin-products'),
    path('admin/products/<int:pk>/', views.ProduitDetailView.as_view(), name='admin-product-detail'),
    path('mes-produits/', views.MesProduitsView.as_view(), name='mes-produits'),
    
    #  VENDEUR CRUD - ANIMAL TYPES
    path('admin/animal-types/', views.AnimalTypeListCreateView.as_view(), name='admin-animal-types'),
    path('admin/animal-types/<int:pk>/', views.AnimalTypeDetailView.as_view(), name='admin-animal-type-detail'),
    
    #  VENDEUR CRUD - CATÉGORIES
    path('admin/categories/', views.CategorieListCreateView.as_view(), name='admin-categories'),
    path('admin/categories/<int:pk>/', views.CategorieDetailView.as_view(), name='admin-categorie-detail'),

     #  COMMANDES CLIENT
    path('client/commandes/', views.CommandeListCreateView.as_view(), name='commande-list-create'),
    path('client/commandes/<int:pk>/', views.CommandeDetailView.as_view(), name='commande-detail'),

    #  COMMANDES ADMIN
    path('admin/commandes/', views.AdminCommandeListView.as_view(), name='admin-commande-list'),
    path('admin/commandes/<int:pk>/', views.AdminCommandeDetailView.as_view(), name='admin-commande-detail'),

    #  INTERACTIONS - COMMENTAIRES, LIKES, FAVORIS
    path('<int:pk>/comments/', views.ProductCommentListCreateView.as_view(), name='product-comments'),
    path('<int:pk>/like/', views.ProductLikeToggleView.as_view(), name='product-like'),
    path('<int:pk>/favorite/', views.ProductFavoriteToggleView.as_view(), name='product-favorite'),

    path('favorites/', views.UserFavoritesView.as_view(), name='user-favorites'),
    path('recommendations/', views.ProductRecommendationsView.as_view(), name='recommendations'),
    path('client/commandes/<int:pk>/repay/', views.RepayCommandeView.as_view(), name='commande-repay'),
    path("stripe/create-session/", views.StripeCheckoutSessionView.as_view(), name="stripe-create-session"),
    path("stripe/webhook/", views.stripe_webhook, name="stripe-webhook"),
    path("session-status/", views.SessionStatusView.as_view(), name="session-status"),
    path('admin/dashboard/', views.AdminDashboardStatsView.as_view(), name='admin-dashboard'),
]
