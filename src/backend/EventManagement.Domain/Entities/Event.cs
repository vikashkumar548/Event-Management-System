using EventManagement.Domain.Enums;

namespace EventManagement.Domain.Entities;

public class Event
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int CategoryId { get; set; }
    public EventCategory? Category { get; set; }

    public string OrganiserId { get; set; } = string.Empty;
    public ApplicationUser? Organiser { get; set; }

    public EventMode Mode { get; set; } = EventMode.InPerson;
    public string Venue { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string? MeetingUrl { get; set; }

    public DateTime StartDateTime { get; set; }
    public DateTime EndDateTime { get; set; }

    public int Capacity { get; set; }
    public decimal Price { get; set; }
    public string? BannerUrl { get; set; }
    public string ThemeColor { get; set; } = "#5B4FE9";
    public bool IsFeatured { get; set; }
    public EventStatus Status { get; set; } = EventStatus.Draft;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    public ICollection<Booking> Bookings { get; set; } = new List<Booking>();
}
