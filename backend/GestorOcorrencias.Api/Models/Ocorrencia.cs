namespace GestorOcorrencias.Api.Models;

public class Ocorrencia
{
    public int Id { get; set; }

    public string Numero { get; set; } = string.Empty;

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

    public DateTimeOffset Abertura { get; set; }

    public DateTimeOffset? SaidaGaragem { get; set; }

    public DateTimeOffset? ChegadaLocal { get; set; }

    public DateTimeOffset? Regresso { get; set; }

    public DateTimeOffset? ChegadaQuartel { get; set; }

    public DateTimeOffset CriadoEm { get; set; }

    public DateTimeOffset AtualizadoEm { get; set; }
}