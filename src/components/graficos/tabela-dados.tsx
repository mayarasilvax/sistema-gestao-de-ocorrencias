import type { ReactNode } from "react";

export function TabelaDados({
  titulo,
  colunas,
  linhas,
}: {
  titulo: string;
  colunas: string[];
  linhas: ReactNode[][];
}) {
  return (
    <details className="mt-4 rounded-md border border-input p-3">
      <summary className="cursor-pointer font-semibold text-primary">
        Visualizar dados em tabela — {titulo}
      </summary>
      <div
        className="mt-3 max-w-full overflow-x-auto"
        role="region"
        aria-label={titulo}
        tabIndex={0}
      >
        <table className="w-full text-left text-sm">
          <caption className="mb-2 text-left font-medium">{titulo}</caption>
          <thead>
            <tr>
              {colunas.map((c) => (
                <th key={c} scope="col" className="border-b p-2">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map((linha, i) => (
              <tr key={i}>
                {linha.map((celula, j) =>
                  j === 0 ? (
                    <th
                      key={j}
                      scope="row"
                      className="border-b p-2 font-normal"
                    >
                      {celula}
                    </th>
                  ) : (
                    <td key={j} className="border-b p-2 tabular">
                      {celula}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
