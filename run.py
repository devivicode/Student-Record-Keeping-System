"""
Application Entry Point
Runs the Flask development server

Usage:
    python run.py

For production, use gunicorn:
    gunicorn -w 4 -b 0.0.0.0:5000 run:app
"""

import os
from app import create_app

# Create Flask app instance
app = create_app()


if __name__ == '__main__':
    # Development server settings
    port = int(os.getenv('FLASK_PORT', 5000))
    debug = os.getenv('FLASK_ENV', 'development') == 'development'
    
    # Run the Flask development server
    app.run(
        host='0.0.0.0',
        port=port,
        debug=debug,
        use_reloader=debug
    )
