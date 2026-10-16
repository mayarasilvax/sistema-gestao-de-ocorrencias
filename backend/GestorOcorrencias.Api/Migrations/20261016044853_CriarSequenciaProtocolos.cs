using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GestorOcorrencias.Api.Migrations
{
    /// <inheritdoc />
    public partial class CriarSequenciaProtocolos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "SequenciasProtocolo",
                columns: table => new
                {
                    Periodo = table.Column<string>(type: "TEXT", nullable: false),
                    UltimoNumero = table.Column<int>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SequenciasProtocolo", x => x.Periodo);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "SequenciasProtocolo");
        }
    }
}
