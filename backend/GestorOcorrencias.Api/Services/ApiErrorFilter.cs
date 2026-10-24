using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace GestorOcorrencias.Api.Services;

// Uniformiza também os conflitos retornados pelos controllers.
public sealed class ApiErrorFilter : IAlwaysRunResultFilter
{
    public void OnResultExecuting(ResultExecutingContext context)
    {
        if (context.Result is not ObjectResult result || result.StatusCode is not >= 400 || result.Value is null)
            return;
        var body = JsonSerializer.SerializeToElement(result.Value);
        if (body.TryGetProperty("erro", out _)) return;
        var mensagem = body.TryGetProperty("mensagem", out var texto)
            ? texto.GetString() : "Não foi possível concluir a operação.";
        result.Value = new
        {
            erro = new
            {
                codigo = result.StatusCode == 409 ? "TRANSICAO_INVALIDA" : "DADOS_INVALIDOS",
                mensagem
            }
        };
    }
    public void OnResultExecuted(ResultExecutedContext context) { }
}
