# CollegeHub: Database Entity-Relationship Documentation

This system manages a multi-role college environment with Students, Professors, and Administrative staff.

## Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o| STUDENT : "relates to (if role=student)"
    USER ||--o| TEACHER : "relates to (if role=teacher)"
    DEPARTMENT ||--o{ STUDENT : "enrolled in"
    DEPARTMENT ||--o{ SUBJECT : "offers"
    SUBJECT ||--o{ ACADEMIC_RECORD : "graded for"
    STUDENT ||--o{ ATTENDANCE : "marked for"
    STUDENT ||--o{ ACADEMIC_RECORD : "earns"

    USER {
        int id PK
        string username
        string password_hash
        string role "admin, teacher, student"
        int reference_id "Links to StudentID/TeacherID"
    }

    DEPARTMENT {
        int id PK
        string name
        string code "CSE, ECE, ME"
    }

    SUBJECT {
        int id PK
        string name
        string code
        int credits
        int department_id FK
    }

    STUDENT {
        int student_id PK
        string first_name
        string last_name
        int department_id FK
        int current_semester
        string contact_email
        datetime enrollment_date
    }

    ATTENDANCE {
        int attendance_id PK
        int student_id FK
        date date
        string status "Present, Absent, Excused"
    }

    ACADEMIC_RECORD {
        int record_id PK
        int student_id FK
        string subject_name
        float marks_obtained
        float total_marks
        string exam_term
    }
```

## Schema Details

### 1. Authentication Layer (Users)
- **Role-Based Access Control (RBAC)**: Determines if the user sees the Admin Dashboard, Teacher Portal, or Student View.
- **reference_id**: Connects the generic User account to their specific Student or Teacher profile.

### 2. Academic Structure (Departments & Subjects)
- **Department**: Groups students and subjects (e.g., Computer Science).
- **Subject**: Represents a specific course (e.g., CS401) with defined credit weights.

### 3. Student Entity (Updated)
- Now includes **department_id** and **current_semester** for better college-wide organization.

### 4. Tracking (Attendance & Marks)
- Attendance and Marks remain linked to students, but are filtered by role (e.g., Teachers only see their classes).
