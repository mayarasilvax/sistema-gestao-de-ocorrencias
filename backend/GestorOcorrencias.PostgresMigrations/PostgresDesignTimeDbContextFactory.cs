using GestorOcorrencias.Api.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace GestorOcorrencias.PostgresMigrations;

public sealed class PostgresDesignTimeDbContextFactory
    : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args)
    {
        // Conexão ilustrativa usada somente para gerar
        // migrations. Não é necessário conectar ao banco.
        const string connectionString =
            "Host=localhost;Port=5432;" +
            "Database=gestor_ocorrencias_design;" +
            "Username=postgres";

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseNpgsql(
                connectionString,
                npgsql => npgsql.MigrationsAssembly(
                    typeof(PostgresDesignTimeDbContextFactory)
                        .Assembly.GetName().Name!
                )
            )
            .Options;

        return new AppDbContext(options);
    }
}