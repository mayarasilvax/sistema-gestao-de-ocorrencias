using System.ComponentModel.DataAnnotations;

namespace GestorOcorrencias.Api.DTOs;

public class VitimaDto
{
    [Required]
    public string Id { get; set; } = string.Empty;

    public string? Nome { get; set; }

    public int? Idade { get; set; }

    public string? Sexo { get; set; }

    [Required]
    public string Estado { get; set; } = string.Empty;

    public string? HospitalDestino { get; set; }
}

public class MaterialUtilizadoDto
{
    [Required]
    public string Id { get; set; } = string.Empty;

    [Required]
    public string Nome { get; set; } = string.Empty;

    public decimal Quantidade { get; set; }

    [Required]
    public string Unidade { get; set; } = string.Empty;
}

public class FecharOcorrenciaDto
{
    public bool? HouveVitimas { get; set; }

    public List<VitimaDto> Vitimas { get; set; } = [];

    public bool? HouveObito { get; set; }

    public bool? HouveEncaminhamentoHospitalar { get; set; }

    public List<string> HospitaisDestino { get; set; } = [];

    public bool? HouveApoioExterno { get; set; }

    public List<string> OrgaosApoio { get; set; } = [];

    public List<MaterialUtilizadoDto> MateriaisUtilizados { get; set; } = [];

    public bool? NenhumMaterialUtilizado { get; set; }

    public string? RelatoFinal { get; set; }

    public string? ResponsavelMatricula { get; set; }

    public string? ResponsavelNome { get; set; }
}
