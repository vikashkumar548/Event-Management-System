using EventManagement.Application.DTOs;
using EventManagement.Application.Exceptions;
using EventManagement.Application.Interfaces;
using EventManagement.Domain.Entities;
using EventManagement.Domain.Enums;
using EventManagement.Domain.Interfaces;

namespace EventManagement.Application.Services;

public class NotificationService : INotificationService
{
    private readonly IUnitOfWork _unitOfWork;

    public NotificationService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task CreateNotificationAsync(string userId, int? eventId, NotificationType type, string title, string message)
    {
        var notification = new Notification
        {
            UserId = userId,
            EventId = eventId,
            Type = type,
            Title = title,
            Message = message,
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        };

        await _unitOfWork.Notifications.AddAsync(notification);
        await _unitOfWork.SaveChangesAsync();
    }

    public async Task<IReadOnlyList<NotificationDto>> GetUserNotificationsAsync(string userId)
    {
        var list = await _unitOfWork.Notifications.FindAsync(n => n.UserId == userId);
        return list
            .OrderByDescending(n => n.CreatedAt)
            .Select(n => new NotificationDto(n.Id, n.EventId, n.Type.ToString(), n.Title, n.Message, n.IsRead, n.CreatedAt))
            .ToList();
    }

    public async Task MarkAsReadAsync(int notificationId, string userId)
    {
        var notification = await _unitOfWork.Notifications.GetByIdAsync(notificationId)
            ?? throw new NotFoundException("Notification not found.");

        if (notification.UserId != userId)
        {
            throw new ForbiddenException();
        }

        notification.IsRead = true;
        _unitOfWork.Notifications.Update(notification);
        await _unitOfWork.SaveChangesAsync();
    }

    public async Task<int> SendUpcomingEventRemindersAsync(string? actorId = null)
    {
        var now = DateTime.UtcNow;
        var windowEnd = now.AddHours(72);

        var upcomingEvents = await _unitOfWork.Events.FindAsync(
            e => e.Status == EventStatus.Published && e.StartDateTime >= now && e.StartDateTime <= windowEnd);

        var count = 0;
        foreach (var ev in upcomingEvents)
        {
            if (actorId is not null && ev.OrganiserId != actorId)
            {
                continue;
            }

            var bookings = await _unitOfWork.Bookings.FindAsync(
                b => b.EventId == ev.Id && b.Status == BookingStatus.Confirmed);

            foreach (var booking in bookings)
            {
                await _unitOfWork.Notifications.AddAsync(new Notification
                {
                    UserId = booking.ParticipantId,
                    EventId = ev.Id,
                    Type = NotificationType.EventReminder,
                    Title = $"Reminder: {ev.Title}",
                    Message = $"Your event '{ev.Title}' starts on {ev.StartDateTime:MMM dd, yyyy HH:mm} UTC at {ev.Venue}. Booking code: {booking.BookingCode}.",
                    IsRead = false,
                    CreatedAt = DateTime.UtcNow
                });
                count++;
            }
        }

        if (count > 0)
        {
            await _unitOfWork.SaveChangesAsync();
        }

        return count;
    }
}
