using GestorOcorrencias.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace GestorOcorrencias.Api.Data;

public static class UsuariosDevSeeder
{
    public static async Task SemearAsync(
        IServiceProvider servicos,
        IConfiguration configuracao)
    {
        using var escopo = servicos.CreateScope();

        var banco = escopo.ServiceProvider
            .GetRequiredService<AppDbContext>();

        var hasher = escopo.ServiceProvider
            .GetRequiredService<IPasswordHasher<Usuario>>();

        var usuarios = new[]
        {
            new
            {
                Matricula = "101235",
                Nome = "Ten. Marcos Dias",
                Patente = "Tenente",
                Papel = "PLANTONISTA",
                ChaveSenha = "DevUsers:Plantonista:Senha"
            },
            new
            {
                Matricula = "101234",
                Nome = "Cap. Ana Ribeiro",
                Patente = "Capitã",
                Papel = "BOMBEIRO",
                ChaveSenha = "DevUsers:Bombeiro:Senha"
            }
        };

        foreach (var dados in usuarios)
        {
            var senha = configuracao[dados.ChaveSenha];

            if (string.IsNullOrWhiteSpace(senha))
            {
                throw new InvalidOperationException(
                    $"Configure o segredo {dados.ChaveSenha}."
                );
            }

            var existe = await banco.Usuarios.AnyAsync(
                u => u.Matricula == dados.Matricula
            );

            if (existe)
                continue;

            var usuario = new Usuario
            {
                Matricula = dados.Matricula,
                Nome = dados.Nome,
                Patente = dados.Patente,
                Quartel = "Quartel de Testes",
                Papel = dados.Papel,
                Ativo = true,
                CriadoEm = DateTimeOffset.UtcNow
            };

            usuario.SenhaHash = hasher.HashPassword(
                usuario,
                senha
            );

            banco.Usuarios.Add(usuario);
        }

        await banco.SaveChangesAsync();
    }
}