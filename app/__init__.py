"""
Flask Application Factory
Initializes the Flask application with database configuration and blueprint registration.
"""

from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager
from app.config import get_config

# Initialize extensions
db = SQLAlchemy()
login_manager = LoginManager()
login_manager.login_view = 'main.login'
login_manager.login_message_category = 'info'

def create_app():
    config = get_config()
    app = Flask(__name__)
    app.config.from_object(config)
    
    db.init_app(app)
    login_manager.init_app(app)
    
    with app.app_context():
        # Import models inside context to avoid circular imports
        from app import models
        from app.models import User
        
        @login_manager.user_loader
        def load_user(user_id):
            return User.query.get(int(user_id))
            
        from app.routes import api_bp, main_bp
        
        db.create_all()
        
        # Register simplified blueprints
        app.register_blueprint(api_bp)
        app.register_blueprint(main_bp)
        
    return app
