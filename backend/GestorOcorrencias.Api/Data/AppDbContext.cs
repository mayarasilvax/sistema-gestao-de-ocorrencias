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

    public DbSet<RegistroAuditoria> RegistrosAuditoria { get; set; }

    public DbSet<Usuario> Usuarios { get; set; }

    public DbSet<SequenciaProtocolo> SequenciasProtocolo { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Impede protocolos duplicados
        modelBuilder.Entity<Ocorrencia>()
            .HasIndex(o => o.Numero)
            .IsUnique();

        // Uma ocorrência pode possuir vários registros de auditoria
        modelBuilder.Entity<RegistroAuditoria>()
            .HasOne(a => a.Ocorrencia)
            .WithMany(o => o.Auditoria)
            .HasForeignKey(a => a.OcorrenciaId)
            .OnDelete(DeleteBehavior.Restrict);

        // Impede que dois usuários tenham a mesma matrícula
        modelBuilder.Entity<Usuario>()
            .HasIndex(u => u.Matricula)
            .IsUnique();

        modelBuilder.Entity<SequenciaProtocolo>()
            .HasKey(s => s.Periodo);
    }
}