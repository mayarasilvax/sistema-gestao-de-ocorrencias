using System.Text.Json.Serialization;

namespace GestorOcorrencias.Api.DTOs;

public class OcorrenciaRespostaDto
{
    public string Id { get; set; } = string.Empty;
    public string Numero { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string Origem { get; set; } = string.Empty;
    public string Natureza { get; set; } = string.Empty;
    public string Gravidade { get; set; } = string.Empty;
    public string Titulo { get; set; } = string.Empty;
    public string DescricaoInicial { get; set; } = string.Empty;

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public SolicitanteRespostaDto? Solicitante { get; set; }

    public EnderecoRespostaDto Endereco { get; set; } = new();

    public List<ViaturaRespostaDto> Viaturas { get; set; } = new();

    public List<BombeiroRespostaDto> Equipe { get; set; } = new();

    public MarcadoresRespostaDto Marcadores { get; set; } = new();

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public AphRespostaDto? Aph { get; set; }

    public List<AuditoriaRespostaDto> Auditoria { get; set; } = new();

    public string CriadoPor { get; set; } = string.Empty;
    public DateTimeOffset CriadoEm { get; set; }
    public DateTimeOffset AtualizadoEm { get; set; }
}

public class SolicitanteRespostaDto
{
    public string? Nome { get; set; }
    public string? Telefone { get; set; }
}

public class ViaturaRespostaDto
{
    public string Id { get; set; } = string.Empty;
    public string Prefixo { get; set; } = string.Empty;
    public string Tipo { get; set; } = string.Empty;
}

public class BombeiroRespostaDto
{
    public string Id { get; set; } = string.Empty;
    public string Matricula { get; set; } = string.Empty;
    public string Nome { get; set; } = string.Empty;
    public string Patente { get; set; } = string.Empty;
}

public class MarcadoresRespostaDto
{
    public DateTimeOffset Abertura { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public DateTimeOffset? SaidaGaragem { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public DateTimeOffset? ChegadaLocal { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public DateTimeOffset? Regresso { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public DateTimeOffset? ChegadaQuartel { get; set; }
}

public class AphRespostaDto
{
    public bool HouveVitimas { get; set; }
    public List<VitimaDto> Vitimas { get; set; } = new();
    public bool HouveObito { get; set; }
    public bool HouveEncaminhamentoHospitalar { get; set; }
    public List<string> HospitaisDestino { get; set; } = new();
    public bool HouveApoioExterno { get; set; }
    public List<string> OrgaosApoio { get; set; } = new();
    public List<MaterialUtilizadoDto> MateriaisUtilizados { get; set; } = new();
    public bool NenhumMaterialUtilizado { get; set; }
    public string RelatoFinal { get; set; } = string.Empty;
    public string ResponsavelMatricula { get; set; } = string.Empty;
    public string ResponsavelNome { get; set; } = string.Empty;
    public DateTimeOffset AssinadoEm { get; set; }
}

public class AuditoriaRespostaDto
{
    public string Id { get; set; } = string.Empty;
    public string Acao { get; set; } = string.Empty;
    public string Descricao { get; set; } = string.Empty;
    public string UsuarioMatricula { get; set; } = string.Empty;
    public string UsuarioNome { get; set; } = string.Empty;
    public DateTimeOffset RegistradoEm { get; set; }
}