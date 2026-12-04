namespace EventManagement.Domain.Enums;

public enum EventStatus
{
    Draft = 0,
    Published = 1,
    Cancelled = 2,
    Completed = 3
}

public enum EventMode
{
    InPerson = 0,
    Virtual = 1,
    Hybrid = 2
}

public enum BookingStatus
{
    Confirmed = 0,
    Waitlisted = 1,
    Cancelled = 2
}

public enum NotificationType
{
    BookingConfirmation = 0,
    EventReminder = 1,
    CancellationAlert = 2,
    WaitlistPromoted = 3
}
