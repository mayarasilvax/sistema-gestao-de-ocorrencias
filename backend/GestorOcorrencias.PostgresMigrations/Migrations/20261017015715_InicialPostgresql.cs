using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace GestorOcorrencias.PostgresMigrations.Migrations
{
    /// <inheritdoc />
    public partial class InicialPostgresql : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Ocorrencias",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Numero = table.Column<string>(type: "text", nullable: false),
                    Gravidade = table.Column<string>(type: "text", nullable: false),
                    ViaturasIdsJson = table.Column<string>(type: "text", nullable: false),
                    EquipeIdsJson = table.Column<string>(type: "text", nullable: false),
                    Status = table.Column<string>(type: "text", nullable: false),
                    Origem = table.Column<string>(type: "text", nullable: false),
                    Natureza = table.Column<string>(type: "text", nullable: false),
                    Titulo = table.Column<string>(type: "text", nullable: false),
                    DescricaoInicial = table.Column<string>(type: "text", nullable: false),
                    Logradouro = table.Column<string>(type: "text", nullable: false),
                    NumeroEndereco = table.Column<string>(type: "text", nullable: false),
                    Bairro = table.Column<string>(type: "text", nullable: false),
                    Cidade = table.Column<string>(type: "text", nullable: false),
                    Uf = table.Column<string>(type: "text", nullable: false),
                    Cep = table.Column<string>(type: "text", nullable: true),
                    Complemento = table.Column<string>(type: "text", nullable: true),
                    PontoReferencia = table.Column<string>(type: "text", nullable: true),
                    SolicitanteNome = table.Column<string>(type: "text", nullable: true),
                    SolicitanteTelefone = table.Column<string>(type: "text", nullable: true),
                    CriadoPorMatricula = table.Column<string>(type: "text", nullable: true),
                    Abertura = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    SaidaGaragem = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    ChegadaLocal = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    Regresso = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    ChegadaQuartel = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    CriadoEm = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    AtualizadoEm = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    HouveVitimas = table.Column<bool>(type: "boolean", nullable: true),
                    VitimasJson = table.Column<string>(type: "text", nullable: true),
                    HouveObito = table.Column<bool>(type: "boolean", nullable: true),
                    HouveEncaminhamentoHospitalar = table.Column<bool>(type: "boolean", nullable: true),
                    HospitaisDestinoJson = table.Column<string>(type: "text", nullable: true),
                    HouveApoioExterno = table.Column<bool>(type: "boolean", nullable: true),
                    OrgaosApoioJson = table.Column<string>(type: "text", nullable: true),
                    MateriaisUtilizadosJson = table.Column<string>(type: "text", nullable: true),
                    NenhumMaterialUtilizado = table.Column<bool>(type: "boolean", nullable: true),
                    RelatoFinal = table.Column<string>(type: "text", nullable: true),
                    ResponsavelMatricula = table.Column<string>(type: "text", nullable: true),
                    ResponsavelNome = table.Column<string>(type: "text", nullable: true),
                    AssinadoEm = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Ocorrencias", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "SequenciasProtocolo",
                columns: table => new
                {
                    Periodo = table.Column<string>(type: "text", nullable: false),
                    UltimoNumero = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SequenciasProtocolo", x => x.Periodo);
                });

            migrationBuilder.CreateTable(
                name: "Usuarios",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Matricula = table.Column<string>(type: "text", nullable: false),
                    Nome = table.Column<string>(type: "text", nullable: false),
                    Patente = table.Column<string>(type: "text", nullable: false),
                    Quartel = table.Column<string>(type: "text", nullable: false),
                    Papel = table.Column<string>(type: "text", nullable: false),
                    SenhaHash = table.Column<string>(type: "text", nullable: false),
                    Ativo = table.Column<bool>(type: "boolean", nullable: false),
                    CriadoEm = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Usuarios", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "RegistrosAuditoria",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    OcorrenciaId = table.Column<int>(type: "integer", nullable: false),
                    Acao = table.Column<string>(type: "text", nullable: false),
                    Descricao = table.Column<string>(type: "text", nullable: false),
                    UsuarioMatricula = table.Column<string>(type: "text", nullable: false),
                    UsuarioNome = table.Column<string>(type: "text", nullable: false),
                    RegistradoEm = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RegistrosAuditoria", x => x.Id);
                    table.ForeignKey(
                        name: "FK_RegistrosAuditoria_Ocorrencias_OcorrenciaId",
                        column: x => x.OcorrenciaId,
                        principalTable: "Ocorrencias",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Ocorrencias_Numero",
                table: "Ocorrencias",
                column: "Numero",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_RegistrosAuditoria_OcorrenciaId",
                table: "RegistrosAuditoria",
                column: "OcorrenciaId");

            migrationBuilder.CreateIndex(
                name: "IX_Usuarios_Matricula",
                table: "Usuarios",
                column: "Matricula",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "RegistrosAuditoria");

            migrationBuilder.DropTable(
                name: "SequenciasProtocolo");

            migrationBuilder.DropTable(
                name: "Usuarios");

            migrationBuilder.DropTable(
                name: "Ocorrencias");
        }
    }
}
