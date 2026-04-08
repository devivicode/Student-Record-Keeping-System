# 🎓 Student Record Keeping System

A sleek, modern Flask application for managing student academic records and attendance. Built for the Semester 4 DBMS Project.

## ✨ Features
- **Student Management**: Full CRUD for student records.
- **Attendance Tracking**: Monitor attendance with status and remarks.
- **Academic Performance**: Track marks and grades across different subjects and terms.
- **Modern Dashboard**: Visual summaries and quick access to all modules.
- **RESTful API**: Clean API endpoints for all operations.

## 🛠️ Tech Stack
- **Backend**: Flask 3.0
- **Database**: SQLite (SQLAlchemy ORM)
- **Frontend**: Bootstrap 5 + Custom CSS (Glassmorphism)
- **Icons**: Font Awesome 6

## 🚀 Quick Start

### 1. Setup Environment
```bash
# Create and activate virtual environment
python -m venv venv
venv\Scripts\activate  # Windows

# Install dependencies
pip install Flask Flask-SQLAlchemy SQLAlchemy python-dotenv
```

### 2. Configuration
Create a `.env` file in the root:
```env
FLASK_ENV=development
DATABASE_URL=sqlite:///student_records.db
SECRET_KEY=your-secret-key
```

### 3. Initialize Database
```bash
python init_db.py
```

### 4. Run App
```bash
python run.py
```
Visit `http://localhost:5000`

## 📖 API Reference
- `GET /api/students` - List all students
- `POST /api/students` - Create student
- `POST /api/students/<id>/attendance` - Record attendance
- `POST /api/students/<id>/marks` - Record marks

---
*DBMS Project - Semester 4*
