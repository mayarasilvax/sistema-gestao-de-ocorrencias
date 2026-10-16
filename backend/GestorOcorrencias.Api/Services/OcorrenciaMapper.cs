using System.Text.Json;
using GestorOcorrencias.Api.DTOs;
using GestorOcorrencias.Api.Models;

namespace GestorOcorrencias.Api.Services;

public static class OcorrenciaMapper
{
    public static OcorrenciaRespostaDto ParaResposta(Ocorrencia ocorrencia)
    {
        var viaturasIds = LerLista<string>(ocorrencia.ViaturasIdsJson);
        var equipeIds = LerLista<string>(ocorrencia.EquipeIdsJson);

        return new OcorrenciaRespostaDto
        {
            Id = $"oco-{ocorrencia.Numero}",
            Numero = ocorrencia.Numero,
            Status = ocorrencia.Status,
            Origem = ocorrencia.Origem,
            Natureza = ocorrencia.Natureza,
            Gravidade = ocorrencia.Gravidade,
            Titulo = ocorrencia.Titulo,
            DescricaoInicial = ocorrencia.DescricaoInicial,

            Solicitante =
                ocorrencia.SolicitanteNome is not null ||
                ocorrencia.SolicitanteTelefone is not null
                    ? new SolicitanteRespostaDto
                    {
                        Nome = ocorrencia.SolicitanteNome,
                        Telefone = ocorrencia.SolicitanteTelefone
                    }
                    : null,

            Endereco = new EnderecoRespostaDto
            {
                Cep = ocorrencia.Cep,
                Logradouro = ocorrencia.Logradouro,
                Numero = ocorrencia.NumeroEndereco,
                Complemento = ocorrencia.Complemento,
                Bairro = ocorrencia.Bairro,
                Cidade = ocorrencia.Cidade,
                Uf = ocorrencia.Uf,
                PontoReferencia = ocorrencia.PontoReferencia
            },

            Viaturas = viaturasIds.Select(id =>
            {
                var cadastrada = CatalogoOperacional.Viaturas
                    .FirstOrDefault(v => v.Id == id || v.Prefixo == id);

                return cadastrada is null
                    ? new ViaturaRespostaDto
                    {
                        Id = id,
                        Prefixo = id,
                        Tipo = "Não cadastrado"
                    }
                    : new ViaturaRespostaDto
                    {
                        Id = cadastrada.Id,
                        Prefixo = cadastrada.Prefixo,
                        Tipo = cadastrada.Tipo
                    };
            }).ToList(),

            Equipe = equipeIds.Select(id =>
            {
                var cadastrado = CatalogoOperacional.Bombeiros
                    .FirstOrDefault(b => b.Id == id);

                return cadastrado is null
                    ? new BombeiroRespostaDto
                    {
                        Id = id,
                        Nome = "Não cadastrado"
                    }
                    : new BombeiroRespostaDto
                    {
                        Id = cadastrado.Id,
                        Matricula = cadastrado.Matricula,
                        Nome = cadastrado.Nome,
                        Patente = cadastrado.Patente
                    };
            }).ToList(),

            Marcadores = new MarcadoresRespostaDto
            {
                Abertura = ocorrencia.Abertura,
                SaidaGaragem = ocorrencia.SaidaGaragem,
                ChegadaLocal = ocorrencia.ChegadaLocal,
                Regresso = ocorrencia.Regresso,
                ChegadaQuartel = ocorrencia.ChegadaQuartel
            },

            Aph = ocorrencia.AssinadoEm is DateTimeOffset assinadoEm
                ? new AphRespostaDto
                {
                    HouveVitimas = ocorrencia.HouveVitimas ?? false,
                    Vitimas = LerLista<VitimaDto>(ocorrencia.VitimasJson),
                    HouveObito = ocorrencia.HouveObito ?? false,
                    HouveEncaminhamentoHospitalar =
                        ocorrencia.HouveEncaminhamentoHospitalar ?? false,
                    HospitaisDestino =
                        LerLista<string>(ocorrencia.HospitaisDestinoJson),
                    HouveApoioExterno = ocorrencia.HouveApoioExterno ?? false,
                    OrgaosApoio = LerLista<string>(ocorrencia.OrgaosApoioJson),
                    MateriaisUtilizados =
                        LerLista<MaterialUtilizadoDto>(
                            ocorrencia.MateriaisUtilizadosJson),
                    NenhumMaterialUtilizado =
                        ocorrencia.NenhumMaterialUtilizado ?? false,
                    RelatoFinal = ocorrencia.RelatoFinal ?? "",
                    ResponsavelMatricula =
                        ocorrencia.ResponsavelMatricula ?? "",
                    ResponsavelNome = ocorrencia.ResponsavelNome ?? "",
                    AssinadoEm = assinadoEm
                }
                : null,

            Auditoria = ocorrencia.Auditoria.Select(a =>
                new AuditoriaRespostaDto
                {
                    Id = a.Id.ToString(),
                    Acao = a.Acao,
                    Descricao = a.Descricao,
                    UsuarioMatricula = a.UsuarioMatricula,
                    UsuarioNome = a.UsuarioNome,
                    RegistradoEm = a.RegistradoEm
                }).ToList(),

            CriadoPor = ocorrencia.CriadoPorMatricula ?? "",
            CriadoEm = ocorrencia.CriadoEm,
            AtualizadoEm = ocorrencia.AtualizadoEm
        };
    }

    private static List<T> LerLista<T>(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
            return new List<T>();

        try
        {
            return JsonSerializer.Deserialize<List<T>>(json)
                ?? new List<T>();
        }
        catch (JsonException)
        {
            return new List<T>();
        }
    }
}