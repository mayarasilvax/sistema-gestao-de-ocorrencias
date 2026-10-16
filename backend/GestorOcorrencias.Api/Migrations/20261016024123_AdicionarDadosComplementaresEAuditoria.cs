using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GestorOcorrencias.Api.Migrations
{
    /// <inheritdoc />
    public partial class AdicionarDadosComplementaresEAuditoria : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Cep",
                table: "Ocorrencias",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Complemento",
                table: "Ocorrencias",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CriadoPorMatricula",
                table: "Ocorrencias",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "PontoReferencia",
                table: "Ocorrencias",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SolicitanteNome",
                table: "Ocorrencias",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SolicitanteTelefone",
                table: "Ocorrencias",
                type: "TEXT",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "RegistrosAuditoria",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    OcorrenciaId = table.Column<int>(type: "INTEGER", nullable: false),
                    Acao = table.Column<string>(type: "TEXT", nullable: false),
                    Descricao = table.Column<string>(type: "TEXT", nullable: false),
                    UsuarioMatricula = table.Column<string>(type: "TEXT", nullable: false),
                    UsuarioNome = table.Column<string>(type: "TEXT", nullable: false),
                    RegistradoEm = table.Column<DateTimeOffset>(type: "TEXT", nullable: false)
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
                name: "IX_RegistrosAuditoria_OcorrenciaId",
                table: "RegistrosAuditoria",
                column: "OcorrenciaId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "RegistrosAuditoria");

            migrationBuilder.DropColumn(
                name: "Cep",
                table: "Ocorrencias");

            migrationBuilder.DropColumn(
                name: "Complemento",
                table: "Ocorrencias");

            migrationBuilder.DropColumn(
                name: "CriadoPorMatricula",
                table: "Ocorrencias");

            migrationBuilder.DropColumn(
                name: "PontoReferencia",
                table: "Ocorrencias");

            migrationBuilder.DropColumn(
                name: "SolicitanteNome",
                table: "Ocorrencias");

            migrationBuilder.DropColumn(
                name: "SolicitanteTelefone",
                table: "Ocorrencias");
        }
    }
}
