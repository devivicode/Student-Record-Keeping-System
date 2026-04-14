from datetime import datetime, date
from flask import Blueprint, request, jsonify, render_template, redirect, url_for, flash
from flask_login import login_user, logout_user, current_user, login_required
from app import db
from app.models import Student, Attendance, AcademicRecord, User, Department, Subject

# Create Blueprints
api_bp = Blueprint('api', __name__, url_prefix='/api')
main_bp = Blueprint('main', __name__)

# ============================================================================
# AUTHENTICATION ROUTES
# ============================================================================

@main_bp.route('/login', methods=['GET', 'POST'])
def login():
    if current_user.is_authenticated:
        return redirect(url_for('main.index'))
    
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')
        user = User.query.filter_by(username=username).first()
        
        if user and user.check_password(password):
            login_user(user)
            next_page = request.args.get('next')
            return redirect(next_page) if next_page else redirect(url_for('main.index'))
        else:
            flash('Login Unsuccessful. Please check username and password', 'danger')
            
    return render_template('login.html')

@main_bp.route('/logout')
def logout():
    logout_user()
    return redirect(url_for('main.login'))

# ============================================================================
# UI / MAIN ROUTES
# ============================================================================

@main_bp.route('/')
@login_required
def index():
    if current_user.role == 'admin':
        return redirect(url_for('main.dashboard'))
    elif current_user.role == 'teacher':
        return redirect(url_for('main.teacher_dashboard'))
    else:
        return redirect(url_for('main.student_dashboard'))

@main_bp.route('/dashboard')
@login_required
def dashboard():
    if current_user.role != 'admin':
        return redirect(url_for('main.index'))
    return render_template('index.html')

@main_bp.route('/teacher/dashboard')
@login_required
def teacher_dashboard():
    if current_user.role != 'teacher':
        return redirect(url_for('main.index'))
    return render_template('teacher_dashboard.html')

@main_bp.route('/student/dashboard')
@login_required
def student_dashboard():
    if current_user.role != 'student':
        return redirect(url_for('main.index'))
    return render_template('student_dashboard.html')

@main_bp.route('/students')
def students_page():
    return render_template('students.html')

@main_bp.route('/students/<int:student_id>')
def student_detail_page(student_id):
    student = Student.query.get_or_404(student_id)
    return render_template('student_detail.html', student=student)

@main_bp.route('/attendance')
def attendance_page():
    return render_template('attendance.html')

@main_bp.route('/marks')
def marks_page():
    return render_template('marks.html')

# ============================================================================
# API: STUDENT ENDPOINTS
# ============================================================================

@api_bp.route('/students', methods=['POST'])
def create_student():
    try:
        data = request.get_json()
        required = ['first_name', 'last_name', 'date_of_birth', 'contact_email', 'enrollment_date']
        if not data or not all(k in data for k in required):
            return jsonify({'error': 'Missing required fields'}), 400
        
        if Student.query.filter_by(contact_email=data['contact_email']).first():
            return jsonify({'error': 'Email already registered'}), 409
        
        dob = datetime.strptime(data['date_of_birth'], '%Y-%m-%d').date()
        enrollment = datetime.strptime(data['enrollment_date'], '%Y-%m-%d').date()
        
        student = Student(
            first_name=data['first_name'].strip(),
            last_name=data['last_name'].strip(),
            date_of_birth=dob,
            contact_email=data['contact_email'].strip().lower(),
            enrollment_date=enrollment
        )
        db.session.add(student)
        db.session.commit()
        return jsonify({'message': 'Student created', 'data': student.to_dict()}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@api_bp.route('/students', methods=['GET'])
def list_students():
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    paginated = Student.query.paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({
        'data': [s.to_dict(include_relations=True) for s in paginated.items],
        'pagination': {
            'page': page,
            'per_page': per_page,
            'total_records': paginated.total,
            'total_pages': paginated.pages
        }
    })

@api_bp.route('/students/<int:student_id>', methods=['GET'])
def get_student(student_id):
    student = Student.query.get_or_404(student_id)
    data = student.to_dict(include_relations=True)
    
    # Add summaries
    attendances = student.attendances
    data['attendance_summary'] = {
        'total': len(attendances),
        'present': sum(1 for a in attendances if a.status == 'Present'),
        'absent': sum(1 for a in attendances if a.status == 'Absent'),
        'excused': sum(1 for a in attendances if a.status == 'Excused')
    }
    
    marks = student.academic_records
    if marks:
        avg = sum(r.percentage for r in marks) / len(marks)
        data['academic_summary'] = {'total_subjects': len(marks), 'average_percentage': round(avg, 2)}
    
    return jsonify({'data': data})

@api_bp.route('/students/<int:student_id>', methods=['PUT', 'DELETE'])
def manage_student(student_id):
    student = Student.query.get_or_404(student_id)
    if request.method == 'DELETE':
        db.session.delete(student)
        db.session.commit()
        return jsonify({'message': f'Student {student_id} deleted'})
    
    data = request.get_json()
    if 'first_name' in data: student.first_name = data['first_name']
    if 'last_name' in data: student.last_name = data['last_name']
    if 'contact_email' in data:
        new_email = data['contact_email'].strip().lower()
        if new_email != student.contact_email and Student.query.filter_by(contact_email=new_email).first():
            return jsonify({'error': 'Email already exists'}), 409
        student.contact_email = new_email
    
    student.updated_at = datetime.utcnow()
    db.session.commit()
    return jsonify({'message': 'Student updated', 'data': student.to_dict()})

# ============================================================================
# API: ATTENDANCE ENDPOINTS
# ============================================================================

@api_bp.route('/attendance', methods=['POST'])
def add_attendance():
    data = request.get_json()
    if not data or 'student_id' not in data or 'date' not in data or 'status' not in data:
        return jsonify({'error': 'Missing fields'}), 400
    
    att_date = datetime.strptime(data['date'], '%Y-%m-%d').date()
    if Attendance.query.filter_by(student_id=data['student_id'], date=att_date).first():
        return jsonify({'error': 'Attendance already exists for this date'}), 409
    
    att = Attendance(
        student_id=data['student_id'],
        date=att_date,
        status=data['status'],
        remarks=data.get('remarks', '')
    )
    db.session.add(att)
    db.session.commit()
    return jsonify({'message': 'Attendance recorded', 'data': att.to_dict()}), 201

@api_bp.route('/attendance', methods=['GET'])
def list_attendance():
    student_id = request.args.get('student_id', type=int)
    date_str = request.args.get('date')
    query = Attendance.query
    if student_id:
        query = query.filter_by(student_id=student_id)
    if date_str:
        try:
            filter_date = datetime.strptime(date_str, '%Y-%m-%d').date()
            query = query.filter_by(date=filter_date)
        except ValueError:
            pass
    records = query.order_by(Attendance.date.desc()).all()
    return jsonify({'data': [r.to_dict() for r in records]})

@api_bp.route('/students/<int:student_id>/attendance', methods=['GET', 'POST'])
def student_attendance_compatibility(student_id):
    """Compatibility route for nested attendance calls"""
    Student.query.get_or_404(student_id)
    if request.method == 'POST':
        # Reuse add_attendance logic or call it
        data = request.get_json()
        data['student_id'] = student_id
        # Manually invoke the logic or find a cleaner way. 
        # For simplicity in this project, we'll duplicate the commit logic or redirect.
        att_date = datetime.strptime(data['date'], '%Y-%m-%d').date()
        att = Attendance.query.filter_by(student_id=student_id, date=att_date).first()
        if not att:
            att = Attendance(student_id=student_id, date=att_date, status=data['status'])
            db.session.add(att)
        else:
            att.status = data['status']
        db.session.commit()
        return jsonify({'message': 'Attendance updated', 'data': att.to_dict()})
    
    records = Attendance.query.filter_by(student_id=student_id).order_by(Attendance.date.desc()).all()
    return jsonify({'data': [r.to_dict() for r in records]})

# ============================================================================
# API: ACADEMIC RECORDS / MARKS ENDPOINTS
# ============================================================================

@api_bp.route('/marks', methods=['GET', 'POST'])
def list_marks():
    if request.method == 'GET':
        student_id = request.args.get('student_id', type=int)
        query = AcademicRecord.query
        if student_id:
            query = query.filter_by(student_id=student_id)
        records = query.order_by(AcademicRecord.exam_term.desc()).all()
        return jsonify({'data': [r.to_dict() for r in records]})
    
    # POST - Create new record
    data = request.get_json()
    required = ['student_id', 'subject_name', 'marks_obtained', 'total_marks', 'exam_term']
    if not data or not all(k in data for k in required):
        return jsonify({'error': 'Missing fields'}), 400
    
    existing = AcademicRecord.query.filter_by(
        student_id=data['student_id'],
        subject_name=data['subject_name'],
        exam_term=data['exam_term']
    ).first()
    if existing:
        return jsonify({'error': 'Record already exists for this subject/term'}), 409
    
    record = AcademicRecord(
        student_id=data['student_id'],
        subject_name=data['subject_name'],
        marks_obtained=float(data['marks_obtained']),
        total_marks=float(data['total_marks']),
        exam_term=data['exam_term']
    )
    db.session.add(record)
    db.session.commit()
    return jsonify({'message': 'Marks added', 'data': record.to_dict()}), 201

@api_bp.route('/students/<int:student_id>/marks', methods=['GET', 'POST'])
def student_marks_compatibility(student_id):
    """Compatibility route for nested marks calls"""
    Student.query.get_or_404(student_id)
    if request.method == 'POST':
        data = request.get_json()
        record = AcademicRecord(
            student_id=student_id,
            subject_name=data['subject_name'],
            exam_term=data['exam_term'],
            marks_obtained=float(data['marks_obtained']),
            total_marks=float(data['total_marks'])
        )
        db.session.add(record)
        db.session.commit()
        return jsonify({'message': 'Marks added', 'data': record.to_dict()})
    
    records = AcademicRecord.query.filter_by(student_id=student_id).all()
    return jsonify({'data': [r.to_dict() for r in records]})

@api_bp.route('/marks/<int:record_id>', methods=['PUT', 'DELETE'])
def manage_marks(record_id):
    record = AcademicRecord.query.get_or_404(record_id)
    if request.method == 'DELETE':
        db.session.delete(record)
        db.session.commit()
        return jsonify({'message': 'Record deleted'})
    
    data = request.get_json()
    if 'subject_name' in data: record.subject_name = data['subject_name']
    if 'exam_term' in data: record.exam_term = data['exam_term']
    if 'marks_obtained' in data: record.marks_obtained = float(data['marks_obtained'])
    if 'total_marks' in data: record.total_marks = float(data['total_marks'])
    
    db.session.commit()
    return jsonify({'message': 'Record updated', 'data': record.to_dict()})

@api_bp.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'healthy', 'message': 'System is running'})
