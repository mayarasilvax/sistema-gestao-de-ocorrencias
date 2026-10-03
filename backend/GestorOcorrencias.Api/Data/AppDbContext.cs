using GestorOcorrencias.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GestorOcorrencias.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<Ocorrencia> Ocorrencias { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
    base.OnModelCreating(modelBuilder);

    modelBuilder.Entity<Ocorrencia>()
        .HasIndex(o => o.Numero)
        .IsUnique();
}
}