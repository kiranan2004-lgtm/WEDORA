# WEDORA — Where Two Hearts Find Their Forever.

WEDORA is a Django matrimonial web application for creating verified-style matchmaking profiles, discovering compatible partners, and expressing interest in meaningful lifelong connections.

## Features

- Account registration, login, logout, password recovery, and account settings
- Matrimonial profiles with religion, caste, height, marital status, education, occupation, annual income, and location details
- Profile browsing and filtering by name, gender, religion, city, and marital status
- Interest requests with sent, received, and accept/decline workflows
- Saved partner preferences for age, gender, religion, marital status, and city used to recommend matching profiles
- Profile visibility controls (active/hidden), member blocking, profile reporting, and local shortlist / recently viewed tracking
- Light and dark theme support with system preference detection and navbar toggle
- Branded WEDORA Django Admin portal for managing users, profiles, interests, reports, and preferences

## Technology

- Python 3.13
- Django 6.1.3
- SQLite for local development
- Pillow 13.0.0 for profile image uploads
- Modern nested CSS, semantic HTML, and vanilla JavaScript

## Local setup

From the project root (`C:\Users\Dell\Downloads\Matrimony\Matrimony`), use the configured `.venv` (or create a fresh one):

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install Django==6.1.3 Pillow==13.0.0
```

Apply database migrations and start the development server:

```powershell
python manage.py migrate
python manage.py runserver
```

Open <http://127.0.0.1:8000/> in your browser. The WEDORA Admin Portal is available at <http://127.0.0.1:8000/admin/>.

Run the automated tests with:

```powershell
python manage.py test
```

## Project layout

| Path | Purpose |
| --- | --- |
| `config/` | Django settings and project-level URL configuration |
| `authen/` | Account registration, authentication, and account profile |
| `user_profile/` | Matrimonial profile creation and editing |
| `dashboard/` | Member dashboard and profile discovery |
| `connections/` | Interests, partner preferences, blocking, and reporting |
| `templates/`, `static/` | Shared WEDORA pages, admin theme, and static assets |
| `media/` | Local uploaded images and icon assets |
