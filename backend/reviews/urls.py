from django.urls import path
from . import views

urlpatterns = [
    path('',       views.AvisView.as_view(),      name='avis'),
    path('stats/', views.AvisStatsView.as_view(),  name='avis-stats'),
]
