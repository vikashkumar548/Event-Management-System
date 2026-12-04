using EventManagement.Application.Exceptions;
using EventManagement.Application.Services;
using EventManagement.Domain.Entities;
using EventManagement.Domain.Enums;
using Xunit;

namespace EventManagement.Tests;

public class BookingServiceTests
{
    [Fact]
    public async Task BookEventAsync_ShouldConfirmWhenSeatsAvailable_AndWaitlistWhenFull()
    {
        var (context, uow) = TestDbHelper.CreateInMemoryContext();
        var (org, p1, p2, cat) = await TestDbHelper.SeedBasicsAsync(context);

        var ev = new Event
        {
            Title = "Capacity 1 Event",
            Description = "Testing capacity and waitlist",
            CategoryId = cat.Id,
            OrganiserId = org.Id,
            Venue = "Room 101",
            City = "Bengaluru",
            StartDateTime = DateTime.UtcNow.AddDays(3),
            EndDateTime = DateTime.UtcNow.AddDays(3).AddHours(2),
            Capacity = 1,
            Status = EventStatus.Published
        };
        await uow.Events.AddAsync(ev);
        await uow.SaveChangesAsync();

        var notifications = new NotificationService(uow);
        var bookingService = new BookingService(uow, notifications);

        var first = await bookingService.BookEventAsync(p1.Id, ev.Id);
        var second = await bookingService.BookEventAsync(p2.Id, ev.Id);

        Assert.Equal("Confirmed", first.Status);
        Assert.Null(first.WaitlistPosition);
        Assert.Equal("Waitlisted", second.Status);
        Assert.Equal(1, second.WaitlistPosition);
    }

    [Fact]
    public async Task CancelBookingAsync_ShouldAutoPromoteFirstWaitlistedParticipant()
    {
        var (context, uow) = TestDbHelper.CreateInMemoryContext();
        var (org, p1, p2, cat) = await TestDbHelper.SeedBasicsAsync(context);

        var ev = new Event
        {
            Title = "Waitlist Promotion Event",
            Description = "Testing auto promotion",
            CategoryId = cat.Id,
            OrganiserId = org.Id,
            Venue = "Auditorium",
            City = "Pune",
            StartDateTime = DateTime.UtcNow.AddDays(4),
            EndDateTime = DateTime.UtcNow.AddDays(4).AddHours(3),
            Capacity = 1,
            Status = EventStatus.Published
        };
        await uow.Events.AddAsync(ev);
        await uow.SaveChangesAsync();

        var notifications = new NotificationService(uow);
        var bookingService = new BookingService(uow, notifications);

        var first = await bookingService.BookEventAsync(p1.Id, ev.Id);
        var second = await bookingService.BookEventAsync(p2.Id, ev.Id);

        await bookingService.CancelBookingAsync(first.Id, p1.Id, false);

        var p2Bookings = await bookingService.GetParticipantBookingsAsync(p2.Id);
        var promoted = Assert.Single(p2Bookings);
        Assert.Equal("Confirmed", promoted.Status);
        Assert.Null(promoted.WaitlistPosition);
        Assert.Equal(second.Id, promoted.Id);
    }

    [Fact]
    public async Task BookEventAsync_ShouldPreventDuplicateBooking()
    {
        var (context, uow) = TestDbHelper.CreateInMemoryContext();
        var (org, p1, _, cat) = await TestDbHelper.SeedBasicsAsync(context);

        var ev = new Event
        {
            Title = "Duplicate Guard Event",
            Description = "Test",
            CategoryId = cat.Id,
            OrganiserId = org.Id,
            Venue = "Hall B",
            City = "Mumbai",
            StartDateTime = DateTime.UtcNow.AddDays(2),
            EndDateTime = DateTime.UtcNow.AddDays(2).AddHours(1),
            Capacity = 10,
            Status = EventStatus.Published
        };
        await uow.Events.AddAsync(ev);
        await uow.SaveChangesAsync();

        var bookingService = new BookingService(uow, new NotificationService(uow));
        await bookingService.BookEventAsync(p1.Id, ev.Id);

        await Assert.ThrowsAsync<AppException>(() => bookingService.BookEventAsync(p1.Id, ev.Id));
    }
}
