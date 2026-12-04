namespace EventManagement.Application.DTOs;

public record CreateBookingRequest(int EventId);

public record AttendanceUpdateRequest(bool CheckedIn);

public record BookingResponse(
    int Id,
    int EventId,
    string EventTitle,
    string EventVenue,
    string EventCity,
    string EventMode,
    DateTime EventStartDateTime,
    DateTime EventEndDateTime,
    decimal EventPrice,
    string ParticipantId,
    string ParticipantName,
    string ParticipantEmail,
    string BookingCode,
    string Status,
    int? WaitlistPosition,
    bool CheckedIn,
    DateTime? CheckedInAt,
    DateTime BookedAt,
    DateTime? CancelledAt
);

public record NotificationDto(
    int Id,
    int? EventId,
    string Type,
    string Title,
    string Message,
    bool IsRead,
    DateTime CreatedAt
);
