"""
Flask Application Factory
Initializes the Flask application with database configuration and blueprint registration.
"""

from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from app.config import get_config

# Initialize SQLAlchemy
db = SQLAlchemy()

def create_app():
    config = get_config()
    app = Flask(__name__)
    app.config.from_object(config)
    
    db.init_app(app)
    
    with app.app_context():
        # Import models and routes inside context to avoid circular imports
        from app import models
        from app.routes import api_bp, main_bp
        
        db.create_all()
        
        # Register simplified blueprints
        app.register_blueprint(api_bp)
        app.register_blueprint(main_bp)
        
    return app
