using System.ComponentModel.DataAnnotations;

namespace GestorOcorrencias.Api.DTOs;

public class LoginRequestDto
{
    [Required]
    public string Identificador { get; set; } = string.Empty;

    [Required]
    public string Senha { get; set; } = string.Empty;
}

public class UsuarioSessaoDto
{
    public string Papel { get; set; } = string.Empty;
    public string Matricula { get; set; } = string.Empty;
    public string Nome { get; set; } = string.Empty;
    public string Patente { get; set; } = string.Empty;
    public string Quartel { get; set; } = string.Empty;
}

public class LoginResponseDto
{
    public string Token { get; set; } = string.Empty;

    public UsuarioSessaoDto Usuario { get; set; } = new();
}