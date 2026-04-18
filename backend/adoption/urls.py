from django.urls import path
from .views import (
    AnimalCreateView,
    AnimalListView,
    AnimalDetailView,
    MarkAdoptedView,
    MyAnimalsView,
    AnimalCommentListCreateView,
    AnimalLikeToggleView,
)

urlpatterns = [
    path('', AnimalListView.as_view(), name='animal-list'),
    path('create/', AnimalCreateView.as_view(), name='animal-create'),
    path('<int:pk>/', AnimalDetailView.as_view(), name='animal-detail'),
    path('<int:pk>/adopted/', MarkAdoptedView.as_view(), name='animal-adopted'),
    path('my-animals/', MyAnimalsView.as_view(), name='my-animals'),
    path('<int:pk>/comments/', AnimalCommentListCreateView.as_view(), name='animal-comments'),
    path('<int:pk>/like/', AnimalLikeToggleView.as_view(), name='animal-like'),
    
]