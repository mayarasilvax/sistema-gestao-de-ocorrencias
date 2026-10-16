namespace GestorOcorrencias.Api.Models;

public class Usuario
{
    public int Id { get; set; }

    public string Matricula { get; set; } = string.Empty;

    public string Nome { get; set; } = string.Empty;

    public string Patente { get; set; } = string.Empty;

    public string Quartel { get; set; } = string.Empty;

    public string Papel { get; set; } = string.Empty;

    public string SenhaHash { get; set; } = string.Empty;

    public bool Ativo { get; set; } = true;

    public DateTimeOffset CriadoEm { get; set; }
        = DateTimeOffset.UtcNow;
}