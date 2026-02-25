from django.contrib.auth import get_user_model

def create_test_user():
    User = get_user_model()
    
    email = "test@test.com"
    password = "12345678"

    if not User.objects.filter(email=email).exists():
        User.objects.create_user(
            username="testuser",
            email=email,
            password=password
        )
        print("Utilisateur test créé.")
    else: 
        print("Utilisateur test existe déjà.")