using EventManagement.Domain.Entities;
using EventManagement.Infrastructure.Data;
using EventManagement.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;

namespace EventManagement.Tests;

internal static class TestDbHelper
{
    public static (ApplicationDbContext Context, UnitOfWork UnitOfWork) CreateInMemoryContext()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase($"TestDb_{Guid.NewGuid()}")
            .Options;

        var context = new ApplicationDbContext(options);
        return (context, new UnitOfWork(context));
    }

    public static async Task<(ApplicationUser Organiser, ApplicationUser Participant1, ApplicationUser Participant2, EventCategory Category)> SeedBasicsAsync(
        ApplicationDbContext context)
    {
        var organiser = new ApplicationUser
        {
            Id = "org-1",
            UserName = "org@xyzevents.com",
            Email = "org@xyzevents.com",
            FullName = "Priya Organiser"
        };
        var p1 = new ApplicationUser
        {
            Id = "part-1",
            UserName = "p1@xyzevents.com",
            Email = "p1@xyzevents.com",
            FullName = "Aarav Participant"
        };
        var p2 = new ApplicationUser
        {
            Id = "part-2",
            UserName = "p2@xyzevents.com",
            Email = "p2@xyzevents.com",
            FullName = "Sneha Participant"
        };
        var category = new EventCategory
        {
            Id = 1,
            Name = "Workshop",
            ColorHex = "#5B4FE9"
        };

        context.Users.AddRange(organiser, p1, p2);
        context.EventCategories.Add(category);
        await context.SaveChangesAsync();

        return (organiser, p1, p2, category);
    }
}
