using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GestorOcorrencias.Api.Migrations
{
    /// <inheritdoc />
    public partial class AdicionarCamposFechamento : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "AssinadoEm",
                table: "Ocorrencias",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "HospitaisDestinoJson",
                table: "Ocorrencias",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "HouveApoioExterno",
                table: "Ocorrencias",
                type: "INTEGER",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "HouveEncaminhamentoHospitalar",
                table: "Ocorrencias",
                type: "INTEGER",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "HouveObito",
                table: "Ocorrencias",
                type: "INTEGER",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "HouveVitimas",
                table: "Ocorrencias",
                type: "INTEGER",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "MateriaisUtilizadosJson",
                table: "Ocorrencias",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "NenhumMaterialUtilizado",
                table: "Ocorrencias",
                type: "INTEGER",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "OrgaosApoioJson",
                table: "Ocorrencias",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "RelatoFinal",
                table: "Ocorrencias",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ResponsavelMatricula",
                table: "Ocorrencias",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ResponsavelNome",
                table: "Ocorrencias",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "VitimasJson",
                table: "Ocorrencias",
                type: "TEXT",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AssinadoEm",
                table: "Ocorrencias");

            migrationBuilder.DropColumn(
                name: "HospitaisDestinoJson",
                table: "Ocorrencias");

            migrationBuilder.DropColumn(
                name: "HouveApoioExterno",
                table: "Ocorrencias");

            migrationBuilder.DropColumn(
                name: "HouveEncaminhamentoHospitalar",
                table: "Ocorrencias");

            migrationBuilder.DropColumn(
                name: "HouveObito",
                table: "Ocorrencias");

            migrationBuilder.DropColumn(
                name: "HouveVitimas",
                table: "Ocorrencias");

            migrationBuilder.DropColumn(
                name: "MateriaisUtilizadosJson",
                table: "Ocorrencias");

            migrationBuilder.DropColumn(
                name: "NenhumMaterialUtilizado",
                table: "Ocorrencias");

            migrationBuilder.DropColumn(
                name: "OrgaosApoioJson",
                table: "Ocorrencias");

            migrationBuilder.DropColumn(
                name: "RelatoFinal",
                table: "Ocorrencias");

            migrationBuilder.DropColumn(
                name: "ResponsavelMatricula",
                table: "Ocorrencias");

            migrationBuilder.DropColumn(
                name: "ResponsavelNome",
                table: "Ocorrencias");

            migrationBuilder.DropColumn(
                name: "VitimasJson",
                table: "Ocorrencias");
        }
    }
}
