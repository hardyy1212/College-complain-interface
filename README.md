# College Complaint Interface

College Complaint Interface is an HCI-focused web application that digitizes the campus complaint workflow. It lets users register accounts, submit complaints with contextual details, track progress through a status timeline, and evaluate usability through a guided walkthrough test.

The project is intentionally lightweight and frontend-only, making it easy to run in any browser while still demonstrating practical interaction design and data handling patterns.

## Why This Project

Traditional complaint handling in many institutions is often fragmented and manual. This interface addresses key pain points:

- Unstructured issue reports
- Poor tracking visibility
- Delayed status communication
- No measurable usability feedback loop

This prototype solves those with a structured flow from account onboarding to issue submission, tracking, and usability measurement.

## Core Objectives

- Provide a simple, learnable complaint submission flow
- Reduce user errors with guided, validated forms
- Improve complaint traceability with unique IDs and status history
- Enable rapid usability evaluation through walkthrough metrics

## Feature Overview

### 1. Authentication and User Profile Capture

The login system supports both sign-up and sign-in in a tabbed interface.

Sign-up collects structured details:

- Full name
- College email
- Phone number
- Department
- Role (Student, Faculty, Staff)
- College ID (Roll Number or Employee ID)
- Password + confirm password
- Policy acceptance

Validation includes:

- Required-field checks
- Email format checks
- Phone number format checks
- Password strength checks
- Password confirmation match

Sign-in uses email + password and supports an optional "keep me signed in" mode. Session metadata is stored in local storage with expiry handling.

### 2. Detailed Complaint Submission

Users can submit complaints with rich metadata for better triage:

- Category via icon cards (WiFi, Electricity, Plumbing, Infrastructure, Others)
- Description
- Location
- Priority (Low, Medium, High, Urgent)
- Issue area (Hostel, Classroom, Lab, etc.)
- Preferred resolution date (optional)
- Attachment URL (optional)
- Anonymous display toggle

Each complaint receives:

- Auto-generated complaint ID
- Initial workflow status
- Timestamp metadata
- Internal status history log

### 3. Dashboard and Operational Insights

The dashboard is designed for quick complaint monitoring and action.

It includes:

- User account snapshot
- KPI cards (total complaints, resolved count, urgent open count, average progress)
- Walkthrough success indicator
- Filter panel:
  - Search by ID, description, location
  - Status filter
  - Category filter
  - Priority filter
- Category distribution summary
- Latest complaint quick view
- Activity feed
- Export to JSON action

### 4. Complaint Tracking and History

The tracking page allows users to search complaints by ID and review complete details:

- Reporter information
- Category, priority, issue area
- Status timeline and progress bar
- Attachment link access
- Preferred date visibility
- Status history trail

Users can also:

- Advance status to the next stage (demo simulation)
- Click recently submitted IDs for faster lookup

### 5. Walkthrough Usability Test Mode

A built-in guided test helps evaluate task completion behavior.

User journey in test mode:

1. Go to submit page
2. Submit a WiFi complaint
3. Go to track page
4. Track the same complaint ID

Captured metrics:

- Completion time
- Error count
- User rating
- Success/failure outcome

These results are persisted and shown in metrics panels for review.

## Status Workflow

Complaint lifecycle uses four stages:

1. Submitted
2. Under Review
3. In Progress
4. Resolved

Progress is rendered as both percentage and timeline steps to improve clarity.

## Technology Stack

- HTML5
- CSS3
- Vanilla JavaScript (ES6+)
- Browser local storage

No backend or framework dependency is required for local usage.

## Project Structure

```text
College-Complaint-Interface/
|- index.html
|- dashboard.html
|- submit.html
|- track.html
|- walkthrough.html
|- style.css
|- script.js
`- README.md
```

## Local Data Model (Client-Side)

The app stores all records in local storage. Key entities include:

- Users
  - id, name, email, phone, department, role, collegeId, passwordToken, timestamps
- Current session
  - user identity fields + login time + expiry
- Complaints
  - id, reporterId, category, description, location, priority, issueArea, status, history, timestamps
- Walkthrough results
  - timeMs, errorCount, rating, success, completion time
- Activity log
  - event type, message, complaintId, timestamp

## How to Run

1. Clone or download this repository.
2. Open the project folder in VS Code.
3. Open index.html in your browser.
4. Sign up a new user.
5. Sign in and explore dashboard, submit, track, and walkthrough pages.

Recommended for development preview:

- VS Code Live Server extension

## Suggested Demo Script

1. Create one Student account and one Staff account.
2. Submit at least three complaints with different categories and priorities.
3. Use dashboard filters to isolate urgent and unresolved issues.
4. Track a complaint by ID and progress status through all steps.
5. Run walkthrough test and review usability metrics.
6. Export complaints to JSON.

## Accessibility and UX Notes

The interface includes:

- Clear form labels
- Keyboard-focus friendly controls
- High-contrast status chips and badges
- Progressive disclosure through sectioned panels
- Toast-based feedback for critical actions

## Limitations

- Local storage only (no shared multi-user backend)
- Demo-grade password handling (client-side encoding, not secure hashing)
- No real admin authorization model
- No server-side validation or audit trail

## Roadmap

Planned next-phase improvements:

- Node.js/Express or Django backend integration
- JWT/session-based secure authentication
- Role-based access control for admin workflows
- Real file upload support
- Email or SMS notification integration
- Dashboard charting and trend analytics
- Search pagination and advanced filters

## Contribution Guide

If you want to contribute:

1. Fork the repository
2. Create a feature branch
3. Commit with clear messages
4. Open a pull request describing:
   - What changed
   - Why it changed
   - How it was tested

## License

This project is provided for educational and prototype purposes.