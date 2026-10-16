using System.ComponentModel.DataAnnotations;

namespace GestorOcorrencias.Api.DTOs;

public class RegistrarMarcadorDto
{
    [Required]
    public string Marcador { get; set; } = string.Empty;
}