using System.ComponentModel.DataAnnotations;

namespace GestorOcorrencias.Api.DTOs;

public class EnderecoDto
{
    public string? Cep { get; set; }
    [Required, StringLength(200, MinimumLength = 3)]
    public string Logradouro { get; set; } = string.Empty;
    public string? Numero { get; set; }
    public string? Complemento { get; set; }
    [Required, StringLength(120, MinimumLength = 2)]
    public string Bairro { get; set; } = string.Empty;
    [Required, StringLength(120, MinimumLength = 2)]
    public string Cidade { get; set; } = string.Empty;
    [Required, RegularExpression("(?i)^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$")]
    public string Uf { get; set; } = string.Empty;
    public string? PontoReferencia { get; set; }
}