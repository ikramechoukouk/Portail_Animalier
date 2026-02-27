from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import logout_all, register, login, profile,logout

urlpatterns = [
    path('register/', register, name='register'),
    path('login/', login, name='login'),
    path('profile/', profile, name='profile'),
    path('refresh/', TokenRefreshView.as_view(), name='refresh'),
    path('logout/', logout, name='logout'),           # ← NOUVEAU
    path('logout-all/', logout_all, name='logout_all'), # ← NOUVEAU
]