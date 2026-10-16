using GestorOcorrencias.Api.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Mvc;
using System.Text;
using GestorOcorrencias.Api.Models;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;


var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite(
        builder.Configuration.GetConnectionString("DefaultConnection")
    )
);

builder.Services
    .AddControllers()
    .ConfigureApiBehaviorOptions(options =>
    {
        options.InvalidModelStateResponseFactory = context =>
        {
            Console.WriteLine(">>> MODEL STATE INVÁLIDO <<<");

            foreach (var erro in context.ModelState)
            {
                Console.WriteLine($"Campo: {erro.Key}");

                foreach (var mensagem in erro.Value.Errors)
                {
                    Console.WriteLine(
                        $"Erro: {mensagem.ErrorMessage}"
                    );

                    if (mensagem.Exception is not null)
                    {
                        Console.WriteLine(
                            $"Exceção: {mensagem.Exception.Message}"
                        );
                    }
                }
            }

            return new BadRequestObjectResult(context.ModelState);
        };
    });

builder.Services.AddOpenApi();

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendLocal", policy =>
    {
        policy.WithOrigins("http://localhost:3000")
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

app.MapControllers();

app.Run();