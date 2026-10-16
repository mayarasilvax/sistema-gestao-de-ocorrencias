namespace GestorOcorrencias.Api.Models;

public class SequenciaProtocolo
{
    // Exemplo: 2026-10
    public string Periodo { get; set; } = string.Empty;

    // Último número utilizado naquele mês
    public int UltimoNumero { get; set; }
}