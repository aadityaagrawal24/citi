"""
PostgreSQL database configuration and connection management.

This module handles PostgreSQL connection pooling using module-level variables
to reuse connections across Lambda invocations, improving performance and reducing
cold start time.
"""

from psycopg import connect
from psycopg.rows import dict_row

# Module-level PostgreSQL connection for connection pooling across Lambda invocations
# Persists between invocations within the same Lambda container
PG_CONN = None

def get_postgres_version(config):
    """
    Retrieves the PostgreSQL version using connection pooling with psycopg3.

    Reuses the module-level PG_CONN across invocations for better performance.
    Executes "SELECT version();" query to retrieve the version string.
    On connection failure or query error, resets the connection to None and raises the error.

    Connection pooling strategy:
    - First invocation: Creates a new connection and stores it in PG_CONN
    - Subsequent invocations: Reuses the existing connection if still open
    - On error: Resets PG_CONN to None to force reconnection on next invocation

    Returns:
        str: The PostgreSQL version string, or "unknown" if retrieval fails

    Raises:
        Exception: If connection or query fails
    """
    global PG_CONN
    try:
        # Create connection if not already pooled or if connection is closed
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        # Execute version query and extract result using psycopg3 API
        with PG_CONN.cursor() as cur:
            cur.execute("SELECT version();")
            result = cur.fetchone()
            return result[0] if result else "unknown"
    except Exception as e:
        # Connection or query failed - reset connection and log error
        print("PostgreSQL error: %s", str(e))
        PG_CONN = None
        raise


SEEDED = False

def truncate_tables(config):
    """
    Truncates all tables to clear existing data and resets identity sequences.
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            cur.execute("""
            TRUNCATE TABLE 
                employee_training, 
                training_activities, 
                project_required_skills, 
                project_assignments, 
                projects, 
                employee_skills, 
                skills, 
                performance_reviews, 
                users, 
                roles, 
                employees 
            RESTART IDENTITY CASCADE;
            """)
    except Exception as e:
        print("PostgreSQL truncate_tables error: %s", str(e))
        PG_CONN = None
        raise


def create_tables(config):
    """
    Creates required PostgreSQL tables and seeds dummy data.
    """
    global PG_CONN, SEEDED
    if SEEDED:
        return
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            # Drop tables to ensure schema matches latest code
            cur.execute("""
            DROP TABLE IF EXISTS 
                employee_training, 
                training_activities, 
                project_required_skills, 
                project_assignments, 
                projects, 
                employee_skills, 
                skills, 
                performance_reviews, 
                users, 
                roles, 
                employees 
            CASCADE;
            """)

            cur.execute("""
            CREATE TABLE employees (
                id SERIAL PRIMARY KEY,
                first_name VARCHAR(100) NOT NULL,
                last_name VARCHAR(100),
                email VARCHAR(150) UNIQUE NOT NULL,
                phone VARCHAR(20),
                designation VARCHAR(100),
                manager_id INT REFERENCES employees(id),
                joining_date DATE,
                employment_status VARCHAR(50) DEFAULT 'Active',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            """)
            cur.execute("""
            CREATE TABLE roles (
                id SERIAL PRIMARY KEY,
                role_name VARCHAR(50) UNIQUE NOT NULL
            );
            """)
            cur.execute("""
            CREATE TABLE users (
                id SERIAL PRIMARY KEY,
                employee_id INT REFERENCES employees(id),
                role_id INT REFERENCES roles(id),
                email VARCHAR(150) UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                is_active BOOLEAN DEFAULT TRUE
            );
            """)
            cur.execute("""
            CREATE TABLE performance_reviews (
                id SERIAL PRIMARY KEY,
                employee_id INT REFERENCES employees(id) ON DELETE CASCADE,
                reviewer_id INT REFERENCES employees(id),
                rating DECIMAL(2,1) CHECK (rating BETWEEN 1 AND 5),
                feedback TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            """)
            cur.execute("""
            CREATE TABLE skills (
                id SERIAL PRIMARY KEY,
                skill_name VARCHAR(100) UNIQUE NOT NULL,
                category VARCHAR(50),
                description TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            """)
            # Migration: Add description column if it doesn't exist
            cur.execute("""
            ALTER TABLE skills ADD COLUMN IF NOT EXISTS description TEXT;
            """)
            cur.execute("""
            CREATE TABLE employee_skills (
                id SERIAL PRIMARY KEY,
                employee_id INT REFERENCES employees(id) ON DELETE CASCADE,
                skill_id INT REFERENCES skills(id) ON DELETE CASCADE,
                proficiency_level INT CHECK (proficiency_level BETWEEN 1 AND 5),
                years_of_experience DECIMAL(4,1),
                verification_status VARCHAR(20) DEFAULT 'Pending',
                added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                verified_at TIMESTAMP,
                verifier_id INT REFERENCES employees(id),
                UNIQUE(employee_id, skill_id)
            );
            """)
            cur.execute("""
            CREATE TABLE projects (
                id SERIAL PRIMARY KEY,
                project_name VARCHAR(200) UNIQUE NOT NULL,
                description TEXT,
                manager_id INT REFERENCES employees(id),
                start_date DATE,
                end_date DATE,
                project_status VARCHAR(50),
                success_score DECIMAL(5,2)
            );
            """)
            cur.execute("""
            CREATE TABLE project_assignments (
                id SERIAL PRIMARY KEY,
                project_id INT REFERENCES projects(id) ON DELETE CASCADE,
                employee_id INT REFERENCES employees(id) ON DELETE CASCADE,
                role_in_project VARCHAR(100),
                assigned_date DATE DEFAULT CURRENT_DATE,
                contribution_rating DECIMAL(2,1),
                UNIQUE(project_id, employee_id)
            );
            """)
            cur.execute("""
            CREATE TABLE project_required_skills (
                id SERIAL PRIMARY KEY,
                project_id INT REFERENCES projects(id) ON DELETE CASCADE,
                skill_id INT REFERENCES skills(id) ON DELETE CASCADE,
                required_level INT CHECK (required_level BETWEEN 1 AND 5),
                UNIQUE(project_id, skill_id)
            );
            """)
            cur.execute("""
            CREATE TABLE training_activities (
                id SERIAL PRIMARY KEY,
                activity_name VARCHAR(200) UNIQUE NOT NULL,
                description TEXT,
                category VARCHAR(50),
                duration_hours DECIMAL(4,1),
                provider VARCHAR(100),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            """)
            cur.execute("""
            CREATE TABLE employee_training (
                id SERIAL PRIMARY KEY,
                employee_id INT REFERENCES employees(id) ON DELETE CASCADE,
                training_activity_id INT REFERENCES training_activities(id) ON DELETE CASCADE,
                status VARCHAR(20) DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Completed', 'Cancelled')),
                assigned_date DATE DEFAULT CURRENT_DATE,
                completion_date DATE,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(employee_id, training_activity_id)
            );
            """)
            # Seed new dummy data
            # No need to call truncate_tables(config) as we just dropped/recreated

            # 1. Seed Roles
            cur.execute("""
            INSERT INTO roles (role_name) VALUES 
            ('employee'), ('manager'), ('senior manager'), ('hr'), ('admin');
            """)

            # 2. Seed Skills & Training Activities (required for other seeds)
            cur.execute("""
            INSERT INTO skills (skill_name, category, description) VALUES
            ('React', 'Frontend', 'JavaScript library for building user interfaces'),
            ('TypeScript', 'Programming', 'Typed superset of JavaScript'),
            ('Python', 'Programming', 'High-level programming language'),
            ('PostgreSQL', 'Database', 'Advanced open source relational database'),
            ('UI/UX Design', 'Design', 'User interface and user experience design'),
            ('Data Analysis', 'Analytics', 'Analysis of data to find insights');
            """)

            cur.execute("""
            INSERT INTO training_activities (activity_name, description, category, duration_hours, provider) VALUES
            ('React Advanced Patterns', 'Learn advanced React patterns including hooks, context, and performance optimization', 'Technical', 16.0, 'Internal'),
            ('Leadership Fundamentals', 'Essential leadership skills for team management and development', 'Soft Skills', 12.0, 'External'),
            ('Data Analysis with Python', 'Comprehensive course on data analysis using Python and pandas', 'Technical', 24.0, 'Coursera'),
            ('Communication Skills Workshop', 'Improve verbal and written communication in professional settings', 'Soft Skills', 8.0, 'Internal'),
            ('Agile Project Management', 'Learn agile methodologies and project management best practices', 'Management', 20.0, 'Scrum Alliance'),
            ('Cybersecurity Awareness', 'Understanding cybersecurity threats and best practices', 'Security', 6.0, 'Internal');
            """)

            # 3. Seed Employees & Users
            # Hierarchy:
            # admin@citi.com (Admin)
            # hr@citi.com (HR)
            # sm@citi.com (Senior Manager)
            # m1@citi.com, m2@citi.com (Managers, report to SM)
            # e1-e5 (Employees, report to M1)
            # e6-e10 (Employees, report to M2)

            # Insert SM, Admin, HR first
            cur.execute("INSERT INTO employees (first_name, last_name, email, designation) VALUES ('Senior', 'Manager', 'sm@citi.com', 'Senior Manager') RETURNING id;")
            sm_id = cur.fetchone()[0]
            cur.execute("INSERT INTO employees (first_name, last_name, email, designation) VALUES ('Admin', 'User', 'admin@citi.com', 'System Admin') RETURNING id;")
            admin_id = cur.fetchone()[0]
            cur.execute("INSERT INTO employees (first_name, last_name, email, designation) VALUES ('HR', 'User', 'hr@citi.com', 'HR Lead') RETURNING id;")
            hr_id = cur.fetchone()[0]

            # Insert Managers
            cur.execute("INSERT INTO employees (first_name, last_name, email, designation, manager_id) VALUES ('Manager', 'One', 'm1@citi.com', 'Engineering Manager', %s) RETURNING id;", (sm_id,))
            m1_id = cur.fetchone()[0]
            cur.execute("INSERT INTO employees (first_name, last_name, email, designation, manager_id) VALUES ('Manager', 'Two', 'm2@citi.com', 'Engineering Manager', %s) RETURNING id;", (sm_id,))
            m2_id = cur.fetchone()[0]

            # Insert Employees
            employee_ids = []
            for i in range(1, 6):
                cur.execute("INSERT INTO employees (first_name, last_name, email, designation, manager_id) VALUES (%s, %s, %s, %s, %s) RETURNING id;", 
                           (f'Employee', f'{i}', f'e{i}@citi.com', 'Software Engineer', m1_id))
                employee_ids.append(cur.fetchone()[0])
            for i in range(6, 11):
                cur.execute("INSERT INTO employees (first_name, last_name, email, designation, manager_id) VALUES (%s, %s, %s, %s, %s) RETURNING id;", 
                           (f'Employee', f'{i}', f'e{i}@citi.com', 'Software Engineer', m2_id))
                employee_ids.append(cur.fetchone()[0])

            # Insert Users
            password = 'pass'
            users_data = [
                ('admin@citi.com', admin_id, 'admin'),
                ('hr@citi.com', hr_id, 'hr'),
                ('sm@citi.com', sm_id, 'senior manager'),
                ('m1@citi.com', m1_id, 'manager'),
                ('m2@citi.com', m2_id, 'manager'),
            ]
            for i in range(1, 11):
                users_data.append((f'e{i}@citi.com', employee_ids[i-1], 'employee'))

            for email, emp_id, role_name in users_data:
                cur.execute("""
                INSERT INTO users (employee_id, role_id, email, password_hash) 
                VALUES (%s, (SELECT id FROM roles WHERE role_name = %s), %s, %s);
                """, (emp_id, role_name, email, password))

            # 4. Seed Feedbacks (1-2 per employee)
            for emp_id in employee_ids:
                # Feedback from M1 or M2
                manager_id = m1_id if emp_id in employee_ids[:5] else m2_id
                cur.execute("""
                INSERT INTO performance_reviews (employee_id, reviewer_id, rating, feedback) 
                VALUES (%s, %s, %s, %s);
                """, (emp_id, manager_id, 4.0, "Great work on the recent sprints! Keep it up."))
                
                # Optional second feedback
                if emp_id % 2 == 0:
                    cur.execute("""
                    INSERT INTO performance_reviews (employee_id, reviewer_id, rating, feedback) 
                    VALUES (%s, %s, %s, %s);
                    """, (emp_id, sm_id, 4.5, "Strong technical skills and good team collaboration."))

            # 5. Seed Skills
            cur.execute("SELECT id FROM skills LIMIT 3;")
            skill_ids = [r[0] for r in cur.fetchall()]
            for emp_id in employee_ids:
                for s_id in skill_ids:
                    cur.execute("""
                    INSERT INTO employee_skills (employee_id, skill_id, proficiency_level, years_of_experience, verification_status) 
                    VALUES (%s, %s, %s, %s, 'Verified');
                    """, (emp_id, s_id, 3, 2.0))

            # 6. Seed Projects
            cur.execute("""
            INSERT INTO projects (project_name, description, manager_id, start_date, end_date, project_status, success_score) VALUES
            ('Employee Portal Modernization', 'Redesign the employee portal for better performance and UX.', %s, '2026-06-01', '2026-12-01', 'Planning', 0.00),
            ('Internal Analytics Dashboard', 'Build analytics tools for internal HR and operations reporting.', %s, '2026-05-15', '2026-11-15', 'Active', 0.00);
            """, (m1_id, m2_id))

            cur.execute("SELECT id FROM projects WHERE project_name = 'Employee Portal Modernization';")
            p1_id = cur.fetchone()[0]
            cur.execute("SELECT id FROM projects WHERE project_name = 'Internal Analytics Dashboard';")
            p2_id = cur.fetchone()[0]

            # Project Skills
            cur.execute("SELECT id FROM skills WHERE skill_name IN ('React', 'TypeScript', 'UI/UX Design');")
            p1_skills = [r[0] for r in cur.fetchall()]
            for s_id in p1_skills:
                cur.execute("INSERT INTO project_required_skills (project_id, skill_id, required_level) VALUES (%s, %s, 3);", (p1_id, s_id))

            # Project Assignments
            for emp_id in employee_ids[:3]:
                cur.execute("INSERT INTO project_assignments (project_id, employee_id, role_in_project) VALUES (%s, %s, 'Developer');", (p1_id, emp_id))

            # 7. Seed Training
            cur.execute("SELECT id FROM training_activities LIMIT 2;")
            training_ids = [r[0] for r in cur.fetchall()]
            for emp_id in employee_ids:
                for t_id in training_ids:
                    cur.execute("""
                    INSERT INTO employee_training (employee_id, training_activity_id, status) 
                    VALUES (%s, %s, 'Completed');
                    """, (emp_id, t_id))
            
            SEEDED = True
        PG_CONN.commit()
    except Exception as e:
        print("PostgreSQL create_tables error: %s", str(e))
        PG_CONN = None
        raise

def login_user(config, email, password):
    """
    Authenticates a user and returns their role if successful.

    Args:
        config: PostgreSQL connection config
        email: User email
        password: Plain text password (for demo)

    Returns:
        str: Role name if login successful, None otherwise
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            cur.execute("""
            SELECT r.role_name 
            FROM users u 
            JOIN roles r ON u.role_id = r.id 
            WHERE u.email = %s AND u.password_hash = %s AND u.is_active = TRUE
            """, (email, password))
            result = cur.fetchone()
            return result[0] if result else None
    except Exception as e:
        print("PostgreSQL login error: %s", str(e))
        PG_CONN = None
        raise

def get_user_feedbacks(config, email):
    """
    Gets all performance reviews for a user.

    Args:
        config: PostgreSQL connection config
        email: User email

    Returns:
        list: List of feedback dictionaries
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            cur.execute("""
            SELECT pr.rating, pr.feedback, pr.created_at, 
                   r.first_name || ' ' || r.last_name as reviewer_name
            FROM performance_reviews pr
            JOIN employees e ON pr.employee_id = e.id
            JOIN employees r ON pr.reviewer_id = r.id
            JOIN users u ON e.id = u.employee_id
            WHERE u.email = %s
            ORDER BY pr.created_at DESC
            """, (email,))
            results = cur.fetchall()
            feedbacks = []
            for row in results:
                feedbacks.append({
                    'rating': float(row[0]) if row[0] is not None else None,
                    'feedback': row[1],
                    'created_at': row[2].isoformat() if row[2] else None,
                    'reviewer_name': row[3]
                })
            return feedbacks
    except Exception as e:
        print("PostgreSQL get_feedbacks error: %s", str(e))
        PG_CONN = None
        raise

def get_employees_by_manager(config, manager_email):
    """
    Gets all employees who report to the manager with the given email.

    Args:
        config: PostgreSQL connection config
        manager_email: Manager's email

    Returns:
        list: List of employee dictionaries
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            # Get manager info and role
            cur.execute("""
            SELECT e.id, r.role_name
            FROM employees e
            JOIN users u ON e.id = u.employee_id
            JOIN roles r ON u.role_id = r.id
            WHERE u.email = %s
            """, (manager_email,))
            manager_info = cur.fetchone()
            
            if not manager_info:
                return []
            
            manager_id, role = manager_info

            if role in ['hr', 'admin']:
                # HR and Admin can see everyone
                cur.execute("""
                SELECT e.id, e.first_name, e.last_name, e.email, e.designation
                FROM employees e
                ORDER BY e.first_name
                """)
            else:
                # Use recursive CTE to get everyone in the hierarchy
                cur.execute("""
                WITH RECURSIVE hierarchy AS (
                    SELECT id, first_name, last_name, email, designation, manager_id
                    FROM employees
                    WHERE id = %s
                    UNION ALL
                    SELECT e.id, e.first_name, e.last_name, e.email, e.designation, e.manager_id
                    FROM employees e
                    JOIN hierarchy h ON e.manager_id = h.id
                )
                SELECT id, first_name, last_name, email, designation
                FROM hierarchy
                WHERE id != %s -- Exclude the manager themselves
                ORDER BY first_name
                """, (manager_id, manager_id))
            
            results = cur.fetchall()
            employees = []
            for row in results:
                employees.append({
                    'id': row[0],
                    'first_name': row[1],
                    'last_name': row[2],
                    'email': row[3],
                    'designation': row[4],
                    'full_name': f"{row[1]} {row[2]}"
                })
            return employees
    except Exception as e:
        print("PostgreSQL get_employees_by_manager error: %s", str(e))
        PG_CONN = None
        raise


def get_all_skills(config):
    """
    Gets all available skills from the database.

    Args:
        config: PostgreSQL connection config

    Returns:
        list: List of skill dictionaries
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            cur.execute("""
            SELECT id, skill_name, category
            FROM skills
            ORDER BY category, skill_name
            """)
            
            results = cur.fetchall()
            skills = []
            for row in results:
                skills.append({
                    'id': row[0],
                    'skill_name': row[1],
                    'category': row[2]
                })
            return skills
    except Exception as e:
        print("PostgreSQL get_all_skills error: %s", str(e))
        PG_CONN = None
        raise


def get_employee_skills(config, employee_email):
    """
    Gets all skills for a specific employee.

    Args:
        config: PostgreSQL connection config
        employee_email: Employee's email

    Returns:
        list: List of employee skill dictionaries
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            cur.execute("""
            SELECT es.id, s.skill_name, s.category, es.proficiency_level, 
                   es.years_of_experience, es.verification_status, es.added_at,
                   v.first_name as verifier_first, v.last_name as verifier_last
            FROM employee_skills es
            JOIN skills s ON es.skill_id = s.id
            JOIN employees e ON es.employee_id = e.id
            LEFT JOIN employees v ON es.verifier_id = v.id
            WHERE e.email = %s
            ORDER BY es.added_at DESC
            """, (employee_email,))
            
            results = cur.fetchall()
            employee_skills = []
            for row in results:
                employee_skills.append({
                    'id': row[0],
                    'skill_name': row[1],
                    'category': row[2],
                    'proficiency_level': row[3],
                    'years_of_experience': float(row[4]) if row[4] is not None else None,
                    'verification_status': row[5],
                    'added_at': row[6].isoformat() if row[6] else None,
                    'verifier_name': f"{row[7]} {row[8]}" if row[7] and row[8] else None
                })
            return employee_skills
    except Exception as e:
        print("PostgreSQL get_employee_skills error: %s", str(e))
        PG_CONN = None
        raise


def add_employee_skill(config, employee_email, skill_id, proficiency_level, years_of_experience):
    """
    Adds a skill to an employee's profile.

    Args:
        config: PostgreSQL connection config
        employee_email: Employee's email
        skill_id: ID of the skill
        proficiency_level: Proficiency level (1-5)
        years_of_experience: Years of experience

    Returns:
        bool: True if successful
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            # Get employee ID
            cur.execute("SELECT id FROM employees WHERE email = %s", (employee_email,))
            employee_result = cur.fetchone()
            
            if not employee_result:
                return False
            
            employee_id = employee_result[0]
            
            # Check if skill already exists for this employee
            cur.execute("""
            SELECT id FROM employee_skills 
            WHERE employee_id = %s AND skill_id = %s
            """, (employee_id, skill_id))
            
            if cur.fetchone():
                # Update existing skill
                cur.execute("""
                UPDATE employee_skills 
                SET proficiency_level = %s, years_of_experience = %s, verification_status = 'Pending'
                WHERE employee_id = %s AND skill_id = %s
                """, (proficiency_level, years_of_experience, employee_id, skill_id))
            else:
                # Add new skill
                cur.execute("""
                INSERT INTO employee_skills (employee_id, skill_id, proficiency_level, years_of_experience)
                VALUES (%s, %s, %s, %s)
                """, (employee_id, skill_id, proficiency_level, years_of_experience))
            
            PG_CONN.commit()
            return True
    except Exception as e:
        print("PostgreSQL add_employee_skill error: %s", str(e))
        PG_CONN = None
        raise


def verify_employee_skill(config, skill_id, verifier_email):
    """
    Verifies an employee's skill.

    Args:
        config: PostgreSQL connection config
        skill_id: ID of the employee_skill record
        verifier_email: Email of the verifier (manager)

    Returns:
        bool: True if successful
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            # Get verifier's employee ID
            cur.execute("SELECT id FROM employees WHERE email = %s", (verifier_email,))
            verifier_result = cur.fetchone()
            
            if not verifier_result:
                return False
            
            verifier_id = verifier_result[0]
            
            # Update the skill verification
            cur.execute("""
            UPDATE employee_skills 
            SET verification_status = 'Verified', verifier_id = %s
            WHERE id = %s
            """, (verifier_id, skill_id))
            
            PG_CONN.commit()
            return True
    except Exception as e:
        print("PostgreSQL verify_employee_skill error: %s", str(e))
        PG_CONN = None
        raise


def get_employee_skills_for_manager(config, manager_email):
    """
    Gets all skills of employees under a manager for verification.

    Args:
        config: PostgreSQL connection config
        manager_email: Manager's email

    Returns:
        list: List of employee skills pending verification
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            cur.execute("""
            SELECT es.id, e.first_name, e.last_name, e.email, s.skill_name, 
                   s.category, es.proficiency_level, es.years_of_experience, 
                   es.verification_status, es.added_at
            FROM employee_skills es
            JOIN employees e ON es.employee_id = e.id
            JOIN skills s ON es.skill_id = s.id
            WHERE e.manager_id = (
                SELECT id FROM employees WHERE email = %s
            ) AND es.verification_status = 'Pending'
            ORDER BY es.added_at DESC
            """, (manager_email,))
            
            results = cur.fetchall()
            pending_skills = []
            for row in results:
                pending_skills.append({
                    'id': row[0],
                    'employee_name': f"{row[1]} {row[2]}",
                    'employee_email': row[3],
                    'skill_name': row[4],
                    'category': row[5],
                    'proficiency_level': row[6],
                    'years_of_experience': float(row[7]) if row[7] is not None else None,
                    'verification_status': row[8],
                    'added_at': row[9].isoformat() if row[9] else None
                })
            return pending_skills
    except Exception as e:
        print("PostgreSQL get_employee_skills_for_manager error: %s", str(e))
        PG_CONN = None
        raise


def create_project(config, project_name, description=None, start_date=None, end_date=None, manager_email=None, project_status='Planning', success_score=None, required_skills=None):
    """
    Creates a new project and returns the project record.
    required_skills: list of dicts with 'skill_id' and 'level'
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            manager_id = None
            if manager_email:
                cur.execute("SELECT id FROM employees WHERE email = %s", (manager_email,))
                manager_result = cur.fetchone()
                if manager_result:
                    manager_id = manager_result[0]
                else:
                    return None

            cur.execute(
                """
                INSERT INTO projects (project_name, description, manager_id, start_date, end_date, project_status, success_score)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                RETURNING id, project_name, description, start_date, end_date, project_status, success_score
                """,
                (project_name, description, manager_id, start_date, end_date, project_status, success_score)
            )
            result = cur.fetchone()
            project_id = result[0]

            if required_skills:
                for skill in required_skills:
                    cur.execute(
                        "INSERT INTO project_required_skills (project_id, skill_id, required_level) VALUES (%s, %s, %s)",
                        (project_id, skill['skill_id'], skill['level'])
                    )

        PG_CONN.commit()

        if result:
            return {
                'id': result[0],
                'project_name': result[1],
                'description': result[2],
                'start_date': result[3].isoformat() if result[3] else None,
                'end_date': result[4].isoformat() if result[4] else None,
                'project_status': result[5],
                'success_score': float(result[6]) if result[6] is not None else None,
            }
        return None
    except Exception as e:
        print("PostgreSQL create_project error: %s", str(e))
        PG_CONN = None
        raise


def get_projects(config, manager_email=None):
    """
    Gets projects optionally filtered by project manager email.
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            if manager_email:
                cur.execute("""
                SELECT p.id, p.project_name, p.description, p.start_date, p.end_date, p.project_status, p.success_score
                FROM projects p
                JOIN employees m ON p.manager_id = m.id
                JOIN users u ON m.id = u.employee_id
                WHERE u.email = %s
                ORDER BY p.project_name
                """, (manager_email,))
            else:
                cur.execute("""
                SELECT id, project_name, description, start_date, end_date, project_status, success_score
                FROM projects
                ORDER BY project_name
                """)
            results = cur.fetchall()
            projects = []
            for row in results:
                projects.append({
                    'id': row[0],
                    'project_name': row[1],
                    'description': row[2],
                    'start_date': row[3].isoformat() if row[3] else None,
                    'end_date': row[4].isoformat() if row[4] else None,
                    'project_status': row[5],
                    'success_score': float(row[6]) if row[6] is not None else None
                })
            return projects
    except Exception as e:
        print("PostgreSQL get_projects error: %s", str(e))
        PG_CONN = None
        raise


def get_project_required_skills(config, project_id):
    """
    Gets required skills for a project.
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            cur.execute("""
            SELECT prs.id, s.id, s.skill_name, s.category, prs.required_level
            FROM project_required_skills prs
            JOIN skills s ON prs.skill_id = s.id
            WHERE prs.project_id = %s
            ORDER BY s.skill_name
            """, (project_id,))
            results = cur.fetchall()
            required_skills = []
            for row in results:
                required_skills.append({
                    'id': row[0],
                    'skill_id': row[1],
                    'skill_name': row[2],
                    'category': row[3],
                    'required_level': row[4]
                })
            return required_skills
    except Exception as e:
        print("PostgreSQL get_project_required_skills error: %s", str(e))
        PG_CONN = None
        raise


def get_project_assignments(config, project_id=None, employee_email=None):
    """
    Gets project assignments by project or employee.
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            if project_id:
                cur.execute("""
                SELECT pa.id, p.project_name, e.email, e.first_name, e.last_name, pa.role_in_project, pa.assigned_date, pa.contribution_rating
                FROM project_assignments pa
                JOIN projects p ON pa.project_id = p.id
                JOIN employees e ON pa.employee_id = e.id
                WHERE pa.project_id = %s
                ORDER BY pa.assigned_date DESC
                """, (project_id,))
            elif employee_email:
                cur.execute("""
                SELECT pa.id, p.project_name, e.email, e.first_name, e.last_name, pa.role_in_project, pa.assigned_date, pa.contribution_rating
                FROM project_assignments pa
                JOIN projects p ON pa.project_id = p.id
                JOIN employees e ON pa.employee_id = e.id
                WHERE e.email = %s
                ORDER BY pa.assigned_date DESC
                """, (employee_email,))
            else:
                cur.execute("""
                SELECT pa.id, p.project_name, e.email, e.first_name, e.last_name, pa.role_in_project, pa.assigned_date, pa.contribution_rating
                FROM project_assignments pa
                JOIN projects p ON pa.project_id = p.id
                JOIN employees e ON pa.employee_id = e.id
                ORDER BY pa.assigned_date DESC
                """)

            results = cur.fetchall()
            assignments = []
            for row in results:
                assignments.append({
                    'id': row[0],
                    'project_name': row[1],
                    'employee_email': row[2],
                    'employee_name': f"{row[3]} {row[4]}",
                    'role_in_project': row[5],
                    'assigned_date': row[6].isoformat() if row[6] else None,
                    'contribution_rating': float(row[7]) if row[7] is not None else None
                })
            return assignments
    except Exception as e:
        print("PostgreSQL get_project_assignments error: %s", str(e))
        PG_CONN = None
        raise


def evaluate_project_criteria(config, employee_email, project_id):
    """
    Evaluates whether an employee meets the required skills for a project.
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            cur.execute("""
            SELECT s.skill_name, prs.required_level, COALESCE(es.proficiency_level, 0)
            FROM project_required_skills prs
            JOIN skills s ON prs.skill_id = s.id
            LEFT JOIN employee_skills es ON es.skill_id = s.id
            LEFT JOIN employees e ON es.employee_id = e.id
            WHERE prs.project_id = %s AND (e.email = %s OR e.email IS NULL)
            ORDER BY s.skill_name
            """, (project_id, employee_email))

            results = cur.fetchall()
            missing_skills = []
            meets_criteria = True
            for row in results:
                skill_name, required_level, proficiency_level = row
                if proficiency_level < required_level:
                    meets_criteria = False
                    missing_skills.append({
                        'skill_name': skill_name,
                        'required_level': required_level,
                        'proficiency_level': proficiency_level
                    })

            return {
                'meets_criteria': meets_criteria,
                'missing_skills': missing_skills
            }
    except Exception as e:
        print("PostgreSQL evaluate_project_criteria error: %s", str(e))
        PG_CONN = None
        raise


def assign_project(config, employee_email, project_id, role_in_project, contribution_rating=None):
    """
    Assigns a project to an employee and returns criteria evaluation.
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            cur.execute("SELECT id FROM employees WHERE email = %s", (employee_email,))
            employee_result = cur.fetchone()
            if not employee_result:
                return None

            employee_id = employee_result[0]
            evaluation = evaluate_project_criteria(config, employee_email, project_id)

            cur.execute("""
            INSERT INTO project_assignments (project_id, employee_id, role_in_project, contribution_rating)
            VALUES (%s, %s, %s, %s)
            ON CONFLICT (project_id, employee_id) DO UPDATE SET role_in_project = EXCLUDED.role_in_project, contribution_rating = EXCLUDED.contribution_rating
            RETURNING id
            """, (project_id, employee_id, role_in_project, contribution_rating))
            assignment_result = cur.fetchone()
            assignment_id = assignment_result[0] if assignment_result else None

        PG_CONN.commit()
        return {
            'assignment_id': assignment_id,
            'evaluation': evaluation
        }
    except Exception as e:
        print("PostgreSQL assign_project error: %s", str(e))
        PG_CONN = None
        raise


def add_performance_review(config, employee_id, reviewer_email, rating, feedback):
    """
    Adds a new performance review for an employee.

    Args:
        config: PostgreSQL connection config
        employee_id: ID of the employee being reviewed
        reviewer_email: Email of the reviewer
        rating: Rating (1-5)
        feedback: Feedback text

    Returns:
        bool: True if successful
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            # Get reviewer ID from email
            cur.execute("""
            SELECT e.id FROM employees e
            JOIN users u ON e.id = u.employee_id
            WHERE u.email = %s
            """, (reviewer_email,))
            reviewer_result = cur.fetchone()
            
            if not reviewer_result:
                return False
            
            reviewer_id = reviewer_result[0]
            
            # Insert the performance review
            cur.execute("""
            INSERT INTO performance_reviews (employee_id, reviewer_id, rating, feedback)
            VALUES (%s, %s, %s, %s)
            """, (employee_id, reviewer_id, rating, feedback))
            
        PG_CONN.commit()
        return True
    except Exception as e:
        print("PostgreSQL add_performance_review error: %s", str(e))
        PG_CONN = None
        raise


def evaluate_promotion_readiness(pg_config):
    """Evaluate employees ready for promotion based on high ratings and skill match"""
    conn = connect(pg_config)
    try:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute("""
                SELECT
                    e.id,
                    e.first_name || ' ' || e.last_name as name,
                    e.email,
                    AVG(pr.rating) as avg_rating,
                    COUNT(DISTINCT es.skill_id) as skills_count,
                    COUNT(DISTINCT prs.skill_id) as required_skills_count
                FROM employees e
                LEFT JOIN performance_reviews pr ON e.id = pr.employee_id
                LEFT JOIN employee_skills es ON e.id = es.employee_id AND es.verification_status = 'Verified'
                LEFT JOIN project_assignments pa ON e.id = pa.employee_id
                LEFT JOIN project_required_skills prs ON pa.project_id = prs.project_id
                WHERE pr.created_at >= CURRENT_DATE - INTERVAL '6 months'
                GROUP BY e.id, e.first_name, e.last_name, e.email
                HAVING AVG(pr.rating) >= 4.5
                ORDER BY avg_rating DESC
            """)
            results = cur.fetchall()
            # Convert Decimal objects to float for JSON serialization
            for row in results:
                for key, value in row.items():
                    if hasattr(value, 'quantize'):  # Check if it's a Decimal
                        row[key] = float(value)
            return results
    finally:
        conn.close()

def evaluate_at_risk_status(pg_config):
    """Evaluate employees at risk based on low ratings or poor skill match"""
    conn = connect(pg_config)
    try:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute("""
                SELECT
                    e.id,
                    e.first_name || ' ' || e.last_name as name,
                    e.email,
                    AVG(pr.rating) as avg_rating,
                    COUNT(DISTINCT es.skill_id) as skills_count,
                    COUNT(DISTINCT prs.skill_id) as required_skills_count
                FROM employees e
                LEFT JOIN performance_reviews pr ON e.id = pr.employee_id
                LEFT JOIN employee_skills es ON e.id = es.employee_id AND es.verification_status = 'Verified'
                LEFT JOIN project_assignments pa ON e.id = pa.employee_id
                LEFT JOIN project_required_skills prs ON pa.project_id = prs.project_id
                WHERE pr.created_at >= CURRENT_DATE - INTERVAL '3 months'
                GROUP BY e.id, e.first_name, e.last_name, e.email
                HAVING AVG(pr.rating) < 2.5 OR (COUNT(DISTINCT es.skill_id) * 1.0 / NULLIF(COUNT(DISTINCT prs.skill_id), 0)) < 0.5
                ORDER BY avg_rating ASC
            """)
            results = cur.fetchall()
            # Convert Decimal objects to float for JSON serialization
            for row in results:
                for key, value in row.items():
                    if hasattr(value, 'quantize'):  # Check if it's a Decimal
                        row[key] = float(value)
            return results
    finally:
        conn.close()

def evaluate_attrition_risk(pg_config):
    """Evaluate employees at risk of attrition based on recent negative feedback or frequent project changes"""
    conn = connect(pg_config)
    try:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute("""
                SELECT
                    e.id,
                    e.first_name || ' ' || e.last_name as name,
                    e.email,
                    COUNT(DISTINCT pr.id) as recent_negative_reviews,
                    COUNT(DISTINCT pa.project_id) as project_changes
                FROM employees e
                LEFT JOIN performance_reviews pr ON e.id = pr.employee_id AND pr.rating < 3.0 AND pr.created_at >= CURRENT_DATE - INTERVAL '3 months'
                LEFT JOIN project_assignments pa ON e.id = pa.employee_id AND pa.assigned_date >= CURRENT_DATE - INTERVAL '6 months'
                GROUP BY e.id, e.first_name, e.last_name, e.email
                HAVING COUNT(DISTINCT pr.id) > 0 OR COUNT(DISTINCT pa.project_id) > 3
                ORDER BY (COUNT(DISTINCT pr.id) + COUNT(DISTINCT pa.project_id)) DESC
            """)
            results = cur.fetchall()
            # Convert Decimal objects to float for JSON serialization
            for row in results:
                for key, value in row.items():
                    if hasattr(value, 'quantize'):  # Check if it's a Decimal
                        row[key] = float(value)
            return results
    finally:
        conn.close()


def get_all_training_activities(config):
    """
    Gets all available training activities from the database.

    Args:
        config: PostgreSQL connection config

    Returns:
        list: List of training activity dictionaries
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            cur.execute("""
            SELECT id, activity_name, description, category, duration_hours, provider
            FROM training_activities
            ORDER BY category, activity_name
            """)
            
            results = cur.fetchall()
            activities = []
            for row in results:
                activities.append({
                    'id': row[0],
                    'activity_name': row[1],
                    'description': row[2],
                    'category': row[3],
                    'duration_hours': float(row[4]) if row[4] else None,
                    'provider': row[5]
                })
            return activities
    except Exception as e:
        print(f"PostgreSQL get_all_training_activities error: {e}")
        PG_CONN = None
        raise


def get_employee_training(config, employee_email):
    """
    Gets all training activities for a specific employee.

    Args:
        config: PostgreSQL connection config
        employee_email: Employee's email

    Returns:
        list: List of employee training dictionaries
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            cur.execute("""
            SELECT et.id, ta.activity_name, ta.description, ta.category, 
                   ta.duration_hours, ta.provider, et.status, et.assigned_date, 
                   et.completion_date, et.notes
            FROM employee_training et
            JOIN training_activities ta ON et.training_activity_id = ta.id
            JOIN employees e ON et.employee_id = e.id
            WHERE e.email = %s
            ORDER BY et.assigned_date DESC
            """, (employee_email,))
            
            results = cur.fetchall()
            employee_training = []
            for row in results:
                employee_training.append({
                    'id': row[0],
                    'activity_name': row[1],
                    'description': row[2],
                    'category': row[3],
                    'duration_hours': float(row[4]) if row[4] else None,
                    'provider': row[5],
                    'status': row[6],
                    'assigned_date': row[7].isoformat() if row[7] else None,
                    'completion_date': row[8].isoformat() if row[8] else None,
                    'notes': row[9]
                })
            return employee_training
    except Exception as e:
        print("PostgreSQL get_employee_training error: %s", str(e))
        PG_CONN = None
        raise


def add_employee_training(config, employee_email, training_activity_id, notes=None):
    """
    Adds a training activity to an employee's profile.

    Args:
        config: PostgreSQL connection config
        employee_email: Employee's email
        training_activity_id: ID of the training activity
        notes: Optional notes

    Returns:
        bool: True if successful
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            # Get employee ID
            cur.execute("SELECT id FROM employees WHERE email = %s", (employee_email,))
            employee_result = cur.fetchone()
            
            if not employee_result:
                return False
            
            employee_id = employee_result[0]
            
            # Add training activity
            cur.execute("""
            INSERT INTO employee_training (employee_id, training_activity_id, notes)
            VALUES (%s, %s, %s)
            """, (employee_id, training_activity_id, notes))
            
            PG_CONN.commit()
            return True
    except Exception as e:
        print("PostgreSQL add_employee_training error: %s", str(e))
        PG_CONN = None
        raise


def update_training_status(config, training_id, status, completion_date=None, notes=None):
    """
    Updates the status of an employee's training activity.

    Args:
        config: PostgreSQL connection config
        training_id: ID of the employee training record
        status: New status ('Pending', 'In Progress', 'Completed', 'Cancelled')
        completion_date: Completion date (if status is 'Completed')
        notes: Optional notes

    Returns:
        bool: True if successful
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            cur.execute("""
            UPDATE employee_training 
            SET status = %s, completion_date = %s, notes = %s, updated_at = CURRENT_TIMESTAMP
            WHERE id = %s
            """, (status, completion_date, notes, training_id))
            
            PG_CONN.commit()
            return True
    except Exception as e:
        print("PostgreSQL update_training_status error: %s", str(e))
        PG_CONN = None
        raise

def get_team_stats(config, manager_email):
    """
    Gets performance statistics for all employees in a manager's hierarchy.
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            # Check user role and get manager ID
            cur.execute("""
            SELECT e.id, r.role_name
            FROM employees e
            JOIN users u ON e.id = u.employee_id
            JOIN roles r ON u.role_id = r.id
            WHERE u.email = %s
            """, (manager_email,))
            manager_info = cur.fetchone()
            
            if not manager_info:
                return []
            
            manager_id, role = manager_info

            if role in ['hr', 'admin']:
                cur.execute("""
                    SELECT 
                        e.id, 
                        e.first_name || ' ' || e.last_name as name,
                        e.email,
                        COALESCE(AVG(pr.rating), 0) as avg_rating
                    FROM employees e
                    LEFT JOIN performance_reviews pr ON e.id = pr.employee_id
                    GROUP BY e.id, e.first_name, e.last_name, e.email
                    ORDER BY name
                """)
            else:
                cur.execute("""
                    WITH RECURSIVE hierarchy AS (
                        SELECT id
                        FROM employees
                        WHERE id = %s
                        UNION ALL
                        SELECT e.id
                        FROM employees e
                        JOIN hierarchy h ON e.manager_id = h.id
                    )
                    SELECT 
                        e.id, 
                        e.first_name || ' ' || e.last_name as name,
                        e.email,
                        COALESCE(AVG(pr.rating), 0) as avg_rating
                    FROM employees e
                    JOIN hierarchy h ON e.id = h.id
                    LEFT JOIN performance_reviews pr ON e.id = pr.employee_id
                    WHERE e.id != %s
                    GROUP BY e.id, e.first_name, e.last_name, e.email
                    ORDER BY name
                """, (manager_id, manager_id))
            
            results = cur.fetchall()
            stats = []
            for row in results:
                stats.append({
                    'id': row[0],
                    'name': row[1],
                    'email': row[2],
                    'avg_rating': float(row[3])
                })
            return stats
    except Exception as e:
        print("PostgreSQL get_team_stats error: %s", str(e))
        PG_CONN = None
        raise

def get_team_project_status(config, manager_email):
    """
    Returns projects and assignments for a manager's hierarchy,
    including skill match evaluation for each assigned employee.
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            # Get manager ID and role
            cur.execute("""
            SELECT e.id, r.role_name
            FROM employees e
            JOIN users u ON e.id = u.employee_id
            JOIN roles r ON u.role_id = r.id
            WHERE u.email = %s
            """, (manager_email,))
            manager_info = cur.fetchone()
            if not manager_info: return []
            manager_id, role = manager_info

            # Get projects managed by this manager
            # (Or all projects if HR/Admin)
            if role in ['hr', 'admin']:
                cur.execute("SELECT id, project_name, description, project_status FROM projects ORDER BY project_name")
            else:
                cur.execute("SELECT id, project_name, description, project_status FROM projects WHERE manager_id = %s ORDER BY project_name", (manager_id,))
            
            projects_data = cur.fetchall()
            results = []

            for p_row in projects_data:
                p_id, p_name, p_desc, p_status = p_row
                
                # Get assignments for this project
                cur.execute("""
                SELECT e.id, e.first_name || ' ' || e.last_name, e.email, pa.role_in_project
                FROM project_assignments pa
                JOIN employees e ON pa.employee_id = e.id
                WHERE pa.project_id = %s
                """, (p_id,))
                assign_data = cur.fetchall()
                
                assignments = []
                for a_row in assign_data:
                    e_id, e_name, e_email, role_in_p = a_row
                    
                    # Evaluate criteria
                    eval_result = evaluate_project_criteria(config, e_email, p_id)
                    
                    assignments.append({
                        'employee_id': e_id,
                        'employee_name': e_name,
                        'employee_email': e_email,
                        'role': role_in_p,
                        'meets_criteria': eval_result['meets_criteria'],
                        'missing_skills': eval_result['missing_skills']
                    })
                
                # Get required skills
                req_skills = get_project_required_skills(config, p_id)
                
                results.append({
                    'project_id': p_id,
                    'project_name': p_name,
                    'description': p_desc,
                    'status': p_status,
                    'required_skills': req_skills,
                    'assignments': assignments
                })
            
            return results
    except Exception as e:
        print("PostgreSQL get_team_project_status error: %s", str(e))
        PG_CONN = None
        raise

def get_skills_analytics(config, manager_email=None):
    """
    Returns skill distribution analytics.
    If manager_email is provided, filters for that manager's hierarchy.
    """
    global PG_CONN
    try:
        if PG_CONN is None or PG_CONN.closed:
            PG_CONN = connect(config)

        with PG_CONN.cursor() as cur:
            # 1. Get total employee count in scope
            employee_ids = []
            is_global = True
            
            if manager_email:
                # Check role
                cur.execute("""
                SELECT r.role_name FROM roles r 
                JOIN users u ON u.role_id = r.id 
                WHERE u.email = %s
                """, (manager_email,))
                role_res = cur.fetchone()
                role = role_res[0] if role_res else None
                
                if role not in ['hr', 'admin']:
                    is_global = False
                    # Use recursive CTE to get all reportees
                    cur.execute("""
                    WITH RECURSIVE reports AS (
                        SELECT id FROM employees WHERE email = %s
                        UNION ALL
                        SELECT e.id FROM employees e
                        JOIN reports r ON e.manager_id = r.id
                    )
                    SELECT id FROM reports
                    """, (manager_email,))
                    employee_ids = [r[0] for r in cur.fetchall()]
            
            if is_global:
                cur.execute("SELECT COUNT(*) FROM employees")
                total_count = cur.fetchone()[0]
            else:
                total_count = len(employee_ids)

            if total_count == 0:
                return {"global_skills": [], "team_skills": []}

            # 2. Skill distribution: % of employees who have each skill
            if is_global:
                cur.execute("""
                SELECT s.skill_name, s.category, COUNT(DISTINCT es.employee_id) as count
                FROM skills s
                LEFT JOIN employee_skills es ON s.id = es.skill_id
                GROUP BY s.id, s.skill_name, s.category
                ORDER BY count DESC
                """)
            else:
                cur.execute("""
                SELECT s.skill_name, s.category, COUNT(DISTINCT es.employee_id) as count
                FROM skills s
                LEFT JOIN employee_skills es ON s.id = es.skill_id
                WHERE es.employee_id = ANY(%s)
                GROUP BY s.id, s.skill_name, s.category
                ORDER BY count DESC
                """, (employee_ids,))
            
            skill_distribution = []
            for row in cur.fetchall():
                skill_distribution.append({
                    "name": row[0],
                    "category": row[1],
                    "count": row[2],
                    "percentage": round((row[2] / total_count) * 100, 1)
                })

            # 3. Category distribution (Pie Chart data)
            if is_global:
                cur.execute("""
                SELECT category, COUNT(*) as count
                FROM employee_skills es
                JOIN skills s ON es.skill_id = s.id
                GROUP BY category
                """)
            else:
                cur.execute("""
                SELECT category, COUNT(*) as count
                FROM employee_skills es
                JOIN skills s ON es.skill_id = s.id
                WHERE es.employee_id = ANY(%s)
                GROUP BY category
                """, (employee_ids,))
            
            category_distribution = [{"name": r[0], "value": r[1]} for r in cur.fetchall()]

            return {
                "total_employees": total_count,
                "skill_distribution": skill_distribution,
                "category_distribution": category_distribution
            }
    except Exception as e:
        print("PostgreSQL get_skills_analytics error: %s", str(e))
        PG_CONN = None
        raise
