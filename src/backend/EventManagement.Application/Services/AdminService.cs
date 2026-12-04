using EventManagement.Application.DTOs;
using EventManagement.Application.Exceptions;
using EventManagement.Application.Interfaces;
using EventManagement.Domain.Entities;
using EventManagement.Domain.Enums;
using EventManagement.Domain.Interfaces;
using Microsoft.AspNetCore.Identity;

namespace EventManagement.Application.Services;

public class AdminService : IAdminService
{
    private static readonly HashSet<string> ValidRoles = new(StringComparer.OrdinalIgnoreCase)
    {
        "SuperAdmin",
        "EventOrganiser",
        "Participant"
    };

    private readonly UserManager<ApplicationUser> _userManager;
    private readonly RoleManager<IdentityRole> _roleManager;
    private readonly IUnitOfWork _unitOfWork;

    public AdminService(
        UserManager<ApplicationUser> userManager,
        RoleManager<IdentityRole> roleManager,
        IUnitOfWork unitOfWork)
    {
        _userManager = userManager;
        _roleManager = roleManager;
        _unitOfWork = unitOfWork;
    }

    public async Task<IReadOnlyList<UserProfileDto>> GetAllUsersAsync(string? roleFilter = null)
    {
        var users = _userManager.Users.OrderByDescending(u => u.CreatedAt).ToList();
        var result = new List<UserProfileDto>();

        foreach (var user in users)
        {
            var roles = await _userManager.GetRolesAsync(user);
            if (!string.IsNullOrWhiteSpace(roleFilter) &&
                !roles.Any(r => r.Equals(roleFilter.Trim(), StringComparison.OrdinalIgnoreCase)))
            {
                continue;
            }
            result.Add(AuthService.MapToProfile(user, roles));
        }

        return result;
    }

    public async Task<UserProfileDto> UpdateUserRoleAsync(string userId, string role)
    {
        var canonicalRole = ValidRoles.FirstOrDefault(r => r.Equals(role.Trim(), StringComparison.OrdinalIgnoreCase))
            ?? throw new AppException($"Invalid role '{role}'. Valid roles: SuperAdmin, EventOrganiser, Participant.");

        var user = await _userManager.FindByIdAsync(userId)
            ?? throw new NotFoundException("User not found.");

        if (!await _roleManager.RoleExistsAsync(canonicalRole))
        {
            await _roleManager.CreateAsync(new IdentityRole(canonicalRole));
        }

        var existingRoles = await _userManager.GetRolesAsync(user);
        if (existingRoles.Any())
        {
            await _userManager.RemoveFromRolesAsync(user, existingRoles);
        }

        await _userManager.AddToRoleAsync(user, canonicalRole);
        var updatedRoles = await _userManager.GetRolesAsync(user);
        return AuthService.MapToProfile(user, updatedRoles);
    }

    public async Task<UserProfileDto> SetUserBlockedAsync(string userId, bool isBlocked)
    {
        var user = await _userManager.FindByIdAsync(userId)
            ?? throw new NotFoundException("User not found.");

        user.IsBlocked = isBlocked;
        await _userManager.UpdateAsync(user);

        var roles = await _userManager.GetRolesAsync(user);
        return AuthService.MapToProfile(user, roles);
    }

    public async Task<DashboardAnalyticsDto> GetDashboardAnalyticsAsync()
    {
        var users = await GetAllUsersAsync();
        var totalOrganisers = users.Count(u => u.Roles.Contains("EventOrganiser"));
        var totalParticipants = users.Count(u => u.Roles.Contains("Participant"));

        var events = await _unitOfWork.Events.FindWithIncludesAsync(
            null, default, e => e.Category!, e => e.Organiser!, e => e.Bookings);

        var bookings = await _unitOfWork.Bookings.FindWithIncludesAsync(
            null, default, b => b.Event!, b => b.Participant!);

        var categories = await _unitOfWork.Categories.FindWithIncludesAsync(
            null, default, c => c.Events);

        var confirmedBookings = bookings.Where(b => b.Status == BookingStatus.Confirmed).ToList();
        var waitlistedCount = bookings.Count(b => b.Status == BookingStatus.Waitlisted);
        var checkedInCount = confirmedBookings.Count(b => b.CheckedIn);
        var totalRevenue = confirmedBookings.Sum(b => b.Event?.Price ?? 0);

        var categoryBreakdown = categories.Select(c =>
        {
            var catEventIds = c.Events.Select(e => e.Id).ToHashSet();
            var catBookingCount = confirmedBookings.Count(b => catEventIds.Contains(b.EventId));
            return new CategoryBreakdownDto(c.Name, c.ColorHex, c.Events.Count, catBookingCount);
        }).ToList();

        var attendanceReports = BuildAttendanceReports(events);

        var recentRegistrations = bookings
            .OrderByDescending(b => b.BookedAt)
            .Take(8)
            .Select(BookingService.MapToResponse)
            .ToList();

        return new DashboardAnalyticsDto(
            users.Count,
            totalOrganisers,
            totalParticipants,
            events.Count,
            events.Count(e => e.Status == EventStatus.Published),
            confirmedBookings.Count,
            waitlistedCount,
            checkedInCount,
            totalRevenue,
            categoryBreakdown,
            attendanceReports,
            recentRegistrations
        );
    }

    public async Task<IReadOnlyList<AttendanceReportDto>> GetAttendanceReportsAsync()
    {
        var events = await _unitOfWork.Events.FindWithIncludesAsync(
            null, default, e => e.Organiser!, e => e.Bookings);
        return BuildAttendanceReports(events);
    }

    public async Task<IReadOnlyList<ApplicationSettingDto>> GetSettingsAsync()
    {
        var settings = await _unitOfWork.Settings.GetAllAsync();
        return settings
            .OrderBy(s => s.Key)
            .Select(s => new ApplicationSettingDto(s.Id, s.Key, s.Value, s.Description, s.UpdatedAt))
            .ToList();
    }

    public async Task<ApplicationSettingDto> UpsertSettingAsync(UpdateSettingRequest request)
    {
        var key = request.Key.Trim();
        var existing = (await _unitOfWork.Settings.FindAsync(s => s.Key == key)).FirstOrDefault();

        if (existing is null)
        {
            existing = new ApplicationSetting
            {
                Key = key,
                Value = request.Value.Trim(),
                Description = request.Description?.Trim() ?? string.Empty,
                UpdatedAt = DateTime.UtcNow
            };
            await _unitOfWork.Settings.AddAsync(existing);
        }
        else
        {
            existing.Value = request.Value.Trim();
            if (!string.IsNullOrWhiteSpace(request.Description))
            {
                existing.Description = request.Description.Trim();
            }
            existing.UpdatedAt = DateTime.UtcNow;
            _unitOfWork.Settings.Update(existing);
        }

        await _unitOfWork.SaveChangesAsync();
        return new ApplicationSettingDto(existing.Id, existing.Key, existing.Value, existing.Description, existing.UpdatedAt);
    }

    private static List<AttendanceReportDto> BuildAttendanceReports(IReadOnlyList<Event> events)
    {
        return events
            .OrderByDescending(e => e.StartDateTime)
            .Select(ev =>
            {
                var confirmed = ev.Bookings.Count(b => b.Status == BookingStatus.Confirmed);
                var waitlisted = ev.Bookings.Count(b => b.Status == BookingStatus.Waitlisted);
                var checkedIn = ev.Bookings.Count(b => b.Status == BookingStatus.Confirmed && b.CheckedIn);
                var rate = confirmed > 0 ? Math.Round((double)checkedIn / confirmed * 100, 1) : 0;

                return new AttendanceReportDto(
                    ev.Id,
                    ev.Title,
                    ev.Organiser?.FullName ?? "Organiser",
                    ev.StartDateTime,
                    ev.Capacity,
                    confirmed,
                    waitlisted,
                    checkedIn,
                    rate
                );
            })
            .ToList();
    }
}
