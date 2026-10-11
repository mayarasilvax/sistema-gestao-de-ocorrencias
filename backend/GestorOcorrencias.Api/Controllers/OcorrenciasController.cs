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
}