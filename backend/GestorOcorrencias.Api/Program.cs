using GestorOcorrencias.Api.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Mvc;
using System.Text;
using GestorOcorrencias.Api.Models;
using GestorOcorrencias.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;


var builder = WebApplication.CreateBuilder(args);

// Seleciona o provedor do banco conforme a configuração do ambiente.
// Desenvolvimento: SQLite
// Produção: PostgreSQL

var databaseProvider =
    builder.Configuration["Database:Provider"] ?? "Sqlite";

var connectionString =
    builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException(
        "A string de conexão DefaultConnection não foi configurada."
    );

builder.Services.AddDbContext<AppDbContext>(options =>
{
    switch (databaseProvider.ToLowerInvariant())
    {
        case "sqlite":
            options.UseSqlite(connectionString);
            break;

        case "postgresql":
            options.UseNpgsql(connectionString);
            break;

        default:
            throw new InvalidOperationException(
                $"Provedor de banco não suportado: {databaseProvider}"
            );
    }
});

builder.Services
    .AddControllers(options => options.Filters.Add<ApiErrorFilter>())
    .ConfigureApiBehaviorOptions(options =>
    {
        options.InvalidModelStateResponseFactory = context =>
        {
            return new BadRequestObjectResult(new
            {
                erro = new
                {
                    codigo = "DADOS_INVALIDOS",
                    mensagem = "Confira os campos informados.",
                    campos = context.ModelState
                        .Where(campo => campo.Value?.Errors.Count > 0)
                        .SelectMany(campo => campo.Value!.Errors.Select(_ => new
                        {
                            campo = campo.Key,
                            mensagem = "Valor ausente ou inválido."
                        }))
                }
            });
        };
    });

builder.Services.AddOpenApi();

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendLocal", policy =>
    {
        var origens = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
            ?? ["http://localhost:3000"];
        policy.WithOrigins(origens)
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// Serviço responsável por gerar e verificar hashes de senha
builder.Services.AddScoped<
    IPasswordHasher<Usuario>,
    PasswordHasher<Usuario>>();

// Configurações do JWT
var jwtKey = builder.Configuration["Jwt:Key"];

if (string.IsNullOrWhiteSpace(jwtKey) ||
    Encoding.UTF8.GetByteCount(jwtKey) < 32)
{
    throw new InvalidOperationException(
        "Configure Jwt:Key com pelo menos 32 bytes."
    );
}

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = "GestorOcorrencias.Api",

            ValidateAudience = true,
            ValidAudience = "GestorOcorrencias.Frontend",

            ValidateLifetime = true,

            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtKey)
            ),

            ClockSkew = TimeSpan.FromMinutes(1)
        };
    });

builder.Services.AddAuthorization();

var app = builder.Build();

// Respostas públicas não expõem detalhes internos da conexão ou da exceção.
app.UseExceptionHandler(handler => handler.Run(async context =>
{
    context.Response.StatusCode = 500;
    await context.Response.WriteAsJsonAsync(new
    {
        erro = new { codigo = "ERRO_INTERNO", mensagem = "Não foi possível concluir a operação. Tente novamente." }
    });
}));
app.UseStatusCodePages(async status =>
{
    var response = status.HttpContext.Response;
    var codigo = response.StatusCode switch
    {
        401 => "NAO_AUTENTICADO",
        403 => "ACESSO_NEGADO",
        404 => "NAO_ENCONTRADO",
        _ => "DADOS_INVALIDOS"
    };
    var mensagem = response.StatusCode switch
    {
        401 => "Sessão inválida ou expirada. Faça login novamente.",
        403 => "Seu perfil não tem permissão para esta operação.",
        404 => "Recurso não encontrado.",
        _ => "Não foi possível concluir a operação."
    };
    await response.WriteAsJsonAsync(new { erro = new { codigo, mensagem } });
});

// Cria usuários fictícios apenas no ambiente de desenvolvimento
if (app.Environment.IsDevelopment())
{
    await UsuariosDevSeeder.SemearAsync(
        app.Services,
        app.Configuration
    );
}

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

// Em desenvolvimento local utilizamos HTTP.
// Na Azure, as requisições deverão utilizar HTTPS.
// app.UseHttpsRedirection();

app.UseCors("FrontendLocal");

app.UseAuthentication();

app.UseAuthorization();

app.MapGet("/health/live", () => Results.Ok(new { status = "ativo" }));
app.MapGet("/health/ready", async (AppDbContext db) =>
{
    try
    {
        return await db.Database.CanConnectAsync()
            ? Results.Ok(new { status = "pronto" })
            : Results.Json(new { status = "banco_indisponivel" }, statusCode: 503);
    }
    catch
    {
        return Results.Json(new { status = "banco_indisponivel" }, statusCode: 503);
    }
});
app.MapControllers();

app.Run();