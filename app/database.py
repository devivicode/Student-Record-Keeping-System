"""
Database Initialization and Utilities
Provides functions for database setup, creation, and sample data loading
"""

from datetime import datetime, date, timedelta
from app import db, create_app
from app.models import Student, Attendance, AcademicRecord


def init_db():
    """
    Initialize the database by creating all tables
    Should be called once during application setup
    """
    app = create_app()
    with app.app_context():
        db.create_all()
        print("✓ Database tables created successfully")


def drop_db():
    """
    Drop all database tables
    WARNING: This will delete all data
    Use only for development/testing
    """
    app = create_app()
    with app.app_context():
        db.drop_all()
        print("✓ All database tables dropped")


def load_sample_data():
    """
    Load sample data into the database for testing and demonstration
    Includes:
    - 5 sample students
    - 50 attendance records
    - 30 academic records
    """
    app = create_app()
    with app.app_context():
        # Check if data already exists
        if Student.query.first() is not None:
            print("⚠ Sample data already exists. Skipping load.")
            return
        
        # Create sample students
        students = [
            Student(
                first_name='Aarav',
                last_name='Kumar',
                date_of_birth=date(2005, 3, 15),
                contact_email='aarav.kumar@college.com',
                enrollment_date=date(2023, 8, 1)
            ),
            Student(
                first_name='Priya',
                last_name='Singh',
                date_of_birth=date(2004, 7, 22),
                contact_email='priya.singh@college.com',
                enrollment_date=date(2023, 8, 1)
            ),
            Student(
                first_name='Rohit',
                last_name='Patel',
                date_of_birth=date(2005, 1, 10),
                contact_email='rohit.patel@college.com',
                enrollment_date=date(2023, 8, 1)
            ),
            Student(
                first_name='Neha',
                last_name='Verma',
                date_of_birth=date(2004, 11, 5),
                contact_email='neha.verma@college.com',
                enrollment_date=date(2023, 8, 1)
            ),
            Student(
                first_name='Arjun',
                last_name='Sharma',
                date_of_birth=date(2005, 5, 18),
                contact_email='arjun.sharma@college.com',
                enrollment_date=date(2023, 8, 1)
            )
        ]
        
        db.session.add_all(students)
        db.session.commit()
        print(f"✓ Created {len(students)} sample students")
        
        # Create sample attendance records
        attendance_records = []
        base_date = date.today() - timedelta(days=90)
        
        for student in students:
            for day_offset in range(45):  # 45 days of attendance records
                att_date = base_date + timedelta(days=day_offset)
                
                # Randomly assign status (80% present, 15% absent, 5% excused)
                import random
                rand = random.random()
                if rand < 0.80:
                    status = Attendance.STATUS_PRESENT
                elif rand < 0.95:
                    status = Attendance.STATUS_ABSENT
                else:
                    status = Attendance.STATUS_EXCUSED
                
                # Skip weekends
                if att_date.weekday() < 5:
                    attendance_records.append(
                        Attendance(
                            student_id=student.student_id,
                            date=att_date,
                            status=status
                        )
                    )
        
        db.session.add_all(attendance_records)
        db.session.commit()
        print(f"✓ Created {len(attendance_records)} sample attendance records")
        
        # Create sample academic records
        subjects = ['Mathematics', 'Physics', 'Chemistry', 'English', 'History', 'Computer Science']
        terms = ['Semester 1', 'Semester 2']
        academic_records = []
        
        for student in students:
            for term in terms:
                for subject in subjects:
                    import random
                    marks = random.uniform(50, 100)
                    
                    academic_records.append(
                        AcademicRecord(
                            student_id=student.student_id,
                            subject_name=subject,
                            marks_obtained=round(marks, 2),
                            total_marks=100,
                            exam_term=term
                        )
                    )
        
        db.session.add_all(academic_records)
        db.session.commit()
        print(f"✓ Created {len(academic_records)} sample academic records")
        
        print("\n✓ Sample data loaded successfully!")
        print(f"  - {len(students)} students")
        print(f"  - {len(attendance_records)} attendance records")
        print(f"  - {len(academic_records)} academic records")


def reset_db():
    """
    Reset the database completely
    WARNING: This will delete all data
    Drops all tables and recreates them, optionally loading sample data
    
    Args:
        with_sample_data (bool): Whether to load sample data after reset
    """
    app = create_app()
    with app.app_context():
        print("Resetting database...")
        drop_db()
        init_db()
        print("✓ Database reset complete")


if __name__ == '__main__':
    init_db()
    print("\nDatabase initialization complete!")
