#!/usr/bin/env python
"""
Database Initialization Script
Run this script to initialize the SQLite database and optionally load sample data

Usage:
    python init_db.py                    # Create tables only
    python init_db.py --sample           # Create tables and load sample data
    python init_db.py --reset            # Drop and recreate all tables
    python init_db.py --reset --sample   # Drop, recreate tables, and load sample data

Environment:
    Works with SQLite database at: student_records.db (development)
"""

import sys
import argparse
from app import create_app, db
from app.models import Student, Attendance, AcademicRecord
from app.database import init_db, drop_db, load_sample_data


def main():
    """Main initialization function"""
    
    # Parse command line arguments
    parser = argparse.ArgumentParser(
        description='Initialize the Student Record Keeping System database'
    )
    parser.add_argument(
        '--sample',
        action='store_true',
        help='Load sample data after creating tables'
    )
    parser.add_argument(
        '--reset',
        action='store_true',
        help='Drop all tables before creating new ones'
    )
    parser.add_argument(
        '--drop',
        action='store_true',
        help='Drop all tables only (no creation)'
    )
    
    args = parser.parse_args()
    
    print("\n" + "="*60)
    print("Student Record Keeping System - Database Initialization")
    print("="*60 + "\n")
    
    app = create_app()
    with app.app_context():
        try:
            # Drop tables if requested
            if args.reset or args.drop:
                print("Dropping all existing tables...")
                drop_db()
                
                if args.drop:
                    print("\n✓ Database dropped successfully")
                    print("="*60 + "\n")
                    return 0
            
            # Create tables
            if not args.drop:
                print("Creating database tables...")
                init_db()
                
                # Load sample data if requested
                if args.sample:
                    print("\nLoading sample data...")
                    load_sample_data()
                else:
                    print("\nNote: Use --sample flag to load sample data")
            
            print("\n" + "="*60)
            print("✓ Database initialization completed successfully!")
            print("="*60)
            
            # Print database info
            print("\nDatabase Information:")
            print(f"  Location: student_records.db")
            print(f"  Students: {Student.query.count()}")
            print(f"  Attendance Records: {Attendance.query.count()}")
            print(f"  Academic Records: {AcademicRecord.query.count()}")
            
            print("\nTo start the application:")
            print("  python run.py")
            
            print("\nAPI Documentation:")
            print("  Health Check: GET /api/health")
            print("  Students: GET/POST /api/students")
            print("  Attendance: POST /api/students/<id>/attendance")
            print("  Marks: POST /api/students/<id>/marks")
            
            print("\n" + "="*60 + "\n")
            return 0
        
        except Exception as e:
            print(f"\n✗ Error during database initialization: {str(e)}")
            print("="*60 + "\n")
            return 1


if __name__ == '__main__':
    sys.exit(main())
