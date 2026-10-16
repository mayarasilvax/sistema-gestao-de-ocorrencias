namespace GestorOcorrencias.Api.DTOs;

public class EnderecoRespostaDto
{
    public string? Cep { get; set; }

    public string Logradouro { get; set; } = string.Empty;

    public string? Numero { get; set; }

    public string? Complemento { get; set; }

    public string Bairro { get; set; } = string.Empty;

    public string Cidade { get; set; } = string.Empty;

    public string Uf { get; set; } = string.Empty;

    public string? PontoReferencia { get; set; }
}