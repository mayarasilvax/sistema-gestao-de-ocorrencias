using System.ComponentModel.DataAnnotations;

namespace GestorOcorrencias.Api.DTOs;

public class RegistrarMarcadorDto
{
    [Required]
    public string Tipo { get; set; } = string.Empty;
}