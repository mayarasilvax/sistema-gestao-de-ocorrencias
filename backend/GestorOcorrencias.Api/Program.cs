using GestorOcorrencias.Api.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Mvc;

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

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

// app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.Run();
