using EventManagement.Domain.Enums;

namespace EventManagement.Application.DTOs;

public record CategoryDto(int Id, string Name, string? Description, string ColorHex, int EventCount);

public record CreateCategoryRequest(string Name, string? Description, string ColorHex = "#5B4FE9");

public record CreateEventRequest(
    string Title,
    string Description,
    int CategoryId,
    EventMode Mode,
    string Venue,
    string City,
    string? MeetingUrl,
    DateTime StartDateTime,
    DateTime EndDateTime,
    int Capacity,
    decimal Price,
    string? BannerUrl,
    string ThemeColor = "#5B4FE9",
    bool IsFeatured = false,
    bool PublishImmediately = false
);

public record UpdateEventRequest(
    string Title,
    string Description,
    int CategoryId,
    EventMode Mode,
    string Venue,
    string City,
    string? MeetingUrl,
    DateTime StartDateTime,
    DateTime EndDateTime,
    int Capacity,
    decimal Price,
    string? BannerUrl,
    string ThemeColor,
    bool IsFeatured
);

public record EventFilterRequest(
    string? Search,
    int? CategoryId,
    string? City,
    EventMode? Mode,
    string? PriceFilter,
    EventStatus? Status,
    bool IncludeAllStatuses = false
);

public record EventResponse(
    int Id,
    string Title,
    string Description,
    int CategoryId,
    string CategoryName,
    string CategoryColor,
    string OrganiserId,
    string OrganiserName,
    string Mode,
    string Venue,
    string City,
    string? MeetingUrl,
    DateTime StartDateTime,
    DateTime EndDateTime,
    int Capacity,
    int ConfirmedCount,
    int WaitlistedCount,
    int AvailableSeats,
    int CheckedInCount,
    decimal Price,
    string? BannerUrl,
    string ThemeColor,
    bool IsFeatured,
    string Status,
    DateTime CreatedAt
);
