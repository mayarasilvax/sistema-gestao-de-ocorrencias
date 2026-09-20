"use client";

import { useEffect, useRef, useState } from "react";
import { ErroApi } from "@/lib/api/contratos";

interface EstadoRecurso<T> {
  dados: T | null;
  carregando: boolean;
  erro: string | null;
  recarregar: () => void;
  /** Atualiza o cache local sem nova ida à API (após um POST, por exemplo). */
  definir: (dados: T) => void;
}

interface Resultado<T> {
  /** Identifica a qual requisição este resultado pertence. */
  chave: string;
  dados: T | null;
  erro: string | null;
}

/**
 * Carregamento assíncrono com estados de carregando/erro.
 *
 * O estado de "carregando" é *derivado* — vale enquanto o resultado guardado
 * não corresponder à chave da requisição atual. Isso evita chamar `setState`
 * de forma síncrona dentro do efeito, que dispara renderizações em cascata.
 *
 * Deliberadamente simples: o MVP não tem volume que justifique uma biblioteca
 * de data fetching. Ao plugar o back-end real, trocar por TanStack Query é uma
 * substituição local, sem tocar nas telas.
 */
export function useRecurso<T>(
  carregar: () => Promise<T>,
  dependencias: unknown[] = [],
): EstadoRecurso<T> {
  const [gatilho, setGatilho] = useState(0);
  const chave = `${gatilho}|${JSON.stringify(dependencias)}`;

  const [resultado, setResultado] = useState<Resultado<T>>({
    chave: "",
    dados: null,
    erro: null,
  });

  // A função chega nova a cada renderização (os chamadores passam arrow
  // inline), então fica numa ref para não reiniciar a busca à toa. Este efeito
  // é declarado antes do de busca e, portanto, roda antes dele.
  const refCarregar = useRef(carregar);
  useEffect(() => {
    refCarregar.current = carregar;
  }, [carregar]);

  useEffect(() => {
    let cancelado = false;

    refCarregar
      .current()
      .then((dados) => {
        if (!cancelado) setResultado({ chave, dados, erro: null });
      })
      .catch((falha: unknown) => {
        if (cancelado) return;
        setResultado({
          chave,
          dados: null,
          erro:
            falha instanceof ErroApi
              ? falha.message
              : "Não foi possível carregar os dados.",
        });
      });

    return () => {
      cancelado = true;
    };
  }, [chave]);

  return {
    dados: resultado.dados,
    carregando: resultado.chave !== chave,
    erro: resultado.erro,
    recarregar: () => setGatilho((n) => n + 1),
    definir: (dados: T) => setResultado({ chave, dados, erro: null }),
  };
}
