namespace GestorOcorrencias.Api.DTOs;

public class TotaisDto
{
    public int EmAndamento { get; set; }
    public int AguardandoRelatorio { get; set; }
    public int Concluidas { get; set; }
    public int NoMes { get; set; }
    public int ComObito { get; set; }
    public int ComApoioPolicial { get; set; }
}

public class ContagemRotuladaDto
{
    public string Chave { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public int Total { get; set; }
}

public class SerieDiariaDto
{
    public string Data { get; set; } = string.Empty;
    public int Abertas { get; set; }
    public int Concluidas { get; set; }
}

public class DashboardResponseDto
{
    public TotaisDto Totais { get; set; } = new();
    public int? TempoMedioRespostaMin { get; set; }
    public int? TempoMedioEmpenhoMin { get; set; }
    public List<ContagemRotuladaDto> PorStatus { get; set; } = [];
    public List<ContagemRotuladaDto> PorNatureza { get; set; } = [];
    public List<ContagemRotuladaDto> PorOrigem { get; set; } = [];
    public List<ContagemRotuladaDto> PorBairro { get; set; } = [];
    public List<SerieDiariaDto> PorDia { get; set; } = [];
}
