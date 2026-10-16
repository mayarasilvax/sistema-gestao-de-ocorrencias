using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GestorOcorrencias.Api.Migrations
{
    /// <inheritdoc />
    public partial class AdicionarRecursosOcorrencia : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "EquipeIdsJson",
                table: "Ocorrencias",
                type: "TEXT",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "Gravidade",
                table: "Ocorrencias",
                type: "TEXT",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "ViaturasIdsJson",
                table: "Ocorrencias",
                type: "TEXT",
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "EquipeIdsJson",
                table: "Ocorrencias");

            migrationBuilder.DropColumn(
                name: "Gravidade",
                table: "Ocorrencias");

            migrationBuilder.DropColumn(
                name: "ViaturasIdsJson",
                table: "Ocorrencias");
        }
    }
}
