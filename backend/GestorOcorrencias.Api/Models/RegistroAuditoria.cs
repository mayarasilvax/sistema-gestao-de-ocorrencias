using System.Text.Json.Serialization;
namespace GestorOcorrencias.Api.Models;
public class RegistroAuditoria
{
    public int Id { get; set; }

    
    public int OcorrenciaId { get; set; }

    [JsonIgnore]
    public Ocorrencia Ocorrencia { get; set; } = null!;

    public string Acao { get; set; } = string.Empty;

    public string Descricao { get; set; } = string.Empty;

    public string UsuarioMatricula { get; set; } = string.Empty;

    public string UsuarioNome { get; set; } = string.Empty;

    public DateTimeOffset RegistradoEm { get; set; }
}