using EventManagement.Application.DTOs;
using EventManagement.Domain.Entities;
using EventManagement.Domain.Enums;

namespace EventManagement.Application.Interfaces;

public interface ITokenService
{
    (string Token, DateTime ExpiresAt) GenerateToken(ApplicationUser user, IList<string> roles);
}

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterRequest request);
    Task<AuthResponse> LoginAsync(LoginRequest request);
    Task<string> ForgotPasswordAsync(ForgotPasswordRequest request);
    Task ResetPasswordAsync(ResetPasswordRequest request);
    Task<UserProfileDto> GetProfileAsync(string userId);
    Task<UserProfileDto> UpdateProfileAsync(string userId, UpdateProfileRequest request);
}

public interface IEventService
{
    Task<IReadOnlyList<EventResponse>> GetEventsAsync(EventFilterRequest filter, string? currentUserId = null, bool isAdmin = false);
    Task<IReadOnlyList<EventResponse>> GetOrganiserEventsAsync(string organiserId);
    Task<EventResponse> GetEventByIdAsync(int eventId);
    Task<EventResponse> CreateEventAsync(string organiserId, CreateEventRequest request);
    Task<EventResponse> UpdateEventAsync(int eventId, string actorId, bool isAdmin, UpdateEventRequest request);
    Task DeleteEventAsync(int eventId, string actorId, bool isAdmin);
    Task<EventResponse> PublishEventAsync(int eventId, string actorId, bool isAdmin);
    Task<EventResponse> CancelEventAsync(int eventId, string actorId, bool isAdmin);
    Task<IReadOnlyList<CategoryDto>> GetCategoriesAsync();
    Task<CategoryDto> CreateCategoryAsync(CreateCategoryRequest request);
    Task DeleteCategoryAsync(int categoryId);
}

public interface IBookingService
{
    Task<BookingResponse> BookEventAsync(string participantId, int eventId);
    Task<BookingResponse> CancelBookingAsync(int bookingId, string actorId, bool isAdminOrOrganiser);
    Task<IReadOnlyList<BookingResponse>> GetParticipantBookingsAsync(string participantId);
    Task<IReadOnlyList<BookingResponse>> GetEventBookingsAsync(int eventId, string actorId, bool isAdmin);
    Task<IReadOnlyList<BookingResponse>> GetAllBookingsAsync();
    Task<BookingResponse> MarkAttendanceAsync(int bookingId, bool checkedIn, string actorId, bool isAdmin);
    Task<BookingResponse> PromoteWaitlistBookingAsync(int bookingId, string actorId, bool isAdmin);
}

public interface INotificationService
{
    Task CreateNotificationAsync(string userId, int? eventId, NotificationType type, string title, string message);
    Task<IReadOnlyList<NotificationDto>> GetUserNotificationsAsync(string userId);
    Task MarkAsReadAsync(int notificationId, string userId);
    Task<int> SendUpcomingEventRemindersAsync(string? actorId = null);
}

public interface IAdminService
{
    Task<IReadOnlyList<UserProfileDto>> GetAllUsersAsync(string? roleFilter = null);
    Task<UserProfileDto> UpdateUserRoleAsync(string userId, string role);
    Task<UserProfileDto> SetUserBlockedAsync(string userId, bool isBlocked);
    Task<DashboardAnalyticsDto> GetDashboardAnalyticsAsync();
    Task<IReadOnlyList<AttendanceReportDto>> GetAttendanceReportsAsync();
    Task<IReadOnlyList<ApplicationSettingDto>> GetSettingsAsync();
    Task<ApplicationSettingDto> UpsertSettingAsync(UpdateSettingRequest request);
}
