using System.ComponentModel.DataAnnotations;

namespace GestorOcorrencias.Api.DTOs;

public class VitimaDto : IValidatableObject
{
    [Required]
    public string Id { get; set; } = string.Empty;

    public string? Nome { get; set; }

    [Range(0, 130)]
    public int? Idade { get; set; }

    public string? Sexo { get; set; }
    [StringLength(14)]
    public string? Cpf { get; set; }
    [StringLength(30)]
    public string? Rg { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext context)
    {
        if (string.IsNullOrWhiteSpace(Cpf)) yield break;
        var digits = Cpf.Replace(".", "").Replace("-", "").Trim();
        var valid = digits.Length == 11 && digits.All(c => c >= '0' && c <= '9') && digits.Distinct().Count() > 1;
        if (valid)
            for (var n = 9; n <= 10; n++) {
                var sum = 0;
                for (var i = 0; i < n; i++) sum += (digits[i] - '0') * (n + 1 - i);
                var check = (sum * 10) % 11;
                if (check == 10) check = 0;
                if (check != digits[n] - '0') valid = false;
            }
        if (!valid) yield return new ValidationResult("Informe um CPF válido ou deixe em branco.", new[] { nameof(Cpf) });
    }

    [Required]
    [RegularExpression("^(ILESA|FERIDA_LEVE|FERIDA_GRAVE|OBITO)$")]
    public string Estado { get; set; } = string.Empty;

    public string? HospitalDestino { get; set; }
}

public class MaterialUtilizadoDto
{
    [Required]
    public string Id { get; set; } = string.Empty;

    [Required]
    public string Nome { get; set; } = string.Empty;

    [Range(typeof(decimal), "0.001", "1000000")]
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
