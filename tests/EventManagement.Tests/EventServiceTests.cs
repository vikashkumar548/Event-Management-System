using EventManagement.Application.DTOs;
using EventManagement.Application.Exceptions;
using EventManagement.Application.Services;
using EventManagement.Domain.Enums;
using Xunit;

namespace EventManagement.Tests;

public class EventServiceTests
{
    [Fact]
    public async Task CreateAndPublishEventAsync_ShouldTransitionDraftToPublished()
    {
        var (context, uow) = TestDbHelper.CreateInMemoryContext();
        var (org, _, _, cat) = await TestDbHelper.SeedBasicsAsync(context);

        var eventService = new EventService(uow, new NotificationService(uow));

        var created = await eventService.CreateEventAsync(org.Id, new CreateEventRequest(
            "Cloud Native Day",
            "Full day Azure workshop",
            cat.Id,
            EventMode.Hybrid,
            "XYZ Hub",
            "Bengaluru",
            "https://meet.xyzevents.com/cloud",
            DateTime.UtcNow.AddDays(7),
            DateTime.UtcNow.AddDays(7).AddHours(5),
            50,
            0,
            null,
            "#5B4FE9",
            true,
            false));

        Assert.Equal("Draft", created.Status);
        Assert.Equal(50, created.AvailableSeats);

        var published = await eventService.PublishEventAsync(created.Id, org.Id, false);
        Assert.Equal("Published", published.Status);
    }

    [Fact]
    public async Task UpdateEventAsync_ShouldForbidNonOwnerNonAdmin()
    {
        var (context, uow) = TestDbHelper.CreateInMemoryContext();
        var (org, p1, _, cat) = await TestDbHelper.SeedBasicsAsync(context);

        var eventService = new EventService(uow, new NotificationService(uow));
        var created = await eventService.CreateEventAsync(org.Id, new CreateEventRequest(
            "Security Summit",
            "Desc",
            cat.Id,
            EventMode.Virtual,
            "Online",
            "Remote",
            null,
            DateTime.UtcNow.AddDays(5),
            DateTime.UtcNow.AddDays(5).AddHours(2),
            25,
            0,
            null));

        await Assert.ThrowsAsync<ForbiddenException>(() => eventService.UpdateEventAsync(
            created.Id,
            p1.Id,
            false,
            new UpdateEventRequest(
                "Hacked Title",
                "Desc",
                cat.Id,
                EventMode.Virtual,
                "Online",
                "Remote",
                null,
                DateTime.UtcNow.AddDays(5),
                DateTime.UtcNow.AddDays(5).AddHours(2),
                25,
                0,
                null,
                "#5B4FE9",
                false)));
    }
}
