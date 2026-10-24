using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using GestorOcorrencias.Api.Data;
using GestorOcorrencias.Api.DTOs;
using GestorOcorrencias.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace GestorOcorrencias.Api.Controllers;

[ApiController]
[Route("auth")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IPasswordHasher<Usuario> _passwordHasher;
    private readonly IConfiguration _configuration;

    public AuthController(
        AppDbContext context,
        IPasswordHasher<Usuario> passwordHasher,
        IConfiguration configuration)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _configuration = configuration;
    }

    [HttpPost("login")]
    public async Task<ActionResult<LoginResponseDto>> Login(
        [FromBody] LoginRequestDto dto)
    {
        var usuario = await _context.Usuarios
            .FirstOrDefaultAsync(u =>
                u.Matricula == dto.Identificador && u.Ativo);

        if (usuario is null)
            return CredenciaisInvalidas();

        var resultado = _passwordHasher.VerifyHashedPassword(
            usuario,
            usuario.SenhaHash,
            dto.Senha
        );

        if (resultado == PasswordVerificationResult.Failed)
            return CredenciaisInvalidas();

        var chave = _configuration["Jwt:Key"]
            ?? throw new InvalidOperationException(
                "Chave JWT não configurada."
            );

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, usuario.Matricula),
            new(ClaimTypes.Name, usuario.Nome),
            new(ClaimTypes.Role, usuario.Papel)
        };

        var credenciais = new SigningCredentials(
            new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(chave)
            ),
            SecurityAlgorithms.HmacSha256
        );

        var token = new JwtSecurityToken(
            issuer: "GestorOcorrencias.Api",
            audience: "GestorOcorrencias.Frontend",
            claims: claims,
            expires: DateTime.UtcNow.AddHours(2),
            signingCredentials: credenciais
        );

        return Ok(new LoginResponseDto
        {
            Token = new JwtSecurityTokenHandler()
                .WriteToken(token),

            Usuario = new UsuarioSessaoDto
            {
                Matricula = usuario.Matricula,
                Nome = usuario.Nome,
                Patente = usuario.Patente,
                Quartel = usuario.Quartel,
                Papel = usuario.Papel
            }
        });
    }

    private UnauthorizedObjectResult CredenciaisInvalidas()
    {
        return Unauthorized(new
        {
            erro = new
            {
                codigo = "CREDENCIAIS_INVALIDAS",
                mensagem = "Identificador ou senha inválidos."
            }
        });
    }
}