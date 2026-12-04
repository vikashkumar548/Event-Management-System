using EventManagement.Application.DTOs;
using EventManagement.Application.Exceptions;
using EventManagement.Application.Interfaces;
using EventManagement.Domain.Entities;
using EventManagement.Domain.Enums;
using EventManagement.Domain.Interfaces;

namespace EventManagement.Application.Services;

public class BookingService : IBookingService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly INotificationService _notificationService;

    public BookingService(IUnitOfWork unitOfWork, INotificationService notificationService)
    {
        _unitOfWork = unitOfWork;
        _notificationService = notificationService;
    }

    public async Task<BookingResponse> BookEventAsync(string participantId, int eventId)
    {
        var ev = await _unitOfWork.Events.FirstOrDefaultWithIncludesAsync(
            e => e.Id == eventId,
            default,
            e => e.Bookings)
            ?? throw new NotFoundException($"Event #{eventId} not found.");

        if (ev.Status != EventStatus.Published)
        {
            throw new AppException("Bookings are only allowed for published events.");
        }

        var existingActive = ev.Bookings.FirstOrDefault(
            b => b.ParticipantId == participantId && b.Status != BookingStatus.Cancelled);

        if (existingActive is not null)
        {
            throw new AppException($"You already have an active ({existingActive.Status}) booking for this event.");
        }

        var confirmedCount = ev.Bookings.Count(b => b.Status == BookingStatus.Confirmed);
        var isFull = confirmedCount >= ev.Capacity;

        int? waitlistPos = null;
        var status = BookingStatus.Confirmed;

        if (isFull)
        {
            status = BookingStatus.Waitlisted;
            var currentMax = ev.Bookings
                .Where(b => b.Status == BookingStatus.Waitlisted)
                .Select(b => b.WaitlistPosition ?? 0)
                .DefaultIfEmpty(0)
                .Max();
            waitlistPos = currentMax + 1;
        }

        var booking = new Booking
        {
            EventId = eventId,
            ParticipantId = participantId,
            BookingCode = $"XYZ-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}",
            Status = status,
            WaitlistPosition = waitlistPos,
            BookedAt = DateTime.UtcNow
        };

        await _unitOfWork.Bookings.AddAsync(booking);
        await _unitOfWork.SaveChangesAsync();

        if (status == BookingStatus.Confirmed)
        {
            await _notificationService.CreateNotificationAsync(
                participantId,
                eventId,
                NotificationType.BookingConfirmation,
                $"Booking Confirmed: {ev.Title}",
                $"Your seat for '{ev.Title}' on {ev.StartDateTime:MMM dd, yyyy} is confirmed. Pass code: {booking.BookingCode}.");
        }
        else
        {
            await _notificationService.CreateNotificationAsync(
                participantId,
                eventId,
                NotificationType.BookingConfirmation,
                $"Waitlisted (#{waitlistPos}): {ev.Title}",
                $"'{ev.Title}' is currently at full capacity. You are #{waitlistPos} on the waitlist (Ref: {booking.BookingCode}).");
        }

        var detailed = await _unitOfWork.Bookings.FirstOrDefaultWithIncludesAsync(
            b => b.Id == booking.Id,
            default,
            b => b.Event!,
            b => b.Participant!);

        return MapToResponse(detailed!);
    }

    public async Task<BookingResponse> CancelBookingAsync(int bookingId, string actorId, bool isAdminOrOrganiser)
    {
        var booking = await _unitOfWork.Bookings.FirstOrDefaultWithIncludesAsync(
            b => b.Id == bookingId,
            default,
            b => b.Event!,
            b => b.Participant!)
            ?? throw new NotFoundException($"Booking #{bookingId} not found.");

        if (!isAdminOrOrganiser && booking.ParticipantId != actorId && booking.Event?.OrganiserId != actorId)
        {
            throw new ForbiddenException();
        }

        if (booking.Status == BookingStatus.Cancelled)
        {
            throw new AppException("This booking is already cancelled.");
        }

        var wasConfirmed = booking.Status == BookingStatus.Confirmed;
        booking.Status = BookingStatus.Cancelled;
        booking.WaitlistPosition = null;
        booking.CancelledAt = DateTime.UtcNow;

        _unitOfWork.Bookings.Update(booking);
        await _unitOfWork.SaveChangesAsync();

        await _notificationService.CreateNotificationAsync(
            booking.ParticipantId,
            booking.EventId,
            NotificationType.CancellationAlert,
            $"Booking Cancelled: {booking.Event?.Title}",
            $"Your booking ({booking.BookingCode}) for '{booking.Event?.Title}' has been cancelled.");

        // Auto-promote first waitlisted participant if a confirmed seat freed up
        if (wasConfirmed)
        {
            await AutoPromoteNextWaitlistedAsync(booking.EventId, booking.Event?.Title ?? "Event");
        }

        return MapToResponse(booking);
    }

    public async Task<IReadOnlyList<BookingResponse>> GetParticipantBookingsAsync(string participantId)
    {
        var bookings = await _unitOfWork.Bookings.FindWithIncludesAsync(
            b => b.ParticipantId == participantId,
            default,
            b => b.Event!,
            b => b.Participant!);

        return bookings
            .OrderByDescending(b => b.BookedAt)
            .Select(MapToResponse)
            .ToList();
    }

    public async Task<IReadOnlyList<BookingResponse>> GetEventBookingsAsync(int eventId, string actorId, bool isAdmin)
    {
        var ev = await _unitOfWork.Events.GetByIdAsync(eventId)
            ?? throw new NotFoundException($"Event #{eventId} not found.");

        if (!isAdmin && ev.OrganiserId != actorId)
        {
            throw new ForbiddenException();
        }

        var bookings = await _unitOfWork.Bookings.FindWithIncludesAsync(
            b => b.EventId == eventId,
            default,
            b => b.Event!,
            b => b.Participant!);

        return bookings
            .OrderBy(b => b.Status)
            .ThenBy(b => b.WaitlistPosition ?? int.MaxValue)
            .ThenByDescending(b => b.BookedAt)
            .Select(MapToResponse)
            .ToList();
    }

    public async Task<IReadOnlyList<BookingResponse>> GetAllBookingsAsync()
    {
        var bookings = await _unitOfWork.Bookings.FindWithIncludesAsync(
            null,
            default,
            b => b.Event!,
            b => b.Participant!);

        return bookings
            .OrderByDescending(b => b.BookedAt)
            .Select(MapToResponse)
            .ToList();
    }

    public async Task<BookingResponse> MarkAttendanceAsync(int bookingId, bool checkedIn, string actorId, bool isAdmin)
    {
        var booking = await _unitOfWork.Bookings.FirstOrDefaultWithIncludesAsync(
            b => b.Id == bookingId,
            default,
            b => b.Event!,
            b => b.Participant!)
            ?? throw new NotFoundException($"Booking #{bookingId} not found.");

        if (!isAdmin && booking.Event?.OrganiserId != actorId)
        {
            throw new ForbiddenException();
        }

        if (booking.Status != BookingStatus.Confirmed)
        {
            throw new AppException("Only confirmed bookings can be checked in.");
        }

        booking.CheckedIn = checkedIn;
        booking.CheckedInAt = checkedIn ? DateTime.UtcNow : null;
        _unitOfWork.Bookings.Update(booking);
        await _unitOfWork.SaveChangesAsync();

        return MapToResponse(booking);
    }

    public async Task<BookingResponse> PromoteWaitlistBookingAsync(int bookingId, string actorId, bool isAdmin)
    {
        var booking = await _unitOfWork.Bookings.FirstOrDefaultWithIncludesAsync(
            b => b.Id == bookingId,
            default,
            b => b.Event!,
            b => b.Participant!)
            ?? throw new NotFoundException($"Booking #{bookingId} not found.");

        if (!isAdmin && booking.Event?.OrganiserId != actorId)
        {
            throw new ForbiddenException();
        }

        if (booking.Status != BookingStatus.Waitlisted)
        {
            throw new AppException("Only waitlisted bookings can be promoted.");
        }

        booking.Status = BookingStatus.Confirmed;
        booking.WaitlistPosition = null;
        _unitOfWork.Bookings.Update(booking);
        await _unitOfWork.SaveChangesAsync();

        await ReindexWaitlistAsync(booking.EventId);

        await _notificationService.CreateNotificationAsync(
            booking.ParticipantId,
            booking.EventId,
            NotificationType.WaitlistPromoted,
            $"Seat Confirmed: {booking.Event?.Title}",
            $"Good news! You have been promoted from the waitlist for '{booking.Event?.Title}'. Pass code: {booking.BookingCode}.");

        return MapToResponse(booking);
    }

    private async Task AutoPromoteNextWaitlistedAsync(int eventId, string eventTitle)
    {
        var waitlisted = await _unitOfWork.Bookings.FindAsync(
            b => b.EventId == eventId && b.Status == BookingStatus.Waitlisted);

        var next = waitlisted
            .OrderBy(b => b.WaitlistPosition ?? int.MaxValue)
            .ThenBy(b => b.BookedAt)
            .FirstOrDefault();

        if (next is null) return;

        next.Status = BookingStatus.Confirmed;
        next.WaitlistPosition = null;
        _unitOfWork.Bookings.Update(next);
        await _unitOfWork.SaveChangesAsync();

        await ReindexWaitlistAsync(eventId);

        await _notificationService.CreateNotificationAsync(
            next.ParticipantId,
            eventId,
            NotificationType.WaitlistPromoted,
            $"Waitlist Seat Confirmed: {eventTitle}",
            $"A seat opened up for '{eventTitle}' and your booking ({next.BookingCode}) is now Confirmed!");
    }

    private async Task ReindexWaitlistAsync(int eventId)
    {
        var remaining = (await _unitOfWork.Bookings.FindAsync(
            b => b.EventId == eventId && b.Status == BookingStatus.Waitlisted))
            .OrderBy(b => b.WaitlistPosition ?? int.MaxValue)
            .ThenBy(b => b.BookedAt)
            .ToList();

        for (var i = 0; i < remaining.Count; i++)
        {
            remaining[i].WaitlistPosition = i + 1;
            _unitOfWork.Bookings.Update(remaining[i]);
        }

        if (remaining.Count > 0)
        {
            await _unitOfWork.SaveChangesAsync();
        }
    }

    internal static BookingResponse MapToResponse(Booking b) =>
        new(
            b.Id,
            b.EventId,
            b.Event?.Title ?? string.Empty,
            b.Event?.Venue ?? string.Empty,
            b.Event?.City ?? string.Empty,
            b.Event?.Mode.ToString() ?? "InPerson",
            b.Event?.StartDateTime ?? DateTime.MinValue,
            b.Event?.EndDateTime ?? DateTime.MinValue,
            b.Event?.Price ?? 0,
            b.ParticipantId,
            b.Participant?.FullName ?? string.Empty,
            b.Participant?.Email ?? string.Empty,
            b.BookingCode,
            b.Status.ToString(),
            b.WaitlistPosition,
            b.CheckedIn,
            b.CheckedInAt,
            b.BookedAt,
            b.CancelledAt
        );
}
