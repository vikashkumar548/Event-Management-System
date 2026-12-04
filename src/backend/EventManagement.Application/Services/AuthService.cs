using EventManagement.Application.DTOs;
using EventManagement.Application.Exceptions;
using EventManagement.Application.Interfaces;
using EventManagement.Domain.Entities;
using Microsoft.AspNetCore.Identity;

namespace EventManagement.Application.Services;

public class AuthService : IAuthService
{
    private static readonly HashSet<string> SelfRegistrableRoles = new(StringComparer.OrdinalIgnoreCase)
    {
        "Participant",
        "EventOrganiser"
    };

    private readonly UserManager<ApplicationUser> _userManager;
    private readonly RoleManager<IdentityRole> _roleManager;
    private readonly ITokenService _tokenService;

    public AuthService(
        UserManager<ApplicationUser> userManager,
        RoleManager<IdentityRole> roleManager,
        ITokenService tokenService)
    {
        _userManager = userManager;
        _roleManager = roleManager;
        _tokenService = tokenService;
    }

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request)
    {
        var existingUser = await _userManager.FindByEmailAsync(request.Email);
        if (existingUser is not null)
        {
            throw new AppException("An account with this email already exists.");
        }

        var role = SelfRegistrableRoles.Contains(request.Role)
            ? (request.Role.Equals("EventOrganiser", StringComparison.OrdinalIgnoreCase) ? "EventOrganiser" : "Participant")
            : "Participant";

        if (!await _roleManager.RoleExistsAsync(role))
        {
            await _roleManager.CreateAsync(new IdentityRole(role));
        }

        var user = new ApplicationUser
        {
            UserName = request.Email.Trim().ToLowerInvariant(),
            Email = request.Email.Trim().ToLowerInvariant(),
            FullName = request.FullName.Trim(),
            Organization = request.Organization?.Trim(),
            PhoneNumber = request.PhoneNumber?.Trim(),
            City = request.City?.Trim(),
            EmailConfirmed = true,
            CreatedAt = DateTime.UtcNow
        };

        var createResult = await _userManager.CreateAsync(user, request.Password);
        if (!createResult.Succeeded)
        {
            var errors = string.Join("; ", createResult.Errors.Select(e => e.Description));
            throw new AppException(errors);
        }

        await _userManager.AddToRoleAsync(user, role);
        var roles = await _userManager.GetRolesAsync(user);
        var (token, expiresAt) = _tokenService.GenerateToken(user, roles);

        return new AuthResponse(token, expiresAt, MapToProfile(user, roles));
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email.Trim());
        if (user is null || !await _userManager.CheckPasswordAsync(user, request.Password))
        {
            throw new AppException("Invalid email or password.", 401);
        }

        if (user.IsBlocked)
        {
            throw new ForbiddenException("Your account has been blocked by the administrator.");
        }

        var roles = await _userManager.GetRolesAsync(user);
        var (token, expiresAt) = _tokenService.GenerateToken(user, roles);

        return new AuthResponse(token, expiresAt, MapToProfile(user, roles));
    }

    public async Task<string> ForgotPasswordAsync(ForgotPasswordRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email.Trim());
        if (user is null)
        {
            // Return generic message without leaking user existence in production; token returned for demo testing.
            throw new NotFoundException("No account found with that email address.");
        }

        return await _userManager.GeneratePasswordResetTokenAsync(user);
    }

    public async Task ResetPasswordAsync(ResetPasswordRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email.Trim())
            ?? throw new NotFoundException("Account not found.");

        var result = await _userManager.ResetPasswordAsync(user, request.Token, request.NewPassword);
        if (!result.Succeeded)
        {
            throw new AppException(string.Join("; ", result.Errors.Select(e => e.Description)));
        }
    }

    public async Task<UserProfileDto> GetProfileAsync(string userId)
    {
        var user = await _userManager.FindByIdAsync(userId)
            ?? throw new NotFoundException("User not found.");
        var roles = await _userManager.GetRolesAsync(user);
        return MapToProfile(user, roles);
    }

    public async Task<UserProfileDto> UpdateProfileAsync(string userId, UpdateProfileRequest request)
    {
        var user = await _userManager.FindByIdAsync(userId)
            ?? throw new NotFoundException("User not found.");

        user.FullName = request.FullName.Trim();
        user.Organization = request.Organization?.Trim();
        user.JobTitle = request.JobTitle?.Trim();
        user.PhoneNumber = request.PhoneNumber?.Trim();
        user.City = request.City?.Trim();
        user.Bio = request.Bio?.Trim();

        var result = await _userManager.UpdateAsync(user);
        if (!result.Succeeded)
        {
            throw new AppException(string.Join("; ", result.Errors.Select(e => e.Description)));
        }

        var roles = await _userManager.GetRolesAsync(user);
        return MapToProfile(user, roles);
    }

    internal static UserProfileDto MapToProfile(ApplicationUser user, IList<string> roles) =>
        new(
            user.Id,
            user.FullName,
            user.Email ?? string.Empty,
            user.Organization,
            user.JobTitle,
            user.PhoneNumber,
            user.City,
            user.Bio,
            user.IsBlocked,
            roles.ToList(),
            user.CreatedAt
        );
}
