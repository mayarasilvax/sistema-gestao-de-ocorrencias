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
    public string Logradouro { get; set; } = string.Empty;

    [Required]
    public string NumeroEndereco { get; set; } = string.Empty;

    [Required]
    public string Bairro { get; set; } = string.Empty;

    [Required]
    public string Cidade { get; set; } = string.Empty;

    [Required]
    public string Uf { get; set; } = string.Empty;
}