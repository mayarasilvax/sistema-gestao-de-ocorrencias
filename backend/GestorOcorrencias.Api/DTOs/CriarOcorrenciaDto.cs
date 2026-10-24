using System.ComponentModel.DataAnnotations;

namespace GestorOcorrencias.Api.DTOs;

public class SolicitanteDto
{
    [StringLength(120)]
    public string? Nome { get; set; }
    [StringLength(20)]
    public string? Telefone { get; set; }
}

public class CriarOcorrenciaDto
{
    public SolicitanteDto? Solicitante { get; set; }
    [Required]
    [RegularExpression("^(RADIO|TELEFONE|PRESENCIAL|APP_190)$")]
    public string Origem { get; set; } = string.Empty;

    [Required]
    [RegularExpression("^(INCENDIO_RESIDENCIAL|INCENDIO_VEICULAR|INCENDIO_VEGETACAO|RESGATE_VEICULAR|ATENDIMENTO_PRE_HOSPITALAR|SALVAMENTO_ALTURA|SALVAMENTO_AQUATICO|CAPTURA_ANIMAL|PRODUTO_PERIGOSO|DESABAMENTO|OUTROS)$")]
    public string Natureza { get; set; } = string.Empty;

    [Required]
    [StringLength(200, MinimumLength = 3)]
    public string Titulo { get; set; } = string.Empty;

    [StringLength(2000)]
    public string DescricaoInicial { get; set; } = string.Empty;

    [Required]
    public EnderecoDto Endereco { get; set; } = new();

    [Required]
    [RegularExpression("^(BAIXA|MEDIA|ALTA|CRITICA)$")]
    public string Gravidade { get; set; } = string.Empty;

    [Required, MinLength(1)]
    public List<string> ViaturasIds { get; set; } = new();

    [Required, MinLength(1)]
    public List<string> EquipeIds { get; set; } = new();
}