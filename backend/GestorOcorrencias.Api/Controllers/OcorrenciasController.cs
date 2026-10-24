using System.Text.Json;
using System.Security.Claims;
using GestorOcorrencias.Api.Data;
using GestorOcorrencias.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using GestorOcorrencias.Api.DTOs;
using GestorOcorrencias.Api.Services;

namespace GestorOcorrencias.Api.Controllers;

[ApiController]
[Authorize]
[Route("ocorrencias")]
public class OcorrenciasController : ControllerBase
{
    private readonly AppDbContext _context;

    public OcorrenciasController(AppDbContext context)
    {
        _context = context;
    }
    [HttpGet("{numero}/auditoria")]
    public async Task<IActionResult> ConsultarAuditoria(string numero)
    {
        var registros = await _context.RegistrosAuditoria
            .AsNoTracking()
            .Where(a => a.Ocorrencia.Numero == numero)
            .OrderBy(a => a.Id)
            .Select(a => new
            {
                a.Id,
                a.Acao,
                a.Descricao,
                a.UsuarioMatricula,
                a.UsuarioNome,
                a.RegistradoEm
            })
            .ToListAsync();

        return Ok(registros);
    }

    [HttpGet]
    public async Task<IActionResult> Listar(
        [FromQuery] string? status,
        [FromQuery] string? natureza,
        [FromQuery] string? bairro,
        [FromQuery] string? q,
        [FromQuery] DateOnly? de,
        [FromQuery] DateOnly? ate,
        [FromQuery] bool comObito = false,
        [FromQuery] bool comApoioPolicial = false,
        [FromQuery] int pagina = 1,
        [FromQuery] int porPagina = 20)
    {
        pagina = Math.Max(1, pagina);
        porPagina = Math.Clamp(porPagina, 1, 500);

        var consulta = _context.Ocorrencias
            .AsNoTracking()
            .Include(o => o.Auditoria)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(status))
            consulta = consulta.Where(o => o.Status == status);

        if (!string.IsNullOrWhiteSpace(natureza))
            consulta = consulta.Where(o => o.Natureza == natureza);

        if (!string.IsNullOrWhiteSpace(bairro))
            consulta = consulta.Where(o => o.Bairro.Contains(bairro));

        if (!string.IsNullOrWhiteSpace(q))
            consulta = consulta.Where(o =>
                o.Numero.Contains(q) ||
                o.Titulo.Contains(q) ||
                o.Logradouro.Contains(q) ||
                o.Bairro.Contains(q));

        if (de.HasValue && ate.HasValue && de > ate)
            return BadRequest(new { mensagem = "A data inicial deve ser anterior à data final." });

        // Datas são comparadas no horário operacional de Brasília. O filtro em
        // memória mantém a mesma semântica em SQLite e PostgreSQL no protótipo.
        IEnumerable<Ocorrencia> filtradas = await consulta.OrderByDescending(o => o.Id).ToListAsync();
        if (de.HasValue)
            filtradas = filtradas.Where(o => DateOnly.FromDateTime(o.Abertura.ToOffset(TimeSpan.FromHours(-3)).Date) >= de.Value);
        if (ate.HasValue)
            filtradas = filtradas.Where(o => DateOnly.FromDateTime(o.Abertura.ToOffset(TimeSpan.FromHours(-3)).Date) <= ate.Value);
        if (comObito)
            filtradas = filtradas.Where(o => o.HouveObito == true);
        if (comApoioPolicial)
            filtradas = filtradas.Where(o => (JsonSerializer.Deserialize<List<string>>(o.OrgaosApoioJson ?? "[]") ?? [])
                .Any(orgao => orgao.Contains("olícia", StringComparison.OrdinalIgnoreCase)));
        var resultado = filtradas.ToList();
        var total = resultado.Count;

        var ocorrencias = resultado
            .Skip((pagina - 1) * porPagina)
            .Take(porPagina)
            .ToList();

        var dados = ocorrencias
            .Select(OcorrenciaMapper.ParaResposta)
            .ToList();

        return Ok(new
        {
            dados,
            total,
            pagina,
            porPagina
        });
    }

    [HttpGet("{numero}")]
    public async Task<IActionResult> ObterPorNumero(string numero)
    {
        var ocorrencia = await _context.Ocorrencias
            .AsNoTracking()
            .Include(o => o.Auditoria)
            .FirstOrDefaultAsync(o => o.Numero == numero);

        if (ocorrencia is null)
        {
            return NotFound();
        }

        var resposta = OcorrenciaMapper.ParaResposta(ocorrencia);

        return Ok(resposta);
    }

    [HttpPost]
    [Authorize(Roles = "PLANTONISTA")]
    public async Task<ActionResult<Ocorrencia>> Criar(
        [FromBody] CriarOcorrenciaDto dto)
        
    {
        if (dto.ViaturasIds.Any(id => !CatalogoOperacional.Viaturas.Any(v => v.Id == id)) ||
            dto.EquipeIds.Any(id => !CatalogoOperacional.Bombeiros.Any(b => b.Id == id)))
            return BadRequest(new { mensagem = "Selecione viaturas e bombeiros do catálogo." });

        var agora = DateTimeOffset.UtcNow;
        var periodo = $"{agora.ToOffset(TimeSpan.FromHours(-3)):yyyy-MM}";
        var filtroPeriodo = $"{periodo}-%";

        // Inicia uma transação para proteger a geração do protocolo.
        await using var transacao =
            await _context.Database.BeginTransactionAsync();

        // Inicializa o contador com o maior protocolo já existente.
        // Inicializa o contador mensal considerando
        // os protocolos já existentes no banco.

        if (_context.Database.IsNpgsql())
        {
            // PostgreSQL
            await _context.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO "SequenciasProtocolo"
                    ("Periodo", "UltimoNumero")
                SELECT
                    {periodo},
                    COALESCE(
                        MAX(
                            CAST(
                                SUBSTRING("Numero" FROM 9)
                                AS integer
                            )
                        ),
                        0
                    )
                FROM "Ocorrencias"
                WHERE "Numero" LIKE {filtroPeriodo}
                ON CONFLICT ("Periodo") DO NOTHING;
                """);
        }
        else if (_context.Database.IsSqlite())
        {
            // SQLite
            await _context.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT OR IGNORE INTO "SequenciasProtocolo"
                    ("Periodo", "UltimoNumero")
                SELECT
                    {periodo},
                    COALESCE(
                        MAX(CAST(SUBSTR("Numero", 9) AS INTEGER)),
                        0
                    )
                FROM "Ocorrencias"
                WHERE "Numero" LIKE {filtroPeriodo};
                """);
        }
        else
        {
            throw new NotSupportedException(
                "Provedor de banco de dados não suportado."
            );
        }

        // Reserva o próximo número dentro da transação.
        await _context.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE "SequenciasProtocolo"
            SET "UltimoNumero" = "UltimoNumero" + 1
            WHERE "Periodo" = {periodo};
            """);

        // Recupera o número reservado.
        var proximoSequencial = await _context.SequenciasProtocolo
            .AsNoTracking()
            .Where(s => s.Periodo == periodo)
            .Select(s => s.UltimoNumero)
            .SingleAsync();

        var numeroOcorrencia =
            $"{periodo}-{proximoSequencial:D4}";

        var ocorrencia = new Ocorrencia
        {
            Numero = numeroOcorrencia,
            Status = "EM_ANDAMENTO",
            SolicitanteNome = dto.Solicitante?.Nome?.Trim(),
            SolicitanteTelefone = dto.Solicitante?.Telefone?.Trim(),
            CriadoPorMatricula = User.FindFirstValue(ClaimTypes.NameIdentifier),
            Cep = dto.Endereco.Cep,
            Complemento = dto.Endereco.Complemento,
            PontoReferencia = dto.Endereco.PontoReferencia,
            Origem = dto.Origem,
            Natureza = dto.Natureza,
            Titulo = dto.Titulo,
            DescricaoInicial = dto.DescricaoInicial,

            Gravidade = dto.Gravidade,
            ViaturasIdsJson = JsonSerializer.Serialize(dto.ViaturasIds),
            EquipeIdsJson = JsonSerializer.Serialize(dto.EquipeIds),

            Logradouro = dto.Endereco.Logradouro,
            NumeroEndereco = dto.Endereco.Numero ?? "",
            Bairro = dto.Endereco.Bairro,
            Cidade = dto.Endereco.Cidade,
            Uf = dto.Endereco.Uf.ToUpperInvariant(),

            Abertura = agora,
            CriadoEm = agora,
            AtualizadoEm = agora
        };

        _context.Ocorrencias.Add(ocorrencia);

        // Registra a abertura no histórico
        ocorrencia.Auditoria.Add(new RegistroAuditoria
        {
            Acao = "ABERTURA",
            Descricao = "Ocorrência aberta no sistema.",
            UsuarioMatricula = User.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? string.Empty,

            UsuarioNome = User.FindFirstValue(ClaimTypes.Name)
                ?? string.Empty,
            RegistradoEm = agora
        });

        await _context.SaveChangesAsync();
        
        await transacao.CommitAsync();

        return CreatedAtAction(
            nameof(ObterPorNumero),
            new { numero = ocorrencia.Numero },
            OcorrenciaMapper.ParaResposta(ocorrencia)
        );
    }

    [HttpPost("{numero}/marcadores")]
    [Authorize(Roles = "PLANTONISTA")]
    public async Task<ActionResult<Ocorrencia>> RegistrarMarcador(
        string numero,
        [FromBody] RegistrarMarcadorDto dto)
    {
        var ocorrencia = await _context.Ocorrencias
            .Include(o => o.Auditoria)
            .FirstOrDefaultAsync(o => o.Numero == numero);

        if (ocorrencia is null)
        {
            return NotFound();
        }

        var agora = DateTimeOffset.UtcNow;

        switch (dto.Marcador)
        {
            case "saidaGaragem":
                if (ocorrencia.Status != "EM_ANDAMENTO" ||
                    ocorrencia.SaidaGaragem != null)
                {
                    return Conflict(new
                    {
                        mensagem = "A saída já foi registrada ou a ocorrência não está em andamento."
                    });
                }

                ocorrencia.SaidaGaragem = agora;
                break;

            case "chegadaLocal":
                if (ocorrencia.Status != "EM_ANDAMENTO" ||
                    ocorrencia.SaidaGaragem == null ||
                    ocorrencia.ChegadaLocal != null)
                {
                    return Conflict(new
                    {
                        mensagem = "Não é possível registrar a chegada ao local."
                    });
                }

                ocorrencia.ChegadaLocal = agora;
                break;

            case "regresso":
                if (ocorrencia.Status != "EM_ANDAMENTO" ||
                    ocorrencia.ChegadaLocal == null ||
                    ocorrencia.Regresso != null)
                {
                    return Conflict(new
                    {
                        mensagem = "Não é possível registrar o regresso."
                    });
                }

                ocorrencia.Regresso = agora;
                break;

            case "chegadaQuartel":
                if (ocorrencia.Status != "EM_ANDAMENTO" ||
                    ocorrencia.Regresso == null ||
                    ocorrencia.ChegadaQuartel != null)
                {
                    return Conflict(new
                    {
                        mensagem = "Não é possível registrar a chegada ao quartel."
                    });
                }

                ocorrencia.ChegadaQuartel = agora;
                ocorrencia.Status = "AGUARDANDO_RELATORIO";
                break;

            default:
                return BadRequest(new
                {
                    mensagem = "Marcador inválido."
                });
        }

        ocorrencia.AtualizadoEm = agora;

        ocorrencia.Auditoria.Add(new RegistroAuditoria
        {
            Acao = "MARCADOR_TEMPORAL",
            Descricao = $"Marcador registrado: {dto.Marcador}",
            UsuarioMatricula = User.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? string.Empty,

            UsuarioNome = User.FindFirstValue(ClaimTypes.Name)
                ?? string.Empty,
            RegistradoEm = agora
        });

        await _context.SaveChangesAsync();

        return Ok(OcorrenciaMapper.ParaResposta(ocorrencia));
    }

    private const int TamanhoMinimoRelato = 30;

    [HttpPost("{numero}/fechamento")]
    [Authorize(Roles = "BOMBEIRO")]
    public async Task<ActionResult<Ocorrencia>> Fechar(
        string numero,
        [FromBody] FecharOcorrenciaDto dto)
        {
        var ocorrencia = await _context.Ocorrencias
            .Include(o => o.Auditoria)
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

        var matricula = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var nome = User.FindFirstValue(ClaimTypes.Name);

        if (string.IsNullOrWhiteSpace(matricula) ||
            string.IsNullOrWhiteSpace(nome))
        {
            return Unauthorized();
        }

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
        ocorrencia.ResponsavelMatricula = matricula;
        ocorrencia.ResponsavelNome = nome;
        ocorrencia.AssinadoEm = agora;
        ocorrencia.AtualizadoEm = agora;

        ocorrencia.Auditoria.Add(new RegistroAuditoria
        {
            Acao = "FECHAMENTO",
            Descricao = "Relatório final preenchido e ocorrência concluída.",
            UsuarioMatricula = matricula,
            UsuarioNome = nome,
            RegistradoEm = agora
        });

        await _context.SaveChangesAsync();

        return Ok(OcorrenciaMapper.ParaResposta(ocorrencia));
    }

    /// <summary>
    /// Mesmas travas de <c>validarFechamento</c> no front (src/lib/domain/regras.ts):
    /// vítimas, óbito, encaminhamento hospitalar, apoio externo e relato assinado
    /// são obrigatórios antes de concluir. Materiais não fazem parte do formulário.
    /// </summary>
    private static List<object> ValidarFechamento(FecharOcorrenciaDto dto)
    {
        var erros = new List<object>();
        if (dto.HospitaisDestino.Any(h => string.IsNullOrWhiteSpace(h) || h.Length > 200))
            erros.Add(new { campo = "hospitaisDestino", mensagem = "Informe nomes de hospitais com até 200 caracteres." });
        if (dto.OrgaosApoio.Any(o => string.IsNullOrWhiteSpace(o) || o.Length > 400))
            erros.Add(new { campo = "orgaosApoio", mensagem = "Informe órgãos e detalhes com até 400 caracteres." });
        if (dto.HouveVitimas == false && dto.Vitimas.Count > 0)
            erros.Add(new { campo = "vitimas", mensagem = "Remova as vítimas ou informe que houve vítimas." });
        if (dto.HouveObito == false && dto.Vitimas.Any(v => v.Estado == "OBITO"))
            erros.Add(new { campo = "houveObito", mensagem = "Há uma vítima com estado óbito." });
        if (dto.HouveEncaminhamentoHospitalar == false && dto.HospitaisDestino.Count > 0)
            erros.Add(new { campo = "hospitaisDestino", mensagem = "Remova os hospitais ou informe o encaminhamento." });
        if (dto.HouveApoioExterno == false && dto.OrgaosApoio.Count > 0)
            erros.Add(new { campo = "orgaosApoio", mensagem = "Remova os órgãos ou informe o apoio externo." });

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


        var relato = dto.RelatoFinal?.Trim() ?? string.Empty;
        if (relato.Length < TamanhoMinimoRelato)
        {
            erros.Add(new
            {
                campo = "relatoFinal",
                mensagem = $"O relato final deve ter ao menos {TamanhoMinimoRelato} caracteres.",
            });
        }

        return erros;
    }
}