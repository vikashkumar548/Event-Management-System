using System.Security.Claims;
using EventManagement.Application.DTOs;
using EventManagement.Application.Interfaces;
using EventManagement.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventManagement.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EventsController : ControllerBase
{
    private readonly IEventService _eventService;

    public EventsController(IEventService eventService)
    {
        _eventService = eventService;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<EventResponse>>> GetEvents(
        [FromQuery] string? search,
        [FromQuery] int? categoryId,
        [FromQuery] string? city,
        [FromQuery] EventMode? mode,
        [FromQuery] string? priceFilter,
        [FromQuery] EventStatus? status,
        [FromQuery] bool includeAllStatuses = false)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var isAdmin = User.IsInRole("SuperAdmin");
        var filter = new EventFilterRequest(search, categoryId, city, mode, priceFilter, status, includeAllStatuses);
        return Ok(await _eventService.GetEventsAsync(filter, userId, isAdmin));
    }

    [HttpGet("my")]
    [Authorize(Roles = "EventOrganiser,SuperAdmin")]
    public async Task<ActionResult<IReadOnlyList<EventResponse>>> GetMyEvents()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        return Ok(await _eventService.GetOrganiserEventsAsync(userId));
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<EventResponse>> GetEvent(int id)
    {
        return Ok(await _eventService.GetEventByIdAsync(id));
    }

    [HttpPost]
    [Authorize(Roles = "EventOrganiser,SuperAdmin")]
    public async Task<ActionResult<EventResponse>> CreateEvent([FromBody] CreateEventRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var created = await _eventService.CreateEventAsync(userId, request);
        return CreatedAtAction(nameof(GetEvent), new { id = created.Id }, created);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "EventOrganiser,SuperAdmin")]
    public async Task<ActionResult<EventResponse>> UpdateEvent(int id, [FromBody] UpdateEventRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var isAdmin = User.IsInRole("SuperAdmin");
        return Ok(await _eventService.UpdateEventAsync(id, userId, isAdmin, request));
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "EventOrganiser,SuperAdmin")]
    public async Task<IActionResult> DeleteEvent(int id)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var isAdmin = User.IsInRole("SuperAdmin");
        await _eventService.DeleteEventAsync(id, userId, isAdmin);
        return NoContent();
    }

    [HttpPost("{id:int}/publish")]
    [Authorize(Roles = "EventOrganiser,SuperAdmin")]
    public async Task<ActionResult<EventResponse>> PublishEvent(int id)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var isAdmin = User.IsInRole("SuperAdmin");
        return Ok(await _eventService.PublishEventAsync(id, userId, isAdmin));
    }

    [HttpPost("{id:int}/cancel")]
    [Authorize(Roles = "EventOrganiser,SuperAdmin")]
    public async Task<ActionResult<EventResponse>> CancelEvent(int id)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var isAdmin = User.IsInRole("SuperAdmin");
        return Ok(await _eventService.CancelEventAsync(id, userId, isAdmin));
    }

    [HttpGet("categories")]
    public async Task<ActionResult<IReadOnlyList<CategoryDto>>> GetCategories()
    {
        return Ok(await _eventService.GetCategoriesAsync());
    }

    [HttpPost("categories")]
    [Authorize(Roles = "EventOrganiser,SuperAdmin")]
    public async Task<ActionResult<CategoryDto>> CreateCategory([FromBody] CreateCategoryRequest request)
    {
        return Ok(await _eventService.CreateCategoryAsync(request));
    }

    [HttpDelete("categories/{categoryId:int}")]
    [Authorize(Roles = "EventOrganiser,SuperAdmin")]
    public async Task<IActionResult> DeleteCategory(int categoryId)
    {
        await _eventService.DeleteCategoryAsync(categoryId);
        return NoContent();
    }
}
