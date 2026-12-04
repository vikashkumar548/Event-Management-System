namespace EventManagement.Application.DTOs;

public record RoleUpdateRequest(string Role);

public record BlockUserRequest(bool IsBlocked);

public record ApplicationSettingDto(int Id, string Key, string Value, string Description, DateTime UpdatedAt);

public record UpdateSettingRequest(string Key, string Value, string? Description);

public record CategoryBreakdownDto(string CategoryName, string ColorHex, int EventCount, int BookingCount);

public record AttendanceReportDto(
    int EventId,
    string EventTitle,
    string OrganiserName,
    DateTime StartDateTime,
    int Capacity,
    int ConfirmedBookings,
    int WaitlistedCount,
    int CheckedInCount,
    double AttendanceRatePercent
);

public record DashboardAnalyticsDto(
    int TotalUsers,
    int TotalOrganisers,
    int TotalParticipants,
    int TotalEvents,
    int PublishedEvents,
    int TotalRegistrations,
    int TotalWaitlisted,
    int TotalCheckedIn,
    decimal TotalRevenue,
    IReadOnlyList<CategoryBreakdownDto> CategoryBreakdown,
    IReadOnlyList<AttendanceReportDto> AttendanceReports,
    IReadOnlyList<BookingResponse> RecentRegistrations
);
