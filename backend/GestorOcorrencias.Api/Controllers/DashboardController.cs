using System.Text.Json;
using GestorOcorrencias.Api.Data;
using GestorOcorrencias.Api.DTOs;
using GestorOcorrencias.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;

namespace GestorOcorrencias.Api.Controllers;

[Authorize]
[ApiController]
[Route("dashboard")]
public class DashboardController : ControllerBase
{
    private readonly AppDbContext _context;

    private const int DiasNoGrafico = 30;

    private static readonly TimeSpan OffsetBrasilia = TimeSpan.FromHours(-3);

    private static readonly Dictionary<string, string> RotulosStatus = new()
    {
        ["EM_ANDAMENTO"] = "Em andamento",
        ["AGUARDANDO_RELATORIO"] = "Aguardando relatório",
        ["CONCLUIDA"] = "Concluída",
    };

    private static readonly Dictionary<string, string> RotulosOrigem = new()
    {
        ["RADIO"] = "Rádio",
        ["TELEFONE"] = "Telefone",
        ["PRESENCIAL"] = "Presencial",
        ["APP_190"] = "Aplicativo 190",
    };

    private static readonly Dictionary<string, string> RotulosNatureza = new()
    {
        ["INCENDIO_RESIDENCIAL"] = "Incêndio residencial",
        ["INCENDIO_VEICULAR"] = "Incêndio veicular",
        ["INCENDIO_VEGETACAO"] = "Incêndio em vegetação",
        ["RESGATE_VEICULAR"] = "Resgate veicular",
        ["ATENDIMENTO_PRE_HOSPITALAR"] = "Atendimento pré-hospitalar",
        ["SALVAMENTO_ALTURA"] = "Salvamento em altura",
        ["SALVAMENTO_AQUATICO"] = "Salvamento aquático",
        ["CAPTURA_ANIMAL"] = "Captura de animal",
        ["PRODUTO_PERIGOSO"] = "Produto perigoso",
        ["DESABAMENTO"] = "Desabamento",
        ["OUTROS"] = "Outros",
    };

    public DashboardController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<DashboardResponseDto>> Obter()
    {
        var todas = await _context.Ocorrencias.AsNoTracking().ToListAsync();

        var agoraBrasilia = DateTimeOffset.UtcNow.ToOffset(OffsetBrasilia);
        var inicioDoMes = new DateTimeOffset(
            agoraBrasilia.Year, agoraBrasilia.Month, 1, 0, 0, 0, OffsetBrasilia);

        var resposta = new DashboardResponseDto
        {
            Totais = new TotaisDto
            {
                EmAndamento = todas.Count(o => o.Status == "EM_ANDAMENTO"),
                AguardandoRelatorio = todas.Count(o => o.Status == "AGUARDANDO_RELATORIO"),
                Concluidas = todas.Count(o => o.Status == "CONCLUIDA"),
                NoMes = todas.Count(o => o.Abertura.ToOffset(OffsetBrasilia) >= inicioDoMes),
                ComObito = todas.Count(o => o.HouveObito == true),
                ComApoioPolicial = todas.Count(TemApoioPolicial),
            },
            TempoMedioRespostaMin = MediaEmMinutos(
                todas.Select(o => DiferencaEmMinutos(o.Abertura, o.ChegadaLocal))),
            TempoMedioEmpenhoMin = MediaEmMinutos(
                todas.Select(o => DiferencaEmMinutos(o.Abertura, o.ChegadaQuartel))),
            PorStatus = ContarPor(todas, o => o.Status, RotulosStatus),
            PorNatureza = ContarPor(todas, o => o.Natureza, RotulosNatureza),
            PorOrigem = ContarPor(todas, o => o.Origem, RotulosOrigem),
            PorBairro = ContarPor(todas, o => o.Bairro, rotular: null).Take(6).ToList(),
            PorDia = SerieDiaria(todas, agoraBrasilia),
        };

        return Ok(resposta);
    }

    private static bool TemApoioPolicial(Ocorrencia ocorrencia)
    {
        if (string.IsNullOrWhiteSpace(ocorrencia.OrgaosApoioJson)) return false;

        var orgaos = JsonSerializer.Deserialize<List<string>>(ocorrencia.OrgaosApoioJson) ?? [];
        return orgaos.Any(orgao => orgao.Contains("olícia", StringComparison.OrdinalIgnoreCase));
    }

    private static int? DiferencaEmMinutos(DateTimeOffset inicio, DateTimeOffset? fim)
    {
        if (fim is null) return null;
        var minutos = (fim.Value - inicio).TotalMinutes;
        return minutos >= 0 ? (int)Math.Round(minutos) : null;
    }

    private static int? MediaEmMinutos(IEnumerable<int?> valores)
    {
        var validos = valores.Where(v => v.HasValue).Select(v => v!.Value).ToList();
        if (validos.Count == 0) return null;
        return (int)Math.Round(validos.Average());
    }

    private static List<ContagemRotuladaDto> ContarPor(
        List<Ocorrencia> ocorrencias,
        Func<Ocorrencia, string> extrair,
        Dictionary<string, string>? rotular)
    {
        return ocorrencias
            .GroupBy(extrair)
            .Select(grupo => new ContagemRotuladaDto
            {
                Chave = grupo.Key,
                Label = rotular is not null && rotular.TryGetValue(grupo.Key, out var rotulo)
                    ? rotulo
                    : grupo.Key,
                Total = grupo.Count(),
            })
            .OrderByDescending(c => c.Total)
            .ToList();
    }

    private static List<SerieDiariaDto> SerieDiaria(
        List<Ocorrencia> todas, DateTimeOffset agoraBrasilia)
    {
        var hoje = agoraBrasilia.Date;

        return Enumerable.Range(0, DiasNoGrafico)
            .Select(indice => hoje.AddDays(-(DiasNoGrafico - 1 - indice)))
            .Select(dia =>
            {
                var doDia = todas
                    .Where(o => o.Abertura.ToOffset(OffsetBrasilia).Date == dia)
                    .ToList();

                return new SerieDiariaDto
                {
                    Data = dia.ToString("yyyy-MM-dd"),
                    Abertas = doDia.Count,
                    Concluidas = doDia.Count(o => o.Status == "CONCLUIDA"),
                };
            })
            .ToList();
    }
}
