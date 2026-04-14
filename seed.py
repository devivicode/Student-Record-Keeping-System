from app import create_app, db
from app.models import User, Department, Subject, Student, Attendance, AcademicRecord
from datetime import date, datetime, timedelta

def seed_database():
    app = create_app()
    with app.app_context():
        # Clear existing data for a clean start (Optional - be careful)
        # db.drop_all()
        db.create_all()

        # 1. Create Departments
        cse = Department(name='Computer Science and Engineering', code='CSE')
        ece = Department(name='Electronics and Communication', code='ECE')
        me = Department(name='Mechanical Engineering', code='ME')
        db.session.add_all([cse, ece, me])
        db.session.commit()

        # 2. Create Subjects
        sub1 = Subject(name='Operating Systems', code='CS401', credits=4, department_id=cse.id)
        sub2 = Subject(name='Database Management', code='CS405', credits=4, department_id=cse.id)
        sub3 = Subject(name='Computer Networks', code='CS403', credits=3, department_id=cse.id)
        db.session.add_all([sub1, sub2, sub3])
        db.session.commit()

        # 3. Create Users
        # Admin
        if not User.query.filter_by(username='admin').first():
            admin = User(username='admin', role='admin')
            admin.set_password('admin123')
            db.session.add(admin)

        # Teacher
        if not User.query.filter_by(username='professor').first():
            teacher = User(username='professor', role='teacher', reference_id=1)
            teacher.set_password('teacher123')
            db.session.add(teacher)

        # Student
        if not User.query.filter_by(username='johndoe').first():
            student_user = User(username='johndoe', role='student', reference_id=1)
            student_user.set_password('student123')
            db.session.add(student_user)

        # 4. Create a Sample Student Record
        if not Student.query.get(1):
            student = Student(
                student_id=1,
                first_name='John',
                last_name='Doe',
                date_of_birth=date(2002, 5, 15),
                contact_email='john.doe@college.edu',
                department_id=cse.id,
                current_semester=4
            )
            db.session.add(student)
            db.session.commit()

            # Add some sample attendance
            for i in range(5):
                att = Attendance(
                    student_id=1,
                    date=date.today() - timedelta(days=i),
                    status='Present' if i % 3 != 0 else 'Absent'
                )
                db.session.add(att)

            # Add some sample marks
            mark1 = AcademicRecord(
                student_id=1,
                subject_name='Operating Systems',
                marks_obtained=85,
                total_marks=100,
                exam_term='Midterm'
            )
            mark2 = AcademicRecord(
                student_id=1,
                subject_name='Database Management',
                marks_obtained=92,
                total_marks=100,
                exam_term='Midterm'
            )
            db.session.add_all([mark1, mark2])

        db.session.commit()
        print("Database seeded successfully!")
        print("Accounts: admin/admin123, professor/teacher123, johndoe/student123")

if __name__ == '__main__':
    seed_database()
