# iamhere Frontend

Deno/Fresh web application for the iamhere desk check-in/check-out system.

## Overview

A responsive web interface that provides:

- User login and authentication
- Dashboard with check-in/check-out functionality
- Visual desk selection with occupancy status
- Check-in history view
- Admin panel for managing users, desks, zones, and viewing reports

## Depends on

This web app requires [iamhere-backend](https://github.com/vernonstinebaker/iamhere-backend), a PostgreSQL plus PostgREST stack started with Docker Compose. The API is expected on port 3001 during local development.

The SwiftUI client is a sibling project: [iamhere-swiftapp](https://github.com/vernonstinebaker/iamhere-swiftapp).

GitHub links are placeholders until those repositories are published.


## Requirements

- [Deno](https://deno.land/) 1.40+
- Backend API running on port 3001

## Quick Start

```bash
# Install Deno (if not installed)
curl -fsSL https://deno.land/install.sh | sh

# Start development server
deno task start

# Run linting, formatting, and type checks
deno task check

# Run tests
deno test --allow-env --allow-net
```

The app will be available at `http://localhost:8000`

## Project Structure

```
frontend/
├── api/
│   ├── client.ts        # API client wrapper
│   ├── client.test.ts   # API tests
│   └── types.ts         # TypeScript types
├── components/          # Reusable UI components
├── islands/             # Interactive Preact components
│   ├── DashboardIsland.tsx
│   ├── HistoryIsland.tsx
│   ├── LoginForm.tsx
│   ├── UsersIsland.tsx
│   ├── DesksIsland.tsx
│   ├── ZonesIsland.tsx
│   └── ReportsIsland.tsx
├── routes/              # Page routes
│   ├── index.tsx
│   ├── login.tsx
│   ├── dashboard.tsx
│   ├── history.tsx
│   └── admin/
├── static/
│   └── styles.css       # Global styles
├── deno.json            # Deno configuration
└── fresh.config.ts      # Fresh configuration
```

## Features

### User Features

- Login/logout with JWT authentication
- View current check-in status
- Check in to available desks
- Check out from current desk
- View personal check-in history
- See occupied desks (grayed out, showing occupant)

### Admin Features

- Manage users (create, update, delete, activate/deactivate)
- Manage desks (create, update, delete, activate/deactivate)
- Manage zones (create, update, delete)
- View all active check-ins with force checkout option
- View check-in history with date filtering
- View audit logs

## Configuration

The API URL is configured in `api/client.ts`:

```typescript
const API_URL = "http://localhost:3001";
```

## Test Credentials

| Username | Password | Role  |
| -------- | -------- | ----- |
| admin    | your-password | admin |

## Scripts

| Command             | Description                      |
| ------------------- | -------------------------------- |
| `deno task start`   | Start dev server with hot reload |
| `deno task check`   | Run fmt, lint, and type checks   |
| `deno task build`   | Build for production             |
| `deno task preview` | Preview production build         |

## License and support

This project is licensed under the MIT License (see LICENSE). The software is provided "as is", without warranty of any kind, including merchantability or fitness for a particular purpose. There is no guarantee of ongoing development, maintenance, or support.
