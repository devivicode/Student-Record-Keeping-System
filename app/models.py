"""
Database Models
Defines SQLAlchemy ORM models for STUDENT, ATTENDANCE, and ACADEMIC_RECORD entities
"""

from datetime import datetime
from app import db


class Student(db.Model):
    """
    STUDENT Entity
    Represents a student in the system
    
    Attributes:
        student_id (int): Primary key
        first_name (str): Student's first name
        last_name (str): Student's last name
        date_of_birth (datetime): Student's date of birth
        contact_email (str): Student's email address (unique)
        enrollment_date (datetime): Date of enrollment
        created_at (datetime): Timestamp of record creation
        updated_at (datetime): Timestamp of last update
        
    Relationships:
        attendances: One-to-Many with Attendance
        academic_records: One-to-Many with AcademicRecord
    """
    
    __tablename__ = 'students'
    
    student_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    first_name = db.Column(db.String(100), nullable=False)
    last_name = db.Column(db.String(100), nullable=False)
    date_of_birth = db.Column(db.Date, nullable=False)
    contact_email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    enrollment_date = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    attendances = db.relationship('Attendance', backref='student', lazy=True, cascade='all, delete-orphan')
    academic_records = db.relationship('AcademicRecord', backref='student', lazy=True, cascade='all, delete-orphan')
    
    def __repr__(self):
        return f'<Student {self.student_id}: {self.first_name} {self.last_name}>'
    
    def to_dict(self, include_relations=False):
        """Convert model instance to dictionary"""
        data = {
            'student_id': self.student_id,
            'first_name': self.first_name,
            'last_name': self.last_name,
            'date_of_birth': self.date_of_birth.isoformat() if self.date_of_birth else None,
            'contact_email': self.contact_email,
            'enrollment_date': self.enrollment_date.isoformat(),
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }
        
        if include_relations:
            data['attendances'] = [a.to_dict() for a in self.attendances]
            data['academic_records'] = [r.to_dict() for r in self.academic_records]
            
        return data


class Attendance(db.Model):
    """
    ATTENDANCE Entity
    Records attendance information for students
    
    Attributes:
        attendance_id (int): Primary key
        student_id (int): Foreign key to Student
        date (datetime): Date of attendance record
        status (str): Attendance status (Present/Absent/Excused)
        remarks (str): Optional remarks for the attendance
        created_at (datetime): Timestamp of record creation
        updated_at (datetime): Timestamp of last update
    """
    
    __tablename__ = 'attendance'
    
    # Enum for status
    STATUS_PRESENT = 'Present'
    STATUS_ABSENT = 'Absent'
    STATUS_EXCUSED = 'Excused'
    
    VALID_STATUSES = [STATUS_PRESENT, STATUS_ABSENT, STATUS_EXCUSED]
    
    attendance_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    student_id = db.Column(db.Integer, db.ForeignKey('students.student_id'), nullable=False, index=True)
    date = db.Column(db.Date, nullable=False, index=True)
    status = db.Column(db.String(20), nullable=False, default=STATUS_ABSENT)
    remarks = db.Column(db.String(255), nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Add composite unique constraint (one record per student per date)
    __table_args__ = (
        db.UniqueConstraint('student_id', 'date', name='uq_student_date'),
    )
    
    def __repr__(self):
        return f'<Attendance {self.attendance_id}: Student {self.student_id} on {self.date}>'
    
    def to_dict(self):
        """Convert model instance to dictionary"""
        return {
            'attendance_id': self.attendance_id,
            'student_id': self.student_id,
            'date': self.date.isoformat(),
            'status': self.status,
            'remarks': self.remarks,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }


class AcademicRecord(db.Model):
    """
    ACADEMIC_RECORD Entity
    Records academic performance of students
    
    Attributes:
        record_id (int): Primary key
        student_id (int): Foreign key to Student
        subject_name (str): Name of the subject
        marks_obtained (float): Marks obtained by student
        total_marks (float): Total marks for the subject
        exam_term (str): Exam term/semester
        created_at (datetime): Timestamp of record creation
        updated_at (datetime): Timestamp of last update
    """
    
    __tablename__ = 'academic_records'
    
    record_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    student_id = db.Column(db.Integer, db.ForeignKey('students.student_id'), nullable=False, index=True)
    subject_name = db.Column(db.String(100), nullable=False)
    marks_obtained = db.Column(db.Float, nullable=False)
    total_marks = db.Column(db.Float, nullable=False)
    exam_term = db.Column(db.String(50), nullable=False)  # e.g., "Semester 1", "Semester 2"
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Add composite unique constraint (one record per student per subject per term)
    __table_args__ = (
        db.UniqueConstraint('student_id', 'subject_name', 'exam_term', name='uq_student_subject_term'),
    )
    
    def __repr__(self):
        return f'<AcademicRecord {self.record_id}: Student {self.student_id}, {self.subject_name}>'
    
    @property
    def percentage(self):
        """Calculate percentage of marks"""
        if self.total_marks == 0:
            return 0
        return (self.marks_obtained / self.total_marks) * 100
    
    @property
    def grade(self):
        """Calculate grade based on percentage"""
        percentage = self.percentage
        if percentage >= 90:
            return 'A'
        elif percentage >= 80:
            return 'B'
        elif percentage >= 70:
            return 'C'
        elif percentage >= 60:
            return 'D'
        else:
            return 'F'
    
    def to_dict(self):
        """Convert model instance to dictionary"""
        return {
            'record_id': self.record_id,
            'student_id': self.student_id,
            'subject_name': self.subject_name,
            'marks_obtained': self.marks_obtained,
            'total_marks': self.total_marks,
            'percentage': round(self.percentage, 2),
            'grade': self.grade,
            'exam_term': self.exam_term,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }
