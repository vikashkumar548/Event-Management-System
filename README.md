# Event Management System — XYZ Events Pvt. Ltd.

Wipro COE .NET Full Stack Individual Capstone Project built with **ASP.NET Core 8 Web API (Clean Architecture)**, **Entity Framework Core + SQL Server**, **ASP.NET Identity + JWT**, **React.js (Vite)**, **GitHub Actions CI/CD**, and **Microsoft Azure** deployment support.

## Demo Accounts (Configured via User Secrets / Environment Variables)
Seed user passwords are never hardcoded in source control. Configure them via `.NET User Secrets` (for local development) or environment variables (`SeedUsers__SuperAdminPassword`, `SeedUsers__OrganiserPassword`, `SeedUsers__ParticipantPassword`):

| Role | Seed Email | Password Source |
| :--- | :--- | :--- |
| Super Admin | `admin@xyzevents.com` | `SeedUsers:SuperAdminPassword` |
| Event Organiser | `organiser@xyzevents.com` | `SeedUsers:OrganiserPassword` |
| Participant | `participant@xyzevents.com` | `SeedUsers:ParticipantPassword` |

## Implemented Role Features
- **Super Admin**: Admin login, manage all users, assign roles, manage organisers, block/unblock users, view all events & bookings, attendance reports, dashboard analytics, application settings.
- **Event Organiser**: Organiser login, 3-step event creation wizard, update/delete/publish/cancel events, manage categories, manage participants & waitlist (including manual promotion), track available seats, mark attendance check-in, trigger event reminders.
- **Participant**: Registration, login/logout, forgot/reset password, profile updates, browse/search/filter events, book event, automatic waitlist join, cancel booking, booking history, printable booking pass confirmation, event reminders & notifications.

## Repository Layout
```text
EventManagementSystem/
├── .github/workflows/ci-cd.yml
├── docs/ARCHITECTURE.md
├── src/
│   ├── backend/
│   │   ├── EventManagement.Domain/
│   │   ├── EventManagement.Application/
│   │   ├── EventManagement.Infrastructure/
│   │   └── EventManagement.API/
│   └── frontend/
├── tests/
│   └── EventManagement.Tests/
├── EventManagementSystem.sln
└── README.md
```

## Running Locally (VS Code)
### 1. Prerequisites
- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [Node.js 20+](https://nodejs.org/)
- [Git](https://git-scm.com/)
- SQL Server / LocalDB (optional for dev: `appsettings.Development.json` enables EF Core InMemory mode out of the box; set `UseInMemoryDatabase: false` for SQL Server).

### 2. Configure Secrets & Run Backend API
Set required secrets locally using `.NET User Secrets` (stored outside the repository):
```powershell
cd src/backend/EventManagement.API
dotnet user-secrets set "Jwt:Key" "<your-32-plus-character-random-secret>"
dotnet user-secrets set "SeedUsers:SuperAdminPassword" "<your-admin-password>"
dotnet user-secrets set "SeedUsers:OrganiserPassword" "<your-organiser-password>"
dotnet user-secrets set "SeedUsers:ParticipantPassword" "<your-participant-password>"
# Optional when UseInMemoryDatabase is false:
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "<your-sql-connection-string>"
```

Then build, test, and run:
```powershell
cd ../../..
dotnet restore EventManagementSystem.sln
dotnet test EventManagementSystem.sln
cd src/backend/EventManagement.API
dotnet run
```
Swagger UI will be available at `https://localhost:5001/swagger` (or the HTTP port printed by `dotnet run`).

### 3. Run Frontend (React)
```powershell
cd src/frontend
npm install
npm run dev
```
Set `VITE_API_BASE_URL` in `src/frontend/.env` if your API runs on a custom port (defaults to `http://localhost:5158/api`).

## Git Branching Strategy (Capstone Standard)
- `main`: Protected production branch; triggers build, test, and Azure deploy.
- `develop`: Integration branch for completed features.
- `feature/<name>`: Feature branches merged via Pull Requests into `develop`.

## Azure Deployment Guide
1. Create an **Azure App Service (.NET 8)** for the API and an **Azure Static Web App** (or App Service) for the React `dist/` bundle.
2. Provision **Azure SQL Database** and configure `ConnectionStrings__DefaultConnection` and `Jwt__Key` in **Azure App Service Environment Variables / Key Vault** (with `UseInMemoryDatabase=false`).
3. Configure `Cors__AllowedOrigins__0` with your deployed frontend URL.
4. Add `AZURE_WEBAPP_NAME` repository variable and `AZURE_WEBAPP_PUBLISH_PROFILE` secret in GitHub Settings to enable automated deployment on `main` push.
