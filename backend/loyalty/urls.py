from django.urls import path
from . import views

urlpatterns = [
    path('me/', views.MyLoyaltyView.as_view(), name='loyalty-me'),
]
