using System.Text.Json;
using GestorOcorrencias.Api.Data;
using GestorOcorrencias.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using GestorOcorrencias.Api.DTOs;

namespace GestorOcorrencias.Api.Controllers;

[ApiController]
[Route("ocorrencias")]
public class OcorrenciasController : ControllerBase
{
    private readonly AppDbContext _context;

    public OcorrenciasController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Ocorrencia>>> Listar()
    {
        var ocorrencias = await _context.Ocorrencias
            .AsNoTracking()
            .ToListAsync();

        return Ok(ocorrencias);
    }

    [HttpGet("{numero}")]
    public async Task<ActionResult<Ocorrencia>> ObterPorNumero(
        string numero)
    {
        var ocorrencia = await _context.Ocorrencias
            .AsNoTracking()
            .FirstOrDefaultAsync(o => o.Numero == numero);

        if (ocorrencia is null)
        {
            return NotFound();
        }

        return Ok(ocorrencia);
    }

    [HttpPost]
    public async Task<ActionResult<Ocorrencia>> Criar(
        [FromBody] CriarOcorrenciaDto dto)
    {
        Console.WriteLine(">>> ENTROU NO MÉTODO CRIAR <<<");

        var agora = DateTimeOffset.UtcNow;

        var prefixo = $"{agora:yyyy-MM}";

        var numerosDoMes = await _context.Ocorrencias
            .Where(o => o.Numero.StartsWith(prefixo))
            .Select(o => o.Numero)
            .ToListAsync();

        var maiorSequencial = numerosDoMes
            .Select(numero =>
            {
                var partes = numero.Split('-');

                return int.TryParse(partes.Last(), out var sequencial)
                    ? sequencial
                    : 0;
            })
            .DefaultIfEmpty(0)
            .Max();

        var proximoSequencial = maiorSequencial + 1;

        var numeroOcorrencia =
            $"{prefixo}-{proximoSequencial:D4}";

        var ocorrencia = new Ocorrencia
        {
            Numero = numeroOcorrencia,
            Status = "EM_ANDAMENTO",

            Origem = dto.Origem,
            Natureza = dto.Natureza,
            Titulo = dto.Titulo,
            DescricaoInicial = dto.DescricaoInicial,

            Logradouro = dto.Logradouro,
            NumeroEndereco = dto.NumeroEndereco,
            Bairro = dto.Bairro,
            Cidade = dto.Cidade,
            Uf = dto.Uf,

            Abertura = agora,
            CriadoEm = agora,
            AtualizadoEm = agora
        };

        _context.Ocorrencias.Add(ocorrencia);

        await _context.SaveChangesAsync();

        return CreatedAtAction(
            nameof(ObterPorNumero),
            new { numero = ocorrencia.Numero },
            ocorrencia
        );
    }

    [HttpPost("{numero}/marcadores")]
    public async Task<ActionResult<Ocorrencia>> RegistrarMarcador(
        string numero,
        [FromBody] RegistrarMarcadorDto dto)
    {
        var ocorrencia = await _context.Ocorrencias
            .FirstOrDefaultAsync(o => o.Numero == numero);

        if (ocorrencia is null)
        {
            return NotFound();
        }

        var agora = DateTimeOffset.UtcNow;

        switch (dto.Tipo)
        {
            case "SAIDA_GARAGEM":
                ocorrencia.SaidaGaragem = agora;
                break;

            case "CHEGADA_LOCAL":
                ocorrencia.ChegadaLocal = agora;
                break;

            case "REGRESSO":
                ocorrencia.Regresso = agora;
                break;

            case "CHEGADA_QUARTEL":
                ocorrencia.ChegadaQuartel = agora;
                ocorrencia.Status = "AGUARDANDO_RELATORIO";
                break;

            default:
                return BadRequest(new
                {
                    mensagem = "Tipo de marcador inválido."
                });
        }

        ocorrencia.AtualizadoEm = agora;

        await _context.SaveChangesAsync();

        return Ok(ocorrencia);
    }

    private const int TamanhoMinimoRelato = 30;

    [HttpPost("{numero}/fechamento")]
    public async Task<ActionResult<Ocorrencia>> Fechar(
        string numero,
        [FromBody] FecharOcorrenciaDto dto)
    {
        var ocorrencia = await _context.Ocorrencias
            .FirstOrDefaultAsync(o => o.Numero == numero);

        if (ocorrencia is null)
        {
            return NotFound();
        }

        if (ocorrencia.Status != "AGUARDANDO_RELATORIO")
        {
            var mensagem = ocorrencia.Status == "CONCLUIDA"
                ? "Esta ocorrência já foi concluída."
                : "A guarnição ainda não regressou ao quartel.";

            return Conflict(new { mensagem });
        }

        var erros = ValidarFechamento(dto);
        if (erros.Count > 0)
        {
            return UnprocessableEntity(new
            {
                erro = new
                {
                    codigo = "FECHAMENTO_INCOMPLETO",
                    mensagem = "Preencha todos os campos obrigatórios antes de concluir.",
                    campos = erros,
                },
            });
        }

        var agora = DateTimeOffset.UtcNow;

        ocorrencia.Status = "CONCLUIDA";
        ocorrencia.HouveVitimas = dto.HouveVitimas;
        ocorrencia.VitimasJson = JsonSerializer.Serialize(dto.Vitimas);
        // Recalculado a partir das vítimas, e não do valor recebido do cliente.
        ocorrencia.HouveObito = dto.Vitimas.Any(v => v.Estado == "OBITO");
        ocorrencia.HouveEncaminhamentoHospitalar = dto.HouveEncaminhamentoHospitalar;
        ocorrencia.HospitaisDestinoJson = JsonSerializer.Serialize(dto.HospitaisDestino);
        ocorrencia.HouveApoioExterno = dto.HouveApoioExterno;
        ocorrencia.OrgaosApoioJson = JsonSerializer.Serialize(dto.OrgaosApoio);
        ocorrencia.MateriaisUtilizadosJson = JsonSerializer.Serialize(dto.MateriaisUtilizados);
        ocorrencia.NenhumMaterialUtilizado = dto.NenhumMaterialUtilizado;
        ocorrencia.RelatoFinal = dto.RelatoFinal?.Trim();
        ocorrencia.ResponsavelMatricula = dto.ResponsavelMatricula;
        ocorrencia.ResponsavelNome = dto.ResponsavelNome;
        ocorrencia.AssinadoEm = agora;
        ocorrencia.AtualizadoEm = agora;

        await _context.SaveChangesAsync();

        return Ok(ocorrencia);
    }

    /// <summary>
    /// Mesmas travas de <c>validarFechamento</c> no front (src/lib/domain/regras.ts):
    /// vítimas, óbito, encaminhamento hospitalar, apoio externo, materiais e relato
    /// assinado são obrigatórios antes de concluir.
    /// </summary>
    private static List<object> ValidarFechamento(FecharOcorrenciaDto dto)
    {
        var erros = new List<object>();

        if (dto.HouveVitimas is null)
        {
            erros.Add(new { campo = "houveVitimas", mensagem = "Informe se houve vítimas." });
        }
        else if (dto.HouveVitimas == true && dto.Vitimas.Count == 0)
        {
            erros.Add(new { campo = "vitimas", mensagem = "Cadastre ao menos uma vítima." });
        }

        if (dto.HouveObito is null)
        {
            erros.Add(new { campo = "houveObito", mensagem = "Informe se houve óbito." });
        }
        else if (dto.HouveObito == true && !dto.Vitimas.Any(v => v.Estado == "OBITO"))
        {
            erros.Add(new { campo = "vitimas", mensagem = "Marque como óbito a vítima correspondente." });
        }

        if (dto.HouveEncaminhamentoHospitalar is null)
        {
            erros.Add(new
            {
                campo = "houveEncaminhamentoHospitalar",
                mensagem = "Informe se houve encaminhamento hospitalar.",
            });
        }
        else if (dto.HouveEncaminhamentoHospitalar == true && dto.HospitaisDestino.Count == 0)
        {
            erros.Add(new
            {
                campo = "hospitaisDestino",
                mensagem = "Informe para qual hospital a vítima foi encaminhada.",
            });
        }

        if (dto.HouveApoioExterno is null)
        {
            erros.Add(new
            {
                campo = "houveApoioExterno",
                mensagem = "Informe se houve apoio da Polícia Militar ou de outros órgãos.",
            });
        }
        else if (dto.HouveApoioExterno == true && dto.OrgaosApoio.Count == 0)
        {
            erros.Add(new { campo = "orgaosApoio", mensagem = "Selecione ao menos um órgão de apoio." });
        }

        var temMateriais = dto.MateriaisUtilizados.Count > 0;
        if (!temMateriais && dto.NenhumMaterialUtilizado != true)
        {
            erros.Add(new
            {
                campo = "materiaisUtilizados",
                mensagem = "Relacione os materiais gastos ou marque que nenhum foi utilizado.",
            });
        }
        if (temMateriais && dto.NenhumMaterialUtilizado == true)
        {
            erros.Add(new
            {
                campo = "materiaisUtilizados",
                mensagem = "Não é possível declarar materiais e marcar que nenhum foi utilizado.",
            });
        }

        var relato = dto.RelatoFinal?.Trim() ?? string.Empty;
        if (relato.Length < TamanhoMinimoRelato)
        {
            erros.Add(new
            {
                campo = "relatoFinal",
                mensagem = $"O relato final deve ter ao menos {TamanhoMinimoRelato} caracteres.",
            });
        }

        if (string.IsNullOrWhiteSpace(dto.ResponsavelMatricula))
        {
            erros.Add(new
            {
                campo = "responsavelMatricula",
                mensagem = "O relato precisa ser assinado pelo bombeiro responsável.",
            });
        }

        return erros;
    }
}