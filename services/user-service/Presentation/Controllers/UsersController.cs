using Microsoft.AspNetCore.Mvc;
using UserService.Application.UseCases;

namespace UserService.Presentation.Controllers;

/// <summary>
/// Endpoints de usuário (camada de apresentação — só orquestra use cases).
/// </summary>
[ApiController]
[Route("users")]
public class UsersController : ControllerBase
{
    private readonly RegisterUserUseCase _registerUser;

    public UsersController(RegisterUserUseCase registerUser)
    {
        _registerUser = registerUser;
    }

    /// <summary>
    /// Registra um novo usuário e publica user.v1.registered (via Outbox).
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> Register([FromBody] RegisterUserUseCase.Input input, CancellationToken ct)
    {
        var result = await _registerUser.ExecuteAsync(input, ct);
        return Created($"/users/{result.UserId}", result);
    }

    [HttpGet("health")]
    public IActionResult Health() => Ok(new { status = "healthy", service = "user-service", time = DateTimeOffset.UtcNow });
}
