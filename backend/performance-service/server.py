"""
Local development server for testing the performance service API.

This runs the Lambda handler as a simple HTTP server for local testing
and integrates with the frontend.
"""

import json
import logging
from http.server import HTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse
import sys
import os

# Add parent directory to path to import function and services
sys.path.insert(0, os.path.dirname(__file__))

from function import handler

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class APIHandler(BaseHTTPRequestHandler):
    """HTTP request handler for the API"""

    def do_POST(self):
        """Handle POST requests"""
        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length).decode('utf-8')

        # Create Lambda-like event object
        event = {
            'body': body,
            'path': self.path,
            'method': 'POST',
            'headers': dict(self.headers),
        }

        try:
            # Call the Lambda handler
            response = handler(event)

            # Send response
            self.send_response(response['statusCode'])
            for header, value in response.get('headers', {}).items():
                self.send_header(header, value)
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            self.wfile.write(response['body'].encode('utf-8'))

            logger.info(f"Response: {response['statusCode']}")
        except Exception as e:
            logger.error(f"Error: {str(e)}")
            self.send_response(500)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            response_body = json.dumps({
                'error': 'Internal Server Error',
                'message': str(e)
            })
            self.wfile.write(response_body.encode('utf-8'))

    def do_OPTIONS(self):
        """Handle CORS preflight requests"""
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_GET(self):
        """Handle GET requests (for version endpoint and feedbacks)"""
        # Parse query parameters
        from urllib.parse import urlparse, parse_qs
        parsed_url = urlparse(self.path)
        query_params = parse_qs(parsed_url.query)
        
        event = {
            'path': parsed_url.path,
            'method': 'GET',
            'queryStringParameters': {k: v[0] if v else '' for k, v in query_params.items()},
            'headers': dict(self.headers),
        }

        try:
            response = handler(event)
            self.send_response(response['statusCode'])
            for header, value in response.get('headers', {}).items():
                self.send_header(header, value)
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            self.wfile.write(response['body'].encode('utf-8'))

            logger.info(f"Response: {response['statusCode']}")
        except Exception as e:
            logger.error(f"Error: {str(e)}")
            self.send_response(500)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            response_body = json.dumps({
                'error': 'Internal Server Error',
                'message': str(e)
            })
            self.wfile.write(response_body.encode('utf-8'))

    def log_message(self, format, *args):
        """Override logging to use our logger"""
        logger.info(format % args)


if __name__ == '__main__':
    PORT = 5002
    SERVER = HTTPServer(('localhost', PORT), APIHandler)
    logger.info(f"Starting API server on http://localhost:{PORT}")
    logger.info("Press Ctrl+C to stop")
    try:
        SERVER.serve_forever()
    except KeyboardInterrupt:
        logger.info("Shutting down...")
        SERVER.shutdown()
