from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import logout_all, register, login, profile, logout, AdminClientListView, AdminClientDetailView

urlpatterns = [
    path('register/',        register,                          name='register'),
    path('login/',           login,                             name='login'),
    path('profile/',         profile,                           name='profile'),
    path('refresh/',         TokenRefreshView.as_view(),        name='refresh'),
    path('logout/',          logout,                            name='logout'),
    path('logout-all/',      logout_all,                        name='logout_all'),
    path('admin/clients/',        AdminClientListView.as_view(),   name='admin-clients'),
    path('admin/clients/<int:pk>/', AdminClientDetailView.as_view(), name='admin-client-detail'),
]