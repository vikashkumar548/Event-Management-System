# Architecture Notes — XYZ Events Management System

## 1. Clean Architecture Layers
- **EventManagement.Domain**: Core entities (`ApplicationUser`, `Event`, `EventCategory`, `Booking`, `Notification`, `ApplicationSetting`), domain enums (`EventStatus`, `EventMode`, `BookingStatus`, `NotificationType`), and repository/unit-of-work interfaces. Zero infrastructure dependencies.
- **EventManagement.Application**: DTOs, custom exceptions, service interfaces, and business rules (`AuthService`, `EventService`, `BookingService`, `NotificationService`, `AdminService`).
- **EventManagement.Infrastructure**: `ApplicationDbContext` (EF Core + ASP.NET Identity), generic `Repository<T>` & `UnitOfWork`, `TokenService` (JWT signing), and `DbInitializer` (role/user/event seeding).
- **EventManagement.API**: REST controllers, JWT Bearer authentication, role-based `[Authorize(Roles = "...")]`, Swagger/OpenAPI with Bearer support, CORS, global exception middleware, and `/api/health`.

## 2. Database Schema
```mermaid
erDiagram
    ApplicationUser ||--o{ Event : organises
    ApplicationUser ||--o{ Booking : makes
    ApplicationUser ||--o{ Notification : receives
    EventCategory ||--o{ Event : categorises
    Event ||--o{ Booking : has

    ApplicationUser {
        string Id PK
        string FullName
        string Email
        bool IsBlocked
    }
    EventCategory {
        int Id PK
        string Name
        string ColorHex
    }
    Event {
        int Id PK
        string Title
        int CategoryId FK
        string OrganiserId FK
        int Capacity
        decimal Price
        string Status
    }
    Booking {
        int Id PK
        int EventId FK
        string ParticipantId FK
        string BookingCode
        string Status
        int WaitlistPosition
        bool CheckedIn
    }
```

## 3. Booking & Waitlist Lifecycle
1. Participant books a `Published` event.
2. Duplicate active (`Confirmed` or `Waitlisted`) bookings for the same participant and event are rejected.
3. If `ConfirmedCount < Capacity`, booking is marked `Confirmed` and a confirmation notification is created.
4. If capacity is full, booking is placed on the waitlist (`Status = Waitlisted`, `WaitlistPosition = next`).
5. When a `Confirmed` booking is cancelled, the earliest waitlisted booking is automatically promoted to `Confirmed`, remaining waitlist positions are re-indexed, and a `WaitlistPromoted` notification is generated.
