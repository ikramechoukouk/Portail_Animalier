# PetNest – Pet Portal

Web platform for selling pet products and pet adoption, with an Angular frontend and a Django REST backend.

## Features

- User accounts and authentication (custom Django user model)
- Product catalogue organised by animal type and category
- REST API consumed by the Angular frontend
- Responsive home page (navbar, hero section, footer)

## Tech stack

| Layer    | Technologies                         |
|----------|--------------------------------------|
| Frontend | Angular 21, Tailwind CSS             |
| Backend  | Django, Django REST Framework        |
| Database | PostgreSQL                           |

## Project structure

```
backend/    Django project (apps: users, products, core)
frontend/   Angular application
```

## Getting started

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

### Frontend

```bash
cd frontend
npm install
npm start
```

The app runs on http://localhost:4200 and the API on http://localhost:8000.

## Authors

- Ikrame Choukouk
- Salma Drira

## License

MIT
