# API Documentation & Verification Results

This document contains the verified API endpoints for the Performance Service and the actual results obtained from testing against the production URL.

**Production URL:** `https://d1uv5cybryj22o.cloudfront.net`
**API Prefix:** `/api/performance-service`

---

## 1. Authentication

### Login
**Endpoint:** `/api/performance-service/login` (POST)
**Test Command:**
```bash
curl -X POST https://d1uv5cybryj22o.cloudfront.net/api/performance-service/login \
-H "Content-Type: application/json" \
-d '{"email": "m1@citi.com", "password": "pass"}'
```
**Actual Result:**
```json
{
  "message": "Login successful",
  "role": "manager",
  "email": "m1@citi.com"
}
```

---

## 2. HR Skills Analytics

### Get Skills Distribution
**Endpoint:** `/api/performance-service/skills-analytics` (GET)
**Test Command:**
```bash
curl https://d1uv5cybryj22o.cloudfront.net/api/performance-service/skills-analytics
```
**Actual Result:**
```json
{
  "total_employees": 15,
  "skill_distribution": [
    {
      "name": "React",
      "category": "Frontend",
      "count": 10,
      "percentage": 66.7
    },
    {
      "name": "TypeScript",
      "category": "Programming",
      "count": 10,
      "percentage": 66.7
    },
    {
      "name": "Python",
      "category": "Programming",
      "count": 10,
      "percentage": 66.7
    }
  ],
  "category_distribution": [
    { "name": "Frontend", "value": 10 },
    { "name": "Programming", "value": 20 }
  ]
}
```

---

## 3. Project Management

### List Projects
**Endpoint:** `/api/performance-service/projects` (GET)
**Test Command:**
```bash
curl https://d1uv5cybryj22o.cloudfront.net/api/performance-service/projects
```
**Actual Result:**
```json
{
  "projects": [
    {
      "id": 1,
      "project_name": "Employee Portal Modernization",
      "description": "Redesign the employee portal for better performance and UX.",
      "start_date": "2026-06-01",
      "end_date": "2026-12-01",
      "project_status": "Planning",
      "success_score": 0
    },
    {
      "id": 2,
      "project_name": "Internal Analytics Dashboard",
      "description": "Build analytics tools for internal HR and operations reporting.",
      "start_date": "2026-05-15",
      "end_date": "2026-11-15",
      "project_status": "Active",
      "success_score": 0
    }
  ]
}
```

---

## 4. Team Management

### Get Manager Team
**Endpoint:** `/api/performance-service/team?manager=m1@citi.com` (GET)
**Test Command:**
```bash
curl "https://d1uv5cybryj22o.cloudfront.net/api/performance-service/team?manager=m1@citi.com"
```
**Actual Result:**
```json
{
  "team": [
    { "first_name": "Employee", "last_name": "1", "email": "e1@citi.com", "designation": "Software Engineer" },
    { "first_name": "Employee", "last_name": "2", "email": "e2@citi.com", "designation": "Software Engineer" }
  ]
}
```

---

## Technical Notes
- All endpoints support cross-environment invocation (local, direct Lambda URL, and CloudFront).
- The database uses non-destructive initialization; dummy data is only seeded if the tables are completely empty.
