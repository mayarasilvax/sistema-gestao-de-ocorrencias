namespace GestorOcorrencias.Api.Models;

public class Ocorrencia
{
    public int Id { get; set; }
    public string Numero { get; set; } = string.Empty;
    public string Gravidade { get; set; } = string.Empty;
    public string ViaturasIdsJson { get; set; } = "[]";
    public string EquipeIdsJson { get; set; } = "[]";
    public string Status { get; set; } = "EM_ANDAMENTO";
    public string Origem { get; set; } = string.Empty;
    public string Natureza { get; set; } = string.Empty;
    public string Titulo { get; set; } = string.Empty;
    public string DescricaoInicial { get; set; } = string.Empty;

    public string Logradouro { get; set; } = string.Empty;

    public string NumeroEndereco { get; set; } = string.Empty;

    public string Bairro { get; set; } = string.Empty;

    public string Cidade { get; set; } = string.Empty;

    public string Uf { get; set; } = string.Empty;

    // Informações complementares do endereço
    public string? Cep { get; set; }
    public string? Complemento { get; set; }
    public string? PontoReferencia { get; set; }

    // Dados do solicitante
    public string? SolicitanteNome { get; set; }
    public string? SolicitanteTelefone { get; set; }

    // Responsável pela abertura
    public string? CriadoPorMatricula { get; set; }

    public DateTimeOffset Abertura { get; set; }

    public DateTimeOffset? SaidaGaragem { get; set; }

    public DateTimeOffset? ChegadaLocal { get; set; }

    public DateTimeOffset? Regresso { get; set; }

    public DateTimeOffset? ChegadaQuartel { get; set; }

    public DateTimeOffset CriadoEm { get; set; }

    public DateTimeOffset AtualizadoEm { get; set; }

    // --- Preenchimento final (APH) — preenchido só no fechamento ---

    public bool? HouveVitimas { get; set; }

    /// <summary>Lista de vítimas serializada em JSON (ver <see cref="DTOs.VitimaDto"/>).</summary>
    public string? VitimasJson { get; set; }

    public bool? HouveObito { get; set; }

    public bool? HouveEncaminhamentoHospitalar { get; set; }

    /// <summary>Nomes dos hospitais, serializados em JSON (lista de string).</summary>
    public string? HospitaisDestinoJson { get; set; }

    public bool? HouveApoioExterno { get; set; }

    /// <summary>Nomes dos órgãos de apoio, serializados em JSON (lista de string).</summary>
    public string? OrgaosApoioJson { get; set; }

    /// <summary>Materiais utilizados, serializados em JSON (ver <see cref="DTOs.MaterialUtilizadoDto"/>).</summary>
    public string? MateriaisUtilizadosJson { get; set; }

    public bool? NenhumMaterialUtilizado { get; set; }

    public string? RelatoFinal { get; set; }

    public string? ResponsavelMatricula { get; set; }

    public string? ResponsavelNome { get; set; }

    public DateTimeOffset? AssinadoEm { get; set; }
    // Histórico de ações realizadas na ocorrência
    public List<RegistroAuditoria> Auditoria { get; set; } = new();
}