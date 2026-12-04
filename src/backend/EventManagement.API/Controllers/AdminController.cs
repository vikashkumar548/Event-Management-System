using EventManagement.Application.DTOs;
using EventManagement.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventManagement.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin")]
public class AdminController : ControllerBase
{
    private readonly IAdminService _adminService;

    public AdminController(IAdminService adminService)
    {
        _adminService = adminService;
    }

    [HttpGet("users")]
    public async Task<ActionResult<IReadOnlyList<UserProfileDto>>> GetAllUsers([FromQuery] string? role)
    {
        return Ok(await _adminService.GetAllUsersAsync(role));
    }

    [HttpPut("users/{userId}/role")]
    public async Task<ActionResult<UserProfileDto>> UpdateUserRole(string userId, [FromBody] RoleUpdateRequest request)
    {
        return Ok(await _adminService.UpdateUserRoleAsync(userId, request.Role));
    }

    [HttpPatch("users/{userId}/block")]
    public async Task<ActionResult<UserProfileDto>> SetUserBlocked(string userId, [FromBody] BlockUserRequest request)
    {
        return Ok(await _adminService.SetUserBlockedAsync(userId, request.IsBlocked));
    }

    [HttpGet("analytics")]
    public async Task<ActionResult<DashboardAnalyticsDto>> GetDashboardAnalytics()
    {
        return Ok(await _adminService.GetDashboardAnalyticsAsync());
    }

    [HttpGet("attendance-reports")]
    public async Task<ActionResult<IReadOnlyList<AttendanceReportDto>>> GetAttendanceReports()
    {
        return Ok(await _adminService.GetAttendanceReportsAsync());
    }

    [HttpGet("settings")]
    public async Task<ActionResult<IReadOnlyList<ApplicationSettingDto>>> GetSettings()
    {
        return Ok(await _adminService.GetSettingsAsync());
    }

    [HttpPut("settings")]
    public async Task<ActionResult<ApplicationSettingDto>> UpsertSetting([FromBody] UpdateSettingRequest request)
    {
        return Ok(await _adminService.UpsertSettingAsync(request));
    }
}
