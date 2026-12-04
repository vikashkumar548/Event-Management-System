using EventManagement.Domain.Entities;
using EventManagement.Domain.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace EventManagement.Infrastructure.Data;

public static class DbInitializer
{
    public static async Task SeedAsync(IServiceProvider serviceProvider, IConfiguration configuration)
    {
        using var scope = serviceProvider.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("DbInitializer");

        if (context.Database.IsSqlServer())
        {
            if (context.Database.GetMigrations().Any())
            {
                await context.Database.MigrateAsync();
            }
            else
            {
                await context.Database.EnsureCreatedAsync();
            }
        }
        else
        {
            await context.Database.EnsureCreatedAsync();
        }

        string[] roles = ["SuperAdmin", "EventOrganiser", "Participant"];
        foreach (var role in roles)
        {
            if (!await roleManager.RoleExistsAsync(role))
            {
                await roleManager.CreateAsync(new IdentityRole(role));
            }
        }

        var adminPassword = configuration["SeedUsers:SuperAdminPassword"];
        var organiserPassword = configuration["SeedUsers:OrganiserPassword"];
        var participantPassword = configuration["SeedUsers:ParticipantPassword"];

        ApplicationUser? organiser = null;
        ApplicationUser? participant1 = null;
        ApplicationUser? participant2 = null;

        if (!string.IsNullOrWhiteSpace(adminPassword))
        {
            await EnsureUserAsync(
                userManager,
                "admin@xyzevents.com",
                adminPassword,
                "Karan Sharma",
                "XYZ Events Pvt. Ltd.",
                "Platform Administrator",
                "Bengaluru",
                "SuperAdmin");
        }
        else
        {
            logger.LogInformation("SeedUsers:SuperAdminPassword not configured; skipping SuperAdmin seed.");
        }

        if (!string.IsNullOrWhiteSpace(organiserPassword))
        {
            organiser = await EnsureUserAsync(
                userManager,
                "organiser@xyzevents.com",
                organiserPassword,
                "Priya Nair",
                "XYZ Events Pvt. Ltd.",
                "Lead Event Organiser",
                "Mumbai",
                "EventOrganiser");
        }

        if (!string.IsNullOrWhiteSpace(participantPassword))
        {
            participant1 = await EnsureUserAsync(
                userManager,
                "participant@xyzevents.com",
                participantPassword,
                "Aarav Verma",
                "Wipro Technologies",
                "Full Stack Engineer",
                "Hyderabad",
                "Participant");

            participant2 = await EnsureUserAsync(
                userManager,
                "sneha@xyzevents.com",
                participantPassword,
                "Sneha Kulkarni",
                "XYZ Partner Labs",
                "Cloud Architect",
                "Pune",
                "Participant");
        }

        if (!await context.EventCategories.AnyAsync())
        {
            context.EventCategories.AddRange(
                new EventCategory { Name = "Tech Conference", Description = "Large-scale industry keynotes & summits", ColorHex = "#5B4FE9" },
                new EventCategory { Name = "Workshop", Description = "Hands-on technical labs and bootcamps", ColorHex = "#0EA5E9" },
                new EventCategory { Name = "Hackathon", Description = "24-hour and 48-hour innovation sprints", ColorHex = "#F97316" },
                new EventCategory { Name = "Webinar", Description = "Live virtual expert sessions", ColorHex = "#10B981" },
                new EventCategory { Name = "Cultural & Networking", Description = "Annual meetups and cultural fests", ColorHex = "#EC4899" }
            );
            await context.SaveChangesAsync();
        }

        if (!await context.Events.AnyAsync() && organiser is not null)
        {
            var categories = await context.EventCategories.ToListAsync();
            var confCat = categories.First(c => c.Name == "Tech Conference").Id;
            var workshopCat = categories.First(c => c.Name == "Workshop").Id;
            var hackCat = categories.First(c => c.Name == "Hackathon").Id;
            var webinarCat = categories.First(c => c.Name == "Webinar").Id;
            var culturalCat = categories.First(c => c.Name == "Cultural & Networking").Id;

            var events = new List<Event>
            {
                new()
                {
                    Title = "Global Tech Summit 2026",
                    Description = "Join industry leaders and innovators for a three-day exploration of the future of .NET, Cloud-Native AI, and sustainable enterprise computing.",
                    CategoryId = confCat,
                    OrganiserId = organiser.Id,
                    Mode = EventMode.Hybrid,
                    Venue = "XYZ Convention Center, Hall A",
                    City = "Bengaluru",
                    MeetingUrl = "https://meet.xyzevents.com/global-tech-summit",
                    StartDateTime = DateTime.UtcNow.AddDays(12),
                    EndDateTime = DateTime.UtcNow.AddDays(14),
                    Capacity = 150,
                    Price = 1499,
                    ThemeColor = "#5B4FE9",
                    IsFeatured = true,
                    Status = EventStatus.Published
                },
                new()
                {
                    Title = "ASP.NET Core & Azure Microservices Bootcamp",
                    Description = "Deep-dive hands-on workshop covering Clean Architecture, EF Core, GitHub Actions CI/CD, and Azure Container Apps.",
                    CategoryId = workshopCat,
                    OrganiserId = organiser.Id,
                    Mode = EventMode.InPerson,
                    Venue = "XYZ Innovation Hub, Tower B",
                    City = "Hyderabad",
                    StartDateTime = DateTime.UtcNow.AddDays(5),
                    EndDateTime = DateTime.UtcNow.AddDays(5).AddHours(6),
                    Capacity = 40,
                    Price = 0,
                    ThemeColor = "#0EA5E9",
                    IsFeatured = false,
                    Status = EventStatus.Published
                },
                new()
                {
                    Title = "XYZ AI & Cloud Hackathon 2026",
                    Description = "Build next-generation enterprise automation tools in 36 hours. Mentorship from senior architects and exciting prizes.",
                    CategoryId = hackCat,
                    OrganiserId = organiser.Id,
                    Mode = EventMode.InPerson,
                    Venue = "Tech Park Auditorium",
                    City = "Pune",
                    StartDateTime = DateTime.UtcNow.AddDays(19),
                    EndDateTime = DateTime.UtcNow.AddDays(21),
                    Capacity = 80,
                    Price = 0,
                    ThemeColor = "#F97316",
                    IsFeatured = false,
                    Status = EventStatus.Published
                },
                new()
                {
                    Title = "Zero-Trust Security & JWT Best Practices",
                    Description = "Interactive virtual masterclass on securing ASP.NET Identity APIs, role-based access, and Azure Key Vault.",
                    CategoryId = webinarCat,
                    OrganiserId = organiser.Id,
                    Mode = EventMode.Virtual,
                    Venue = "Online Stream",
                    City = "Remote",
                    MeetingUrl = "https://meet.xyzevents.com/zero-trust-jwt",
                    StartDateTime = DateTime.UtcNow.AddDays(2),
                    EndDateTime = DateTime.UtcNow.AddDays(2).AddHours(2),
                    Capacity = 2,
                    Price = 0,
                    ThemeColor = "#10B981",
                    IsFeatured = false,
                    Status = EventStatus.Published
                },
                new()
                {
                    Title = "Annual Engineering Excellence Mixer",
                    Description = "Celebrate milestones with keynote fireside chats, lightning talks, and evening cultural performances.",
                    CategoryId = culturalCat,
                    OrganiserId = organiser.Id,
                    Mode = EventMode.InPerson,
                    Venue = "Grand Meridian Ballroom",
                    City = "Mumbai",
                    StartDateTime = DateTime.UtcNow.AddDays(28),
                    EndDateTime = DateTime.UtcNow.AddDays(28).AddHours(5),
                    Capacity = 120,
                    Price = 499,
                    ThemeColor = "#EC4899",
                    IsFeatured = false,
                    Status = EventStatus.Published
                },
                new()
                {
                    Title = "React 19 Enterprise UI Architecture",
                    Description = "Draft curriculum for upcoming Q2 frontend modernization seminar.",
                    CategoryId = workshopCat,
                    OrganiserId = organiser.Id,
                    Mode = EventMode.Virtual,
                    Venue = "Online Stream",
                    City = "Remote",
                    StartDateTime = DateTime.UtcNow.AddDays(35),
                    EndDateTime = DateTime.UtcNow.AddDays(35).AddHours(3),
                    Capacity = 60,
                    Price = 299,
                    ThemeColor = "#5B4FE9",
                    IsFeatured = false,
                    Status = EventStatus.Draft
                }
            };

            context.Events.AddRange(events);
            await context.SaveChangesAsync();

            var summit = events[0];
            var webinar = events[3];

            if (participant1 is not null && participant2 is not null)
            {
                context.Bookings.AddRange(
                    new Booking
                    {
                        EventId = summit.Id,
                        ParticipantId = participant1.Id,
                        BookingCode = "XYZ-2026-SUM001",
                        Status = BookingStatus.Confirmed,
                        CheckedIn = true,
                        CheckedInAt = DateTime.UtcNow.AddHours(-3),
                        BookedAt = DateTime.UtcNow.AddDays(-2)
                    },
                    new Booking
                    {
                        EventId = summit.Id,
                        ParticipantId = participant2.Id,
                        BookingCode = "XYZ-2026-SUM002",
                        Status = BookingStatus.Confirmed,
                        CheckedIn = false,
                        BookedAt = DateTime.UtcNow.AddDays(-1)
                    },
                    new Booking
                    {
                        EventId = webinar.Id,
                        ParticipantId = participant1.Id,
                        BookingCode = "XYZ-2026-WEB001",
                        Status = BookingStatus.Confirmed,
                        CheckedIn = false,
                        BookedAt = DateTime.UtcNow.AddDays(-1)
                    },
                    new Booking
                    {
                        EventId = webinar.Id,
                        ParticipantId = participant2.Id,
                        BookingCode = "XYZ-2026-WEB002",
                        Status = BookingStatus.Confirmed,
                        CheckedIn = false,
                        BookedAt = DateTime.UtcNow.AddHours(-12)
                    }
                );

                context.Notifications.AddRange(
                    new Notification
                    {
                        UserId = participant1.Id,
                        EventId = summit.Id,
                        Type = NotificationType.BookingConfirmation,
                        Title = "Booking Confirmed: Global Tech Summit 2026",
                        Message = "Your pass XYZ-2026-SUM001 is confirmed for Global Tech Summit 2026 in Bengaluru.",
                        IsRead = false
                    },
                    new Notification
                    {
                        UserId = participant1.Id,
                        EventId = webinar.Id,
                        Type = NotificationType.EventReminder,
                        Title = "Upcoming Reminder: Zero-Trust Security & JWT Best Practices",
                        Message = "Starts in 2 days. Join link will be active 15 minutes before kickoff.",
                        IsRead = false
                    }
                );

                await context.SaveChangesAsync();
            }
        }

        if (!await context.ApplicationSettings.AnyAsync())
        {
            context.ApplicationSettings.AddRange(
                new ApplicationSetting { Key = "PlatformName", Value = "XYZ Events Platform", Description = "Display title across header and emails" },
                new ApplicationSetting { Key = "AutoPromoteWaitlist", Value = "true", Description = "Automatically promote next waitlisted participant on cancellation" },
                new ApplicationSetting { Key = "ReminderLeadHours", Value = "72", Description = "Hours before event start to trigger participant reminders" },
                new ApplicationSetting { Key = "AllowPublicOrganiserRegistration", Value = "true", Description = "Allow users to register directly as Event Organiser" }
            );
            await context.SaveChangesAsync();
        }
    }

    private static async Task<ApplicationUser> EnsureUserAsync(
        UserManager<ApplicationUser> userManager,
        string email,
        string password,
        string fullName,
        string organization,
        string jobTitle,
        string city,
        string role)
    {
        var user = await userManager.FindByEmailAsync(email);
        if (user is null)
        {
            user = new ApplicationUser
            {
                UserName = email,
                Email = email,
                FullName = fullName,
                Organization = organization,
                JobTitle = jobTitle,
                City = city,
                EmailConfirmed = true,
                CreatedAt = DateTime.UtcNow
            };
            var result = await userManager.CreateAsync(user, password);
            if (result.Succeeded)
            {
                await userManager.AddToRoleAsync(user, role);
            }
        }
        return user;
    }
}
