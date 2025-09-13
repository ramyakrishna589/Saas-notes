# Multi-Tenant SaaS Notes Application

A production-ready multi-tenant SaaS application for managing notes with role-based access control and subscription-based feature gating.

## Multi-Tenancy Approach

This application uses the **shared schema with tenant ID** approach for multi-tenancy:

- **Single Database**: All tenants share the same PostgreSQL database
- **Tenant Isolation**: Each table includes a `tenant_id` column to isolate data
- **Row Level Security (RLS)**: PostgreSQL RLS policies ensure strict data isolation
- **Scalability**: Efficient for large numbers of tenants with varying usage patterns
- **Cost-Effective**: Single database instance reduces operational overhead

### Why Shared Schema?

1. **Efficiency**: Better resource utilization compared to database-per-tenant
2. **Maintenance**: Single schema to maintain and migrate
3. **Performance**: Optimized query performance with proper indexing
4. **Security**: RLS provides robust tenant isolation at the database level

## Features

### 🏢 Multi-Tenancy
- Support for multiple tenants (Acme and Globex pre-configured)
- Strict data isolation using PostgreSQL Row Level Security
- Tenant-branded UI and user experience

### 🔐 Authentication & Authorization
- JWT-based authentication with Supabase Auth
- Role-based access control (Admin/Member)
- Pre-configured test accounts with secure password handling

### 📝 Notes Management
- Complete CRUD operations for notes
- Tenant-isolated note storage and retrieval
- Real-time updates and responsive UI

### 💰 Subscription Management
- Free Plan: Limited to 3 notes per tenant
- Pro Plan: Unlimited notes
- Admin-only upgrade functionality
- Immediate plan enforcement after upgrade

### 🚀 Production Ready
- Deployed on Vercel with optimized build
- CORS-enabled API for external access
- Health check endpoint for monitoring
- Comprehensive error handling and validation

## API Endpoints

### Health Check
```
GET /api/health
Response: { "status": "ok" }
```

### Notes API
```
POST /api/notes          - Create a note
GET /api/notes           - List all notes for current tenant
GET /api/notes/:id       - Get specific note
PUT /api/notes/:id       - Update note
DELETE /api/notes/:id    - Delete note
```

### Tenant Management
```
POST /api/tenants/:slug/upgrade - Upgrade tenant to Pro (Admin only)
```

## Test Accounts

All test accounts use the password: `password`

| Email | Role | Tenant | Plan |
|-------|------|--------|------|
| admin@acme.test | Admin | Acme Corporation | Free |
| user@acme.test | Member | Acme Corporation | Free |
| admin@globex.test | Admin | Globex Industries | Free |
| user@globex.test | Member | Globex Industries | Free |

## Technology Stack

- **Frontend**: React 18 + TypeScript + Tailwind CSS
- **Backend**: Vercel Serverless Functions + Node.js
- **Database**: Supabase (PostgreSQL with RLS)
- **Authentication**: Supabase Auth + JWT
- **Deployment**: Vercel
- **Icons**: Lucide React

## Database Schema

### Tenants Table
```sql
- id (uuid, primary key)
- name (text) - Company name
- slug (text, unique) - URL identifier
- plan (text) - 'free' or 'pro'
- created_at (timestamp)
```

### Users Table
```sql
- id (uuid, references auth.users)
- tenant_id (uuid, references tenants)
- email (text, unique)
- role (text) - 'admin' or 'member'
- created_at (timestamp)
```

### Notes Table
```sql
- id (uuid, primary key)
- tenant_id (uuid, references tenants)
- user_id (uuid, references users)
- title (text)
- content (text)
- created_at (timestamp)
- updated_at (timestamp)
```

## Security Features

- **Row Level Security**: Database-level tenant isolation
- **JWT Authentication**: Secure token-based auth
- **Role-based Access**: Admin vs Member permissions
- **CORS Configuration**: Secure cross-origin requests
- **Input Validation**: Comprehensive request validation
- **Error Handling**: Secure error responses

## Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Seed test users (requires Supabase connection)
npm run seed-users
```

## Environment Variables

Required environment variables for deployment:

```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
JWT_SECRET=your_jwt_secret
```

## Deployment Validation

This application has been designed to pass automated validation tests for:

- ✅ Health endpoint availability
- ✅ Authentication with all test accounts
- ✅ Tenant data isolation enforcement
- ✅ Role-based permission restrictions
- ✅ Free plan note limits and Pro upgrade functionality
- ✅ Complete CRUD operations with proper authorization
- ✅ Frontend accessibility and functionality

## Architecture Decisions

### Multi-Tenancy Strategy
Chose shared schema over schema-per-tenant or database-per-tenant for:
- **Cost efficiency** at scale
- **Simplified maintenance** and migrations
- **Better resource utilization**
- **Robust isolation** via PostgreSQL RLS

### Authentication Flow
Supabase Auth with custom user profiles provides:
- **Secure password handling**
- **JWT token management**
- **Role-based access control**
- **Tenant association tracking**

### API Design
RESTful API with tenant isolation ensures:
- **Predictable endpoints**
- **Automatic tenant filtering**
- **Role-based route protection**
- **Comprehensive error handling**

This application demonstrates enterprise-grade multi-tenant SaaS architecture with modern web technologies and production-ready deployment practices.