using System.ComponentModel.DataAnnotations;

namespace GestorOcorrencias.Api.DTOs;

public class CriarOcorrenciaDto
{
    [Required]
    public string Origem { get; set; } = string.Empty;

    [Required]
    public string Natureza { get; set; } = string.Empty;

    [Required]
    public string Titulo { get; set; } = string.Empty;

    public string DescricaoInicial { get; set; } = string.Empty;

    [Required]
    public EnderecoDto Endereco { get; set; } = new();

    [Required]
    public string Gravidade { get; set; } = string.Empty;

    public List<string> ViaturasIds { get; set; } = new();

    public List<string> EquipeIds { get; set; } = new();
}