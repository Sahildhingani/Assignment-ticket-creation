# HelioDesk — Support Ticket Management System

Mini helpdesk built with the **MERN** stack for a full-stack technical assignment. Users raise and track support tickets; admins manage status/priority and respond. Important actions are handled through an in-process **event bus** that writes activity logs and notifications.

## Tech stack

| Layer    | Choice                                      |
|----------|---------------------------------------------|
| Frontend | React (Vite), React Router, Axios           |
| Backend  | Node.js, Express                            |
| Database | MongoDB Atlas (Mongoose)                    |
| Auth     | JWT + bcrypt, role-based access (user/admin)|

## Project structure

```
Assignment/
├── backend/          # Express API
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── events/       # Event bus + handlers
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       └── utils/
├── frontend/         # React SPA
├── postman/          # API collection
└── README.md
```

## Database design

### `users`
| Field    | Type   | Notes                          |
|----------|--------|--------------------------------|
| name     | String | required                       |
| email    | String | unique, lowercase              |
| password | String | bcrypt hashed, `select: false` |
| role     | Enum   | `user` \| `admin`              |

### `tickets`
| Field       | Type     | Notes                                              |
|-------------|----------|----------------------------------------------------|
| title       | String   | 5–120 chars                                        |
| description | String   | 10–5000 chars                                      |
| category    | Enum     | technical, billing, account, general, other        |
| priority    | Enum     | low, medium, high, urgent                          |
| status      | Enum     | open, in_progress, resolved, closed                |
| createdBy   | ObjectId | ref `User` (indexed)                               |
| assignedTo  | ObjectId | ref `User` (optional)                              |

Indexes: `{ status, priority }`, `{ createdAt }`, text on title/description.

### `comments`
| Field  | Type     | Notes            |
|--------|----------|------------------|
| ticket | ObjectId | ref `Ticket`     |
| author | ObjectId | ref `User`       |
| body   | String   | 1–2000 chars     |

### `activitylogs`
Stores domain events for audit: `TICKET_CREATED`, `TICKET_UPDATED`, `STATUS_CHANGED`, `PRIORITY_CHANGED`, `COMMENT_ADDED`, `TICKET_RESOLVED`, `TICKET_DELETED`, etc.

### `notifications`
User-facing alerts (status change, admin comment, ticket resolved). Soft-read via `read` flag.

**Why this shape:** tickets stay lean for list/filter queries; comments are a separate collection so threads can grow without bloating ticket documents; activity/notifications are write-behind via events so controllers stay focused on HTTP + persistence.

## Event-driven workflow

`EventEmitter` bus (`backend/src/events/`) emits on key actions. Handlers:

1. Persist an **activity log** entry  
2. Create a **notification** for the other party when relevant  

Events covered: ticket created/updated/deleted, status & priority changes, comment added, ticket resolved.

## Access control

- **User:** create tickets, view/edit/delete *own* open tickets, comment on own tickets  
- **Admin:** view all tickets, filter/search, update status & priority, comment on any ticket, delete any ticket  
- Closed tickets cannot receive new comments; resolved/closed tickets are not editable by owners  

## Setup

### Prerequisites
- Node.js 18+
- MongoDB Atlas connection string (already wired in `backend/.env` for this submission)

### Backend

```bash
cd backend
npm install
npm run seed    # creates demo users + sample tickets
npm run dev     # http://localhost:5000
```

### Frontend

```bash
cd frontend
npm install
npm run dev     # http://localhost:5173
```

API calls go to `http://localhost:5000/api` (see `frontend/.env`). Vite also proxies `/api` for same-origin use if preferred.

## Demo credentials (after seed)

| Role  | Email               | Password  |
|-------|---------------------|-----------|
| Admin | admin@helpdesk.com  | admin123  |
| User  | sahil@example.com   | user1234  |
| User  | priya@example.com   | user1234  |

## API overview

| Method | Endpoint                         | Access        |
|--------|----------------------------------|---------------|
| POST   | `/api/auth/register`             | Public        |
| POST   | `/api/auth/login`                | Public        |
| GET    | `/api/auth/me`                   | Auth          |
| GET    | `/api/tickets`                   | Auth (scoped) |
| POST   | `/api/tickets`                   | Auth          |
| GET    | `/api/tickets/:id`               | Owner/Admin   |
| PUT    | `/api/tickets/:id`               | Owner/Admin   |
| DELETE | `/api/tickets/:id`               | Owner/Admin   |
| POST   | `/api/tickets/:id/comments`      | Owner/Admin   |
| GET    | `/api/tickets/stats/summary`     | Auth          |
| GET    | `/api/activity`                  | Auth          |
| GET    | `/api/activity/notifications`    | Auth          |

Import `postman/HelioDesk_API.postman_collection.json` for a ready-made collection. Login requests auto-save the JWT into the collection `token` variable.

## Implementation notes

- Input validation via `express-validator` + Mongoose schema constraints  
- Centralized error middleware (validation, duplicate key, cast errors)  
- Passwords never returned in API responses  
- Pagination, search, and status/priority/category filters on ticket list  
- Dashboard aggregates status/priority counts  

## Live deployment

Add your deployment URL here after hosting (e.g. Render/Railway for API, Vercel/Netlify for frontend). Remember to set `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL` in the host environment, and point `VITE_API_URL` at the deployed API.
