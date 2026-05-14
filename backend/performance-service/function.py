"""
Sample code: Hello World with PostgreSQL and MongoDB connectivity.
"""

import json
import logging
import os
from decimal import Decimal
from postgres_service import get_postgres_version, create_tables, login_user, get_user_feedbacks, get_employees_by_manager, add_performance_review, get_all_skills, get_employee_skills, add_employee_skill, verify_employee_skill, get_employee_skills_for_manager, create_project, get_projects, get_project_required_skills, get_project_assignments, evaluate_project_criteria, assign_project, evaluate_promotion_readiness, evaluate_at_risk_status, evaluate_attrition_risk, get_all_training_activities, get_employee_training, add_employee_training, update_training_status, get_team_stats, get_team_project_status, get_skills_analytics
from mongo_service import get_mongo_version

class DecimalEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, Decimal):
            return float(obj)
        return super(DecimalEncoder, self).default(obj)

# Global monkeypatch for json.dumps to handle Decimal objects
_original_json_dumps = json.dumps
def json_dumps_with_decimal(*args, **kwargs):
    if 'cls' not in kwargs:
        kwargs['cls'] = DecimalEncoder
    return _original_json_dumps(*args, **kwargs)
json.dumps = json_dumps_with_decimal

# Configure logging for Lambda
logger = logging.getLogger()
logger.setLevel(logging.INFO)

# PostgreSQL connection string built from environment variables with sensible defaults
PG_CONFIG = (
    f"host={os.getenv('POSTGRES_HOST', '172.17.0.1')} "
    f"port={os.getenv('POSTGRES_PORT', '5432')} "
    f"user={os.getenv('POSTGRES_USER', 'postgres')} "
    f"password={os.getenv('POSTGRES_PASS', 'postgres123')} "
    f"dbname={os.getenv('POSTGRES_NAME', 'databaseaaditya')} "
    f"connect_timeout=15"
)

# MongoDB configuration loaded from environment variables.
# None when MONGO_HOST is not set (e.g. DocumentDB disabled on AWS).
_mongo_host = os.getenv("MONGO_HOST", "")
_mongo_user = os.getenv("MONGO_USER", "")
_mongo_pass = os.getenv("MONGO_PASS", "")
_is_local = os.getenv("IS_LOCAL", "false") == "true"
MONGO_CONFIG = {
    "host": _mongo_host,
    "port": int(os.getenv("MONGO_PORT", "27017")),
    "serverSelectionTimeoutMS": 5000,
    "socketTimeoutMS": 45000,
    **({"username": _mongo_user, "password": _mongo_pass, "authSource": os.getenv("MONGO_NAME", "admin")} if _mongo_user else {}),
    **({"tls": True, "tlsAllowInvalidCertificates": True, "retryWrites": False} if not _is_local else {}),
} if _mongo_host else None

def handler(event=None, context=None):
    """
    Sample code: Hello World with PostgreSQL and MongoDB connectivity.

    Args:
        event (dict, optional): The Lambda event
        context (object, optional): The Lambda context

    Returns:
        dict: A response object with statusCode, headers, and body
            - statusCode: 200 on success, 500 on error
            - headers: Content-Type set to application/json
            - body: JSON string with database versions or error message
    """
    logger.debug("Received event: %s", event)
    logger.debug("Received context: %s", context)

    try:
        # Ensure PostgreSQL schema exists before accessing the database
        create_tables(PG_CONFIG)

        logger.info(f"Event path: {event.get('path', 'NO PATH')}")
        logger.info(f"Event method: {event.get('method', 'NO METHOD')}")

        # Check if this is a login request
        if event and 'body' in event:
            try:
                body = json.loads(event['body'])
                if 'email' in body and 'password' in body:
                    role = login_user(PG_CONFIG, body['email'], body['password'])
                    if role:
                        return {
                            "statusCode": 200,
                            "headers": {"Content-Type": "application/json"},
                            "body": json.dumps({
                                "message": "Login successful",
                                "role": role,
                                "email": body['email']
                            }),
                        }
                    else:
                        return {
                            "statusCode": 401,
                            "headers": {"Content-Type": "application/json"},
                            "body": json.dumps({
                                "error": "Invalid credentials"
                            }),
                        }
            except json.JSONDecodeError:
                pass  # Not JSON, continue to version check

        # Check if this is a feedbacks request
        if event and '/api/performance-service/feedbacks' in event.get('path', ''):
            logger.info(f"Feedbacks request detected for path: {event.get('path')}")
            email = event.get('queryStringParameters', {}).get('email')
            logger.info(f"Email parameter: {email}")
            if email:
                feedbacks = get_user_feedbacks(PG_CONFIG, email)
                logger.info(f"Found {len(feedbacks)} feedbacks")
                return {
                    "statusCode": 200,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "feedbacks": feedbacks
                    }),
                }
            else:
                return {
                    "statusCode": 400,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "error": "Email parameter required"
                    }),
                }

        # Check if this is an employees request
        if event and '/api/performance-service/employees' in event.get('path', ''):
            manager_email = event.get('queryStringParameters', {}).get('manager')
            if manager_email:
                employees = get_employees_by_manager(PG_CONFIG, manager_email)
                return {
                    "statusCode": 200,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "employees": employees
                    }),
                }
            else:
                return {
                    "statusCode": 400,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "error": "Manager email parameter required"
                    }),
                }

        # Check if this is an add feedback request
        if event and event.get('path', '').endswith('/api/performance-service/add-feedback') and event.get('body'):
            try:
                body = json.loads(event['body'])
                if all(key in body for key in ['employee_id', 'reviewer_email', 'rating', 'feedback']):
                    success = add_performance_review(
                        PG_CONFIG,
                        body['employee_id'],
                        body['reviewer_email'],
                        body['rating'],
                        body['feedback']
                    )
                    if success:
                        return {
                            "statusCode": 201,
                            "headers": {"Content-Type": "application/json"},
                            "body": json.dumps({
                                "message": "Feedback added successfully"
                            }),
                        }
                    else:
                        return {
                            "statusCode": 400,
                            "headers": {"Content-Type": "application/json"},
                            "body": json.dumps({
                                "error": "Failed to add feedback"
                            }),
                        }
                else:
                    return {
                        "statusCode": 400,
                        "headers": {"Content-Type": "application/json"},
                        "body": json.dumps({
                            "error": "Missing required fields: employee_id, reviewer_email, rating, feedback"
                        }),
                    }
            except json.JSONDecodeError:
                return {
                    "statusCode": 400,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "error": "Invalid JSON"
                    }),
                }

        # Check if this is a get skills request
        if event and event.get('path', '') == '/api/performance-service/skills' and event.get('method') == 'GET':
            skills = get_all_skills(PG_CONFIG)
            return {
                "statusCode": 200,
                "headers": {"Content-Type": "application/json"},
                "body": json.dumps({
                    "skills": skills
                }),
            }

        # Check if this is an employee skills request
        if event and event.get('path', '') == '/api/performance-service/employee-skills' and event.get('method') == 'GET':
            email = event.get('queryStringParameters', {}).get('email')
            if email:
                employee_skills = get_employee_skills(PG_CONFIG, email)
                return {
                    "statusCode": 200,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "employee_skills": employee_skills
                    }),
                }
            else:
                return {
                    "statusCode": 400,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "error": "Email parameter required"
                    }),
                }

        # Check if this is an add skill request
        if event and event.get('path', '') == '/api/performance-service/add-skill' and event.get('body'):
            try:
                body = json.loads(event['body'])
                if all(key in body for key in ['employee_email', 'skill_id', 'proficiency_level']):
                    success = add_employee_skill(
                        PG_CONFIG,
                        body['employee_email'],
                        body['skill_id'],
                        body['proficiency_level'],
                        body.get('years_of_experience', 0)
                    )
                    if success:
                        return {
                            "statusCode": 201,
                            "headers": {"Content-Type": "application/json"},
                            "body": json.dumps({
                                "message": "Skill added successfully"
                            }),
                        }
                    else:
                        return {
                            "statusCode": 400,
                            "headers": {"Content-Type": "application/json"},
                            "body": json.dumps({
                                "error": "Failed to add skill"
                            }),
                        }
                else:
                    return {
                        "statusCode": 400,
                        "headers": {"Content-Type": "application/json"},
                        "body": json.dumps({
                            "error": "Missing required fields: employee_email, skill_id, proficiency_level"
                        }),
                    }
            except json.JSONDecodeError:
                return {
                    "statusCode": 400,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "error": "Invalid JSON"
                    }),
                }

        # Check if this is a verify skill request
        if event and event.get('path', '') == '/api/performance-service/verify-skill' and event.get('body'):
            try:
                body = json.loads(event['body'])
                if all(key in body for key in ['skill_id', 'verifier_email']):
                    success = verify_employee_skill(
                        PG_CONFIG,
                        body['skill_id'],
                        body['verifier_email']
                    )
                    if success:
                        return {
                            "statusCode": 200,
                            "headers": {"Content-Type": "application/json"},
                            "body": json.dumps({
                                "message": "Skill verified successfully"
                            }),
                        }
                    else:
                        return {
                            "statusCode": 400,
                            "headers": {"Content-Type": "application/json"},
                            "body": json.dumps({
                                "error": "Failed to verify skill"
                            }),
                        }
                else:
                    return {
                        "statusCode": 400,
                        "headers": {"Content-Type": "application/json"},
                        "body": json.dumps({
                            "error": "Missing required fields: skill_id, verifier_email"
                        }),
                    }
            except json.JSONDecodeError:
                return {
                    "statusCode": 400,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "error": "Invalid JSON"
                    }),
                }

        # Check if this is a pending skills for manager request
        if event and event.get('path', '') == '/api/performance-service/pending-skills' and event.get('method') == 'GET':
            manager_email = event.get('queryStringParameters', {}).get('manager')
            if manager_email:
                pending_skills = get_employee_skills_for_manager(PG_CONFIG, manager_email)
                return {
                    "statusCode": 200,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "pending_skills": pending_skills
                    }),
                }
            else:
                return {
                    "statusCode": 400,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "error": "Manager email parameter required"
                    }),
                }

        # Check if this is a create project request
        if event and event.get('path', '') == '/api/performance-service/projects' and event.get('method') == 'POST' and event.get('body'):
            try:
                body = json.loads(event['body'])
                if 'project_name' in body and 'manager_email' in body:
                    project = create_project(
                        PG_CONFIG,
                        body['project_name'],
                        body.get('description'),
                        body.get('start_date'),
                        body.get('end_date'),
                        body.get('manager_email'),
                        body.get('project_status', 'Planning'),
                        body.get('success_score'),
                        body.get('required_skills')
                    )
                    if project:
                        return {
                            "statusCode": 201,
                            "headers": {"Content-Type": "application/json"},
                            "body": json.dumps({
                                "message": "Project created successfully",
                                "project": project
                            }),
                        }
                    else:
                        return {
                            "statusCode": 400,
                            "headers": {"Content-Type": "application/json"},
                            "body": json.dumps({
                                "error": "Unable to create project"
                            }),
                        }
                else:
                    return {
                        "statusCode": 400,
                        "headers": {"Content-Type": "application/json"},
                        "body": json.dumps({
                            "error": "Missing required fields: project_name, manager_email"
                        }),
                    }
            except json.JSONDecodeError:
                return {
                    "statusCode": 400,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "error": "Invalid JSON"
                    }),
                }

        # Check if this is a projects request
        if event and event.get('path', '') == '/api/performance-service/projects' and event.get('method') == 'GET':
            manager_email = event.get('queryStringParameters', {}).get('manager')
            projects = get_projects(PG_CONFIG, manager_email) if manager_email else get_projects(PG_CONFIG)
            return {
                "statusCode": 200,
                "headers": {"Content-Type": "application/json"},
                "body": json.dumps({
                    "projects": projects
                }),
            }

        # Check if this is a project required skills request
        if event and event.get('path', '') == '/api/performance-service/project-required-skills' and event.get('method') == 'GET':
            project_id = event.get('queryStringParameters', {}).get('project_id')
            if project_id:
                required_skills = get_project_required_skills(PG_CONFIG, int(project_id))
                return {
                    "statusCode": 200,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "required_skills": required_skills
                    }),
                }
            else:
                return {
                    "statusCode": 400,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "error": "Project ID required"
                    }),
                }

        # Check if this is a project assignments request
        if event and '/api/performance-service/project-assignments' in event.get('path', '') and event.get('method') == 'GET':
            project_id = event.get('queryStringParameters', {}).get('project_id')
            employee_email = event.get('queryStringParameters', {}).get('email')
            assignments = get_project_assignments(PG_CONFIG, int(project_id) if project_id else None, employee_email if employee_email else None)
            return {
                "statusCode": 200,
                "headers": {"Content-Type": "application/json"},
                "body": json.dumps({
                    "assignments": assignments
                }),
            }

        # Check if this is a project criteria evaluation request
        if event and '/api/performance-service/project-criteria' in event.get('path', '') and event.get('method') == 'GET':
            project_id = event.get('queryStringParameters', {}).get('project_id')
            employee_email = event.get('queryStringParameters', {}).get('email')
            if project_id and employee_email:
                evaluation = evaluate_project_criteria(PG_CONFIG, employee_email, int(project_id))
                return {
                    "statusCode": 200,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "evaluation": evaluation
                    }),
                }
            else:
                return {
                    "statusCode": 400,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "error": "Project ID and email parameters required"
                    }),
                }

        # Check if this is an assign project request
        if event and event.get('path', '').endswith('/api/performance-service/assign-project') and event.get('body'):
            try:
                body = json.loads(event['body'])
                if all(key in body for key in ['employee_email', 'project_id', 'role_in_project']):
                    result = assign_project(
                        PG_CONFIG,
                        body['employee_email'],
                        int(body['project_id']),
                        body['role_in_project'],
                        body.get('contribution_rating')
                    )
                    if result:
                        return {
                            "statusCode": 201,
                            "headers": {"Content-Type": "application/json"},
                            "body": json.dumps({
                                "message": "Project assigned successfully",
                                "assignment": result
                            }),
                        }
                    else:
                        return {
                            "statusCode": 400,
                            "headers": {"Content-Type": "application/json"},
                            "body": json.dumps({
                                "error": "Failed to assign project"
                            }),
                        }
                else:
                    return {
                        "statusCode": 400,
                        "headers": {"Content-Type": "application/json"},
                        "body": json.dumps({
                            "error": "Missing required fields: employee_email, project_id, role_in_project"
                        }),
                    }
            except json.JSONDecodeError:
                return {
                    "statusCode": 400,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "error": "Invalid JSON"
                    }),
                }

        # Add endpoint for promotion readiness
        if event and event.get('path', '') == '/api/performance-service/promotion-ready':
            employees = evaluate_promotion_readiness(PG_CONFIG)
            return {
                "statusCode": 200,
                "headers": {"Content-Type": "application/json"},
                "body": json.dumps({"employees": employees}),
            }

        # Add endpoint for team performance stats
        if event and event.get('path', '') == '/api/performance-service/team-stats':
            manager_email = event.get('queryStringParameters', {}).get('manager')
            if not manager_email:
                return {
                    "statusCode": 400,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({"error": "Manager email is required"}),
                }
            stats = get_team_stats(PG_CONFIG, manager_email)
            return {
                "statusCode": 200,
                "headers": {"Content-Type": "application/json"},
                "body": json.dumps({"stats": stats}),
            }

        # Add endpoint for team project status
        if event and event.get('path', '') == '/api/performance-service/team-project-status':
            manager_email = event.get('queryStringParameters', {}).get('manager')
            if not manager_email:
                return {
                    "statusCode": 400,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({"error": "Manager email is required"}),
                }
            status = get_team_project_status(PG_CONFIG, manager_email)
            return {
                "statusCode": 200,
                "headers": {"Content-Type": "application/json"},
                "body": json.dumps({"project_status": status}),
            }

        # Add endpoint for skills analytics
        if event and event.get('path', '') == '/api/performance-service/skills-analytics':
            manager_email = event.get('queryStringParameters', {}).get('manager')
            analytics = get_skills_analytics(PG_CONFIG, manager_email)
            return {
                "statusCode": 200,
                "headers": {"Content-Type": "application/json"},
                "body": json.dumps({"analytics": analytics}),
            }


        # Add endpoint for at-risk status
        if event and '/api/performance-service/at-risk' in event.get('path', ''):
            employees = evaluate_at_risk_status(PG_CONFIG)
            return {
                "statusCode": 200,
                "headers": {"Content-Type": "application/json"},
                "body": json.dumps({"employees": employees}),
            }

        # Add endpoint for attrition risk
        if event and '/api/performance-service/attrition-risk' in event.get('path', ''):
            employees = evaluate_attrition_risk(PG_CONFIG)
            return {
                "statusCode": 200,
                "headers": {"Content-Type": "application/json"},
                "body": json.dumps({"employees": employees}),
            }

        # Check if this is a training activities list request
        if event and '/api/performance-service/training-activities' in event.get('path', '') and event.get('method') == 'GET':
            activities = get_all_training_activities(PG_CONFIG)
            return {
                "statusCode": 200,
                "headers": {"Content-Type": "application/json"},
                "body": json.dumps({
                    "activities": activities
                }),
            }

        # Check if this is an employee training request
        if event and '/api/performance-service/employee-training' in event.get('path', '') and event.get('method') == 'GET':
            email = event.get('queryStringParameters', {}).get('email')
            if email:
                employee_training = get_employee_training(PG_CONFIG, email)
                return {
                    "statusCode": 200,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "employee_training": employee_training
                    }),
                }
            else:
                return {
                    "statusCode": 400,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "error": "Email parameter required"
                    }),
                }

        # Check if this is an add training request
        if event and event.get('path', '').endswith('/api/performance-service/add-training') and event.get('body'):
            try:
                body = json.loads(event['body'])
                if all(key in body for key in ['employee_email', 'training_activity_id']):
                    success = add_employee_training(
                        PG_CONFIG,
                        body['employee_email'],
                        body['training_activity_id'],
                        body.get('notes')
                    )
                    if success:
                        return {
                            "statusCode": 201,
                            "headers": {"Content-Type": "application/json"},
                            "body": json.dumps({
                                "message": "Training activity added successfully"
                            }),
                        }
                    else:
                        return {
                            "statusCode": 400,
                            "headers": {"Content-Type": "application/json"},
                            "body": json.dumps({
                                "error": "Failed to add training activity"
                            }),
                        }
                else:
                    return {
                        "statusCode": 400,
                        "headers": {"Content-Type": "application/json"},
                        "body": json.dumps({
                            "error": "Missing required fields: employee_email, training_activity_id"
                        }),
                    }
            except json.JSONDecodeError:
                return {
                    "statusCode": 400,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "error": "Invalid JSON"
                    }),
                }

        # Check if this is an update training status request
        if event and event.get('path', '').endswith('/api/performance-service/update-training-status') and event.get('body'):
            try:
                body = json.loads(event['body'])
                if all(key in body for key in ['training_id', 'status']):
                    success = update_training_status(
                        PG_CONFIG,
                        body['training_id'],
                        body['status'],
                        body.get('completion_date'),
                        body.get('notes')
                    )
                    if success:
                        return {
                            "statusCode": 200,
                            "headers": {"Content-Type": "application/json"},
                            "body": json.dumps({
                                "message": "Training status updated successfully"
                            }),
                        }
                    else:
                        return {
                            "statusCode": 400,
                            "headers": {"Content-Type": "application/json"},
                            "body": json.dumps({
                                "error": "Failed to update training status"
                            }),
                        }
                else:
                    return {
                        "statusCode": 400,
                        "headers": {"Content-Type": "application/json"},
                        "body": json.dumps({
                            "error": "Missing required fields: training_id, status"
                        }),
                    }
            except json.JSONDecodeError:
                return {
                    "statusCode": 400,
                    "headers": {"Content-Type": "application/json"},
                    "body": json.dumps({
                        "error": "Invalid JSON"
                    }),
                }

        # Debug: return path for any /api/ request that wasn't matched above
        if event and event.get('path', '').startswith('/api/'):
            return {
                "statusCode": 200,
                "headers": {"Content-Type": "application/json"},
                "body": json.dumps({"debug": f"Path received: {event.get('path', '')}"}),
            }

        # Retrieve versions from both databases
        pg_version = get_postgres_version(PG_CONFIG)
        mongo_version = get_mongo_version(MONGO_CONFIG) if MONGO_CONFIG else None

        # Log retrieved versions for debugging
        logger.info("PostgreSQL Version: %s", pg_version)
        logger.info("MongoDB Version: %s", mongo_version)
        logger.info(f"UNMATCHED PATH: {event.get('path', '')}, METHOD: {event.get('method', '')}")

        # Return successful response with database versions
        path_info = event.get('path', 'NO PATH')
        return {
            "statusCode": 200,
            "headers": {"Content-Type": "application/json"},
            "body": json.dumps({
                "message": "Hello, World!",
                "received_path": path_info,
                "postgres": pg_version,
                "mongodb": mongo_version,
            }),
        }
    except Exception as e:

        # Return error response on any exception
        logger.error("Handler error: %s", str(e))
        return {
            "statusCode": 500,
            "headers": {"Content-Type": "application/json"},
            "body": json.dumps({
                "error": "Failed to retrieve database versions",
                "message": str(e),
            }),
        }

# Main entry point for local testing
if __name__ == "__main__":
    # Test version endpoint
    print("Version endpoint:")
    print(handler())
    print("\nLogin test:")
    # Test login
    login_event = {
        'body': json.dumps({
            'email': 'john.doe@example.com',
            'password': 'password123'
        })
    }
    print(handler(login_event))
