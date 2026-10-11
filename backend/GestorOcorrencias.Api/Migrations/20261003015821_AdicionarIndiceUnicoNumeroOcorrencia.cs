using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GestorOcorrencias.Api.Migrations
{
    /// <inheritdoc />
    public partial class AdicionarIndiceUnicoNumeroOcorrencia : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "IX_Ocorrencias_Numero",
                table: "Ocorrencias",
                column: "Numero",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Ocorrencias_Numero",
                table: "Ocorrencias");
        }
    }
}
