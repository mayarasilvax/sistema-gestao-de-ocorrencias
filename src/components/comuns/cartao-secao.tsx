import { cn } from "@/lib/utils";

/**
 * Bloco branco com faixa vermelha à esquerda e título em vermelho — o padrão
 * visual dos mockups, reaproveitado em todas as telas.
 */
export function CartaoSecao({
  titulo,
  descricao,
  acao,
  children,
  className,
}: {
  titulo?: string;
  descricao?: string;
  acao?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("cartao-secao p-5 sm:p-6", className)}>
      {titulo ? (
        <header className="titulo-secao mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate">{titulo}</h2>
            {descricao ? (
              <p className="mt-1 text-sm font-normal text-muted-foreground">
                {descricao}
              </p>
            ) : null}
          </div>
          {acao ? <div className="shrink-0">{acao}</div> : null}
        </header>
      ) : null}
      {children}
    </section>
  );
}
