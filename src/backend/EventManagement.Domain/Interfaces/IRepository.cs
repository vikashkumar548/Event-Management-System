using System.Linq.Expressions;

namespace EventManagement.Domain.Interfaces;

public interface IRepository<T> where T : class
{
    Task<T?> GetByIdAsync(int id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<T>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<T>> FindAsync(Expression<Func<T, bool>> predicate, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<T>> FindWithIncludesAsync(
        Expression<Func<T, bool>>? predicate,
        CancellationToken cancellationToken = default,
        params Expression<Func<T, object>>[] includes);
    Task<T?> FirstOrDefaultWithIncludesAsync(
        Expression<Func<T, bool>> predicate,
        CancellationToken cancellationToken = default,
        params Expression<Func<T, object>>[] includes);
    IQueryable<T> Query();
    Task AddAsync(T entity, CancellationToken cancellationToken = default);
    void Update(T entity);
    void Remove(T entity);
}

public interface IUnitOfWork : IDisposable
{
    IRepository<Entities.Event> Events { get; }
    IRepository<Entities.EventCategory> Categories { get; }
    IRepository<Entities.Booking> Bookings { get; }
    IRepository<Entities.Notification> Notifications { get; }
    IRepository<Entities.ApplicationSetting> Settings { get; }
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
