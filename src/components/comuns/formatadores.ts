/** Formatação consistente de datas, horas e durações em todas as telas. */

const FUSO = "America/Sao_Paulo";

const dataHora = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: FUSO,
});

const somenteData = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeZone: FUSO,
});

const somenteHora = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: FUSO,
});

const diaMes = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  timeZone: FUSO,
});

export function formatarDataHora(iso?: string): string {
  return iso ? dataHora.format(new Date(iso)) : "—";
}

export function formatarData(iso?: string): string {
  return iso ? somenteData.format(new Date(iso)) : "—";
}

export function formatarHora(iso?: string): string {
  return iso ? somenteHora.format(new Date(iso)) : "—";
}

export function formatarDiaMes(iso: string): string {
  return diaMes.format(new Date(`${iso}T12:00:00`));
}

/** 95 → "1h 35min"; 42 → "42min"; null → "—". */
export function formatarDuracao(minutos: number | null | undefined): string {
  if (minutos === null || minutos === undefined) return "—";
  if (minutos < 60) return `${minutos}min`;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto === 0 ? `${horas}h` : `${horas}h ${resto}min`;
}

/** Tempo decorrido desde um instante, para a lista de ocorrências ativas. */
export function formatarDecorrido(iso: string, agora: number = Date.now()): string {
  const minutos = Math.max(
    0,
    Math.floor((agora - new Date(iso).getTime()) / 60000),
  );
  return formatarDuracao(minutos);
}

export function formatarEndereco(endereco: {
  logradouro: string;
  numero?: string;
  bairro: string;
  cidade: string;
  uf: string;
}): string {
  const inicio = endereco.numero
    ? `${endereco.logradouro}, ${endereco.numero}`
    : endereco.logradouro;
  return `${inicio} — ${endereco.bairro}, ${endereco.cidade}/${endereco.uf}`;
}
