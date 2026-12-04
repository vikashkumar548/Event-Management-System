namespace EventManagement.Application.DTOs;

public record RegisterRequest(
    string FullName,
    string Email,
    string Password,
    string? Organization,
    string? PhoneNumber,
    string? City,
    string Role = "Participant"
);

public record LoginRequest(string Email, string Password);

public record ForgotPasswordRequest(string Email);

public record ResetPasswordRequest(string Email, string Token, string NewPassword);

public record UpdateProfileRequest(
    string FullName,
    string? Organization,
    string? JobTitle,
    string? PhoneNumber,
    string? City,
    string? Bio
);

public record UserProfileDto(
    string Id,
    string FullName,
    string Email,
    string? Organization,
    string? JobTitle,
    string? PhoneNumber,
    string? City,
    string? Bio,
    bool IsBlocked,
    IReadOnlyList<string> Roles,
    DateTime CreatedAt
);

public record AuthResponse(
    string Token,
    DateTime ExpiresAt,
    UserProfileDto User
);
