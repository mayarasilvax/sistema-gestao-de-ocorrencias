using GestorOcorrencias.Api.DTOs;

namespace GestorOcorrencias.Api.Services;

public static class CatalogoOperacional
{
    public static readonly List<ViaturaRespostaDto> Viaturas = new()
    {
        new() { Id = "vtr-01", Prefixo = "ABT-01", Tipo = "Auto Bomba Tanque" },
        new() { Id = "vtr-02", Prefixo = "ABT-02", Tipo = "Auto Bomba Tanque" },
        new() { Id = "vtr-03", Prefixo = "ASE-01", Tipo = "Auto Salvamento e Escada" },
        new() { Id = "vtr-04", Prefixo = "UR-01", Tipo = "Unidade de Resgate" },
        new() { Id = "vtr-05", Prefixo = "UR-02", Tipo = "Unidade de Resgate" },
        new() { Id = "vtr-06", Prefixo = "AT-01", Tipo = "Auto Tanque" },
        new() { Id = "vtr-07", Prefixo = "ABTF-01", Tipo = "Auto Bomba Tanque Florestal" }
    };

    public static readonly List<BombeiroRespostaDto> Bombeiros = new()
    {
        new() { Id = "bm-01", Matricula = "101234", Nome = "Cap. Ana Ribeiro", Patente = "Capitã" },
        new() { Id = "bm-02", Matricula = "101235", Nome = "Ten. Marcos Dias", Patente = "Tenente" },
        new() { Id = "bm-03", Matricula = "101236", Nome = "Sgt. Paulo Teixeira", Patente = "Sargento" },
        new() { Id = "bm-04", Matricula = "101237", Nome = "Cb. Juliana Alves", Patente = "Cabo" },
        new() { Id = "bm-05", Matricula = "101238", Nome = "Sd. Rafael Moura", Patente = "Soldado" },
        new() { Id = "bm-06", Matricula = "101239", Nome = "Sd. Camila Nunes", Patente = "Soldado" },
        new() { Id = "bm-07", Matricula = "101240", Nome = "Sgt. Diego Farias", Patente = "Sargento" },
        new() { Id = "bm-08", Matricula = "101241", Nome = "Cb. Bruno Carvalho", Patente = "Cabo" }
    };
}