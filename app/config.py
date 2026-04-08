"""
Application Configuration Management
Handles environment-based configuration for development and production
"""

import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()


class Config:
    """Base configuration class with common settings"""
    
    # Flask Configuration
    FLASK_ENV = os.getenv('FLASK_ENV', 'development')
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-secret-key-change-in-production')
    
    # SQLAlchemy Configuration
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ECHO = os.getenv('FLASK_ENV', 'development') == 'development'
    
    # Logging
    LOG_LEVEL = os.getenv('LOG_LEVEL', 'DEBUG')


class DevelopmentConfig(Config):
    """Development configuration with SQLite database"""
    
    DEBUG = True
    TESTING = False
    
    # SQLite Configuration for local development
    db_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'student_records.db')
    SQLALCHEMY_DATABASE_URI = f'sqlite:///{db_path}'


class ProductionConfig(Config):
    """Production configuration with PostgreSQL database"""
    
    DEBUG = False
    TESTING = False
    
    # PostgreSQL Configuration from environment variables
    db_host = os.getenv('DB_HOST', 'localhost')
    db_port = os.getenv('DB_PORT', '5432')
    db_name = os.getenv('DB_NAME', 'student_records')
    db_user = os.getenv('DB_USER', 'postgres')
    db_password = os.getenv('DB_PASSWORD', '')
    
    # Fallback to DATABASE_URL if provided
    database_url = os.getenv('DATABASE_URL')
    
    if database_url:
        SQLALCHEMY_DATABASE_URI = database_url
    else:
        SQLALCHEMY_DATABASE_URI = (
            f'postgresql://{db_user}:{db_password}@{db_host}:{db_port}/{db_name}'
        )


class TestingConfig(Config):
    """Testing configuration with in-memory SQLite database"""
    
    DEBUG = True
    TESTING = True
    
    # In-memory SQLite database for testing
    SQLALCHEMY_DATABASE_URI = 'sqlite:///:memory:'


# Configuration factory function
def get_config():
    """
    Returns the appropriate configuration object based on FLASK_ENV
    
    Returns:
        Config: Configuration class instance
    """
    env = os.getenv('FLASK_ENV', 'development').lower()
    
    if env == 'production':
        return ProductionConfig()
    elif env == 'testing':
        return TestingConfig()
    else:
        return DevelopmentConfig()
