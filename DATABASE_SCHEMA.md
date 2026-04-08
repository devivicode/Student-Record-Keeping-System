# Database Entity-Relationship (ER) Documentation

This document explains the database structure for the Student Record Keeping System. The system uses a Relational Database (SQLite) managed via SQLAlchemy ORM.

## Entity Relationship Diagram

```mermaid
erDiagram
    STUDENT ||--o{ ATTENDANCE : "has history of"
    STUDENT ||--o{ ACADEMIC_RECORD : "earns"

    STUDENT {
        int student_id PK
        string first_name
        string last_name
        date date_of_birth
        string contact_email
        date enrollment_date
        datetime created_at
        datetime updated_at
    }

    ATTENDANCE {
        int attendance_id PK
        int student_id FK
        date date
        string status "Present, Absent, Excused"
        string remarks
        datetime created_at
        datetime updated_at
    }

    ACADEMIC_RECORD {
        int record_id PK
        int student_id FK
        string subject_name
        float marks_obtained
        float total_marks
        string exam_term "Final, Midterm, Term 1, etc."
        datetime created_at
        datetime updated_at
    }
```

## Schema Details

### 1. Student Table
The central entity representing an individual student.
- **student_id**: Unique identifier (Primary Key).
- **contact_email**: Unique email address for notifications and identification.
- **enrollment_date**: The date the student officially joined.

### 2. Attendance Table
Tracks daily presence for each student.
- **Foreign Key**: `student_id` links to the Student table.
- **Status**: Categorical field (Present, Absent, Excused).
- **Cascade**: If a student is deleted, all their attendance records are automatically removed.

### 3. Academic Records Table
Stores marks and grades for various subjects and terms.
- **Foreign Key**: `student_id` links to the Student table.
- **Calculation**: Percentage and Grades are calculated using the ratio of `marks_obtained` and `total_marks`.
- **Cascade**: If a student is deleted, all their academic history is removed.

## Integrity Constraints
- **Uniqueness**: Student emails must be unique in the system.
- **Referential Integrity**: Attendance and Marks cannot exist without a valid Student.
- **Timestamps**: Every record tracks `created_at` and `updated_at` for auditing purposes.
