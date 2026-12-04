using EventManagement.Application.DTOs;
using EventManagement.Application.Exceptions;
using EventManagement.Application.Interfaces;
using EventManagement.Domain.Entities;
using EventManagement.Domain.Enums;
using EventManagement.Domain.Interfaces;

namespace EventManagement.Application.Services;

public class EventService : IEventService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly INotificationService _notificationService;

    public EventService(IUnitOfWork unitOfWork, INotificationService notificationService)
    {
        _unitOfWork = unitOfWork;
        _notificationService = notificationService;
    }

    public async Task<IReadOnlyList<EventResponse>> GetEventsAsync(EventFilterRequest filter, string? currentUserId = null, bool isAdmin = false)
    {
        var events = await _unitOfWork.Events.FindWithIncludesAsync(
            null,
            default,
            e => e.Category!,
            e => e.Organiser!,
            e => e.Bookings);

        IEnumerable<Event> query = events;

        if (!filter.IncludeAllStatuses || !isAdmin)
        {
            if (filter.Status.HasValue && isAdmin)
            {
                query = query.Where(e => e.Status == filter.Status.Value);
            }
            else if (currentUserId is not null && filter.IncludeAllStatuses)
            {
                query = query.Where(e => e.Status == EventStatus.Published || e.OrganiserId == currentUserId);
            }
            else
            {
                query = query.Where(e => e.Status == EventStatus.Published);
            }
        }
        else if (filter.Status.HasValue)
        {
            query = query.Where(e => e.Status == filter.Status.Value);
        }

        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var term = filter.Search.Trim().ToLowerInvariant();
            query = query.Where(e =>
                e.Title.ToLowerInvariant().Contains(term) ||
                e.Description.ToLowerInvariant().Contains(term) ||
                e.Venue.ToLowerInvariant().Contains(term) ||
                e.City.ToLowerInvariant().Contains(term));
        }

        if (filter.CategoryId.HasValue)
        {
            query = query.Where(e => e.CategoryId == filter.CategoryId.Value);
        }

        if (!string.IsNullOrWhiteSpace(filter.City) && !filter.City.Equals("All", StringComparison.OrdinalIgnoreCase))
        {
            query = query.Where(e => e.City.Equals(filter.City.Trim(), StringComparison.OrdinalIgnoreCase));
        }

        if (filter.Mode.HasValue)
        {
            query = query.Where(e => e.Mode == filter.Mode.Value);
        }

        if (!string.IsNullOrWhiteSpace(filter.PriceFilter))
        {
            if (filter.PriceFilter.Equals("Free", StringComparison.OrdinalIgnoreCase))
                query = query.Where(e => e.Price == 0);
            else if (filter.PriceFilter.Equals("Paid", StringComparison.OrdinalIgnoreCase))
                query = query.Where(e => e.Price > 0);
        }

        return query
            .OrderByDescending(e => e.IsFeatured)
            .ThenBy(e => e.StartDateTime)
            .Select(MapToResponse)
            .ToList();
    }

    public async Task<IReadOnlyList<EventResponse>> GetOrganiserEventsAsync(string organiserId)
    {
        var events = await _unitOfWork.Events.FindWithIncludesAsync(
            e => e.OrganiserId == organiserId,
            default,
            e => e.Category!,
            e => e.Organiser!,
            e => e.Bookings);

        return events
            .OrderByDescending(e => e.CreatedAt)
            .Select(MapToResponse)
            .ToList();
    }

    public async Task<EventResponse> GetEventByIdAsync(int eventId)
    {
        var ev = await _unitOfWork.Events.FirstOrDefaultWithIncludesAsync(
            e => e.Id == eventId,
            default,
            e => e.Category!,
            e => e.Organiser!,
            e => e.Bookings)
            ?? throw new NotFoundException($"Event #{eventId} not found.");

        return MapToResponse(ev);
    }

    public async Task<EventResponse> CreateEventAsync(string organiserId, CreateEventRequest request)
    {
        ValidateEventDatesAndCapacity(request.StartDateTime, request.EndDateTime, request.Capacity, request.Price);

        var category = await _unitOfWork.Categories.GetByIdAsync(request.CategoryId)
            ?? throw new NotFoundException($"Category #{request.CategoryId} not found.");

        var entity = new Event
        {
            Title = request.Title.Trim(),
            Description = request.Description.Trim(),
            CategoryId = category.Id,
            OrganiserId = organiserId,
            Mode = request.Mode,
            Venue = request.Venue.Trim(),
            City = request.City.Trim(),
            MeetingUrl = request.MeetingUrl?.Trim(),
            StartDateTime = request.StartDateTime,
            EndDateTime = request.EndDateTime,
            Capacity = request.Capacity,
            Price = request.Price,
            BannerUrl = request.BannerUrl?.Trim(),
            ThemeColor = string.IsNullOrWhiteSpace(request.ThemeColor) ? "#5B4FE9" : request.ThemeColor.Trim(),
            IsFeatured = request.IsFeatured,
            Status = request.PublishImmediately ? EventStatus.Published : EventStatus.Draft,
            CreatedAt = DateTime.UtcNow
        };

        await _unitOfWork.Events.AddAsync(entity);
        await _unitOfWork.SaveChangesAsync();

        return await GetEventByIdAsync(entity.Id);
    }

    public async Task<EventResponse> UpdateEventAsync(int eventId, string actorId, bool isAdmin, UpdateEventRequest request)
    {
        ValidateEventDatesAndCapacity(request.StartDateTime, request.EndDateTime, request.Capacity, request.Price);

        var entity = await _unitOfWork.Events.GetByIdAsync(eventId)
            ?? throw new NotFoundException($"Event #{eventId} not found.");

        if (!isAdmin && entity.OrganiserId != actorId)
        {
            throw new ForbiddenException("Only the event organiser or Super Admin can update this event.");
        }

        _ = await _unitOfWork.Categories.GetByIdAsync(request.CategoryId)
            ?? throw new NotFoundException($"Category #{request.CategoryId} not found.");

        entity.Title = request.Title.Trim();
        entity.Description = request.Description.Trim();
        entity.CategoryId = request.CategoryId;
        entity.Mode = request.Mode;
        entity.Venue = request.Venue.Trim();
        entity.City = request.City.Trim();
        entity.MeetingUrl = request.MeetingUrl?.Trim();
        entity.StartDateTime = request.StartDateTime;
        entity.EndDateTime = request.EndDateTime;
        entity.Capacity = request.Capacity;
        entity.Price = request.Price;
        entity.BannerUrl = request.BannerUrl?.Trim();
        entity.ThemeColor = string.IsNullOrWhiteSpace(request.ThemeColor) ? entity.ThemeColor : request.ThemeColor.Trim();
        entity.IsFeatured = request.IsFeatured;
        entity.UpdatedAt = DateTime.UtcNow;

        _unitOfWork.Events.Update(entity);
        await _unitOfWork.SaveChangesAsync();

        return await GetEventByIdAsync(entity.Id);
    }

    public async Task DeleteEventAsync(int eventId, string actorId, bool isAdmin)
    {
        var entity = await _unitOfWork.Events.GetByIdAsync(eventId)
            ?? throw new NotFoundException($"Event #{eventId} not found.");

        if (!isAdmin && entity.OrganiserId != actorId)
        {
            throw new ForbiddenException("Only the event organiser or Super Admin can delete this event.");
        }

        _unitOfWork.Events.Remove(entity);
        await _unitOfWork.SaveChangesAsync();
    }

    public async Task<EventResponse> PublishEventAsync(int eventId, string actorId, bool isAdmin)
    {
        var entity = await _unitOfWork.Events.GetByIdAsync(eventId)
            ?? throw new NotFoundException($"Event #{eventId} not found.");

        if (!isAdmin && entity.OrganiserId != actorId)
        {
            throw new ForbiddenException();
        }

        if (entity.Status == EventStatus.Cancelled)
        {
            throw new AppException("Cancelled events cannot be published directly.");
        }

        entity.Status = EventStatus.Published;
        entity.UpdatedAt = DateTime.UtcNow;
        _unitOfWork.Events.Update(entity);
        await _unitOfWork.SaveChangesAsync();

        return await GetEventByIdAsync(entity.Id);
    }

    public async Task<EventResponse> CancelEventAsync(int eventId, string actorId, bool isAdmin)
    {
        var entity = await _unitOfWork.Events.FirstOrDefaultWithIncludesAsync(
            e => e.Id == eventId,
            default,
            e => e.Bookings)
            ?? throw new NotFoundException($"Event #{eventId} not found.");

        if (!isAdmin && entity.OrganiserId != actorId)
        {
            throw new ForbiddenException();
        }

        entity.Status = EventStatus.Cancelled;
        entity.UpdatedAt = DateTime.UtcNow;
        _unitOfWork.Events.Update(entity);
        await _unitOfWork.SaveChangesAsync();

        foreach (var booking in entity.Bookings.Where(b => b.Status != BookingStatus.Cancelled))
        {
            await _notificationService.CreateNotificationAsync(
                booking.ParticipantId,
                entity.Id,
                NotificationType.CancellationAlert,
                $"Event Cancelled: {entity.Title}",
                $"We regret to inform you that '{entity.Title}' scheduled for {entity.StartDateTime:MMM dd, yyyy} has been cancelled.");
        }

        return await GetEventByIdAsync(entity.Id);
    }

    public async Task<IReadOnlyList<CategoryDto>> GetCategoriesAsync()
    {
        var categories = await _unitOfWork.Categories.FindWithIncludesAsync(null, default, c => c.Events);
        return categories
            .OrderBy(c => c.Name)
            .Select(c => new CategoryDto(c.Id, c.Name, c.Description, c.ColorHex, c.Events.Count))
            .ToList();
    }

    public async Task<CategoryDto> CreateCategoryAsync(CreateCategoryRequest request)
    {
        var existing = await _unitOfWork.Categories.FindAsync(
            c => c.Name.ToLower() == request.Name.Trim().ToLower());
        if (existing.Any())
        {
            throw new AppException("A category with this name already exists.");
        }

        var category = new EventCategory
        {
            Name = request.Name.Trim(),
            Description = request.Description?.Trim(),
            ColorHex = string.IsNullOrWhiteSpace(request.ColorHex) ? "#5B4FE9" : request.ColorHex.Trim(),
            CreatedAt = DateTime.UtcNow
        };

        await _unitOfWork.Categories.AddAsync(category);
        await _unitOfWork.SaveChangesAsync();

        return new CategoryDto(category.Id, category.Name, category.Description, category.ColorHex, 0);
    }

    public async Task DeleteCategoryAsync(int categoryId)
    {
        var category = await _unitOfWork.Categories.FirstOrDefaultWithIncludesAsync(
            c => c.Id == categoryId,
            default,
            c => c.Events)
            ?? throw new NotFoundException($"Category #{categoryId} not found.");

        if (category.Events.Any())
        {
            throw new AppException("Cannot delete a category that is currently assigned to events.");
        }

        _unitOfWork.Categories.Remove(category);
        await _unitOfWork.SaveChangesAsync();
    }

    private static void ValidateEventDatesAndCapacity(DateTime start, DateTime end, int capacity, decimal price)
    {
        if (end <= start)
            throw new AppException("Event end date/time must be after start date/time.");
        if (capacity <= 0)
            throw new AppException("Capacity must be at least 1.");
        if (price < 0)
            throw new AppException("Price cannot be negative.");
    }

    internal static EventResponse MapToResponse(Event ev)
    {
        var confirmed = ev.Bookings.Count(b => b.Status == BookingStatus.Confirmed);
        var waitlisted = ev.Bookings.Count(b => b.Status == BookingStatus.Waitlisted);
        var checkedIn = ev.Bookings.Count(b => b.Status == BookingStatus.Confirmed && b.CheckedIn);
        var available = Math.Max(0, ev.Capacity - confirmed);

        return new EventResponse(
            ev.Id,
            ev.Title,
            ev.Description,
            ev.CategoryId,
            ev.Category?.Name ?? "General",
            ev.Category?.ColorHex ?? "#5B4FE9",
            ev.OrganiserId,
            ev.Organiser?.FullName ?? "Organiser",
            ev.Mode.ToString(),
            ev.Venue,
            ev.City,
            ev.MeetingUrl,
            ev.StartDateTime,
            ev.EndDateTime,
            ev.Capacity,
            confirmed,
            waitlisted,
            available,
            checkedIn,
            ev.Price,
            ev.BannerUrl,
            ev.ThemeColor,
            ev.IsFeatured,
            ev.Status.ToString(),
            ev.CreatedAt
        );
    }
}
