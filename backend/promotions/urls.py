from django.urls import path
from . import views

urlpatterns = [
    path('',          views.PromotionListView.as_view(),   name='promotion-list'),
    path('create/',   views.PromotionCreateView.as_view(), name='promotion-create'),
    path('validate/', views.PromoValidateView.as_view(),   name='promotion-validate'),
    path('<int:pk>/delete/', views.PromotionDeleteView.as_view(), name='promotion-delete'),
]
