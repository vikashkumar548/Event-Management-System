using System.Security.Claims;
using EventManagement.Application.DTOs;
using EventManagement.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventManagement.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class BookingsController : ControllerBase
{
    private readonly IBookingService _bookingService;

    public BookingsController(IBookingService bookingService)
    {
        _bookingService = bookingService;
    }

    [HttpPost]
    public async Task<ActionResult<BookingResponse>> BookEvent([FromBody] CreateBookingRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        return Ok(await _bookingService.BookEventAsync(userId, request.EventId));
    }

    [HttpPost("{id:int}/cancel")]
    public async Task<ActionResult<BookingResponse>> CancelBooking(int id)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var isAdminOrOrg = User.IsInRole("SuperAdmin") || User.IsInRole("EventOrganiser");
        return Ok(await _bookingService.CancelBookingAsync(id, userId, isAdminOrOrg));
    }

    [HttpGet("my")]
    public async Task<ActionResult<IReadOnlyList<BookingResponse>>> GetMyBookings()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        return Ok(await _bookingService.GetParticipantBookingsAsync(userId));
    }

    [HttpGet("event/{eventId:int}")]
    [Authorize(Roles = "EventOrganiser,SuperAdmin")]
    public async Task<ActionResult<IReadOnlyList<BookingResponse>>> GetEventBookings(int eventId)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var isAdmin = User.IsInRole("SuperAdmin");
        return Ok(await _bookingService.GetEventBookingsAsync(eventId, userId, isAdmin));
    }

    [HttpGet]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<ActionResult<IReadOnlyList<BookingResponse>>> GetAllBookings()
    {
        return Ok(await _bookingService.GetAllBookingsAsync());
    }

    [HttpPatch("{id:int}/attendance")]
    [Authorize(Roles = "EventOrganiser,SuperAdmin")]
    public async Task<ActionResult<BookingResponse>> MarkAttendance(int id, [FromBody] AttendanceUpdateRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var isAdmin = User.IsInRole("SuperAdmin");
        return Ok(await _bookingService.MarkAttendanceAsync(id, request.CheckedIn, userId, isAdmin));
    }

    [HttpPost("{id:int}/promote")]
    [Authorize(Roles = "EventOrganiser,SuperAdmin")]
    public async Task<ActionResult<BookingResponse>> PromoteWaitlist(int id)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var isAdmin = User.IsInRole("SuperAdmin");
        return Ok(await _bookingService.PromoteWaitlistBookingAsync(id, userId, isAdmin));
    }
}
