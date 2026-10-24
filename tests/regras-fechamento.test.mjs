import test from "node:test";
import assert from "node:assert/strict";
import { validarFechamento } from "../.test-build/regras.js";
import { UFS } from "../.test-build/catalogos.js";

// Dados fictícios. O CPF serve apenas para verificar dígitos, não identidade.
function ficha(vitimas = [{ id: "vit-teste", estado: "ILESA" }]) {
  return {
    houveVitimas: true,
    vitimas,
    houveObito: false,
    houveEncaminhamentoHospitalar: false,
    hospitaisDestino: [],
    houveApoioExterno: false,
    orgaosApoio: [],
    relatoFinal:
      "Atendimento fictício encerrado sem intercorrências para teste.",
    responsavelMatricula: "101234",
  };
}

for (const cpf of ["52998224725", "529.982.247-25"]) {
  test(`CPF válido aceito: ${cpf}`, () => {
    assert.equal(
      validarFechamento(ficha([{ id: "v1", estado: "ILESA", cpf }])).valido,
      true,
    );
  });
}
for (const cpf of ["11111111111", "52998224724", "123", "5299822472A"]) {
  test(`CPF inválido bloqueia fechamento: ${cpf}`, () => {
    const resultado = validarFechamento(
      ficha([{ id: "v1", estado: "ILESA", cpf }]),
    );
    assert.equal(resultado.valido, false);
    assert.ok(
      resultado.erros.some(
        (e) => e.campo === "vitimas" && e.mensagem.includes("CPF"),
      ),
    );
  });
}
for (const cpf of [undefined, "", "   "]) {
  test(`Documento opcional aceito (${JSON.stringify(cpf)})`, () => {
    assert.equal(
      validarFechamento(ficha([{ id: "v1", estado: "ILESA", cpf }])).valido,
      true,
    );
  });
}
test("CPF inválido na segunda vítima também é identificado", () => {
  const resultado = validarFechamento(ficha([
    { id: "v1", estado: "ILESA", cpf: "52998224725" },
    { id: "v2", estado: "ILESA", cpf: "11111111111" },
  ]));
  assert.equal(resultado.valido, false);
  assert.equal(resultado.erros.find(e => e.mensagem.includes("CPF")).alvo, "cpf-v2");
});

test("Hospital fora do catálogo pode ser informado", () => {
  const dados = {
    ...ficha(),
    houveEncaminhamentoHospitalar: true,
    hospitaisDestino: ["Hospital Fictício de Testes"],
  };
  assert.equal(validarFechamento(dados).valido, true);
});
test("Encaminhamento sem hospital continua bloqueado", () => {
  const resultado = validarFechamento({
    ...ficha(),
    houveEncaminhamentoHospitalar: true,
  });
  assert.ok(resultado.erros.some((e) => e.campo === "hospitaisDestino"));
});
test("Descrições de diferentes órgãos de apoio são aceitas", () => {
  const dados = {
    ...ficha(),
    houveApoioExterno: true,
    orgaosApoio: [
      "Polícia Militar — Viatura TESTE-01",
      "SAMU — Equipe TESTE-02",
    ],
  };
  assert.equal(validarFechamento(dados).valido, true);
});
test("Apoio sem órgão informado continua bloqueado", () => {
  assert.ok(
    validarFechamento({ ...ficha(), houveApoioExterno: true }).erros.some(
      (e) => e.campo === "orgaosApoio",
    ),
  );
});
test("Fechamento não exige campos de materiais", () => {
  const dados = ficha();
  assert.equal(Object.hasOwn(dados, "materiaisUtilizados"), false);
  assert.equal(Object.hasOwn(dados, "nenhumMaterialUtilizado"), false);
  assert.equal(validarFechamento(dados).valido, true);
});
test("Ocorrência sem vítimas pode ser concluída", () => {
  assert.equal(
    validarFechamento({ ...ficha([]), houveVitimas: false }).valido,
    true,
  );
});
test("Lista de UF contém 27 opções únicas, incluindo DF", () => {
  assert.equal(UFS.length, 27);
  assert.equal(new Set(UFS).size, 27);
  for (const uf of ["DF", "SP", "MG"]) assert.ok(UFS.includes(uf));
  assert.equal(UFS.includes("XX"), false);
});

// Aviso de expiração: não altera a assinatura nem a validade conferida pela API.
import { prazoSessao } from "../.test-build/prazo-sessao.js";
const agora = Date.UTC(2026, 9, 23, 12);
const tokenTeste = (exp) =>
  `cabecalho.${Buffer.from(JSON.stringify({ exp })).toString("base64url")}.assinatura-ficticia`;
for (const [segundos, esperado] of [
  [121, "ativa"],
  [120, "aviso"],
  [1, "aviso"],
  [0, "expirada"],
  [-1, "expirada"],
]) {
  test(`Prazo de sessão com ${segundos}s restantes: ${esperado}`, () => {
    assert.equal(
      prazoSessao(tokenTeste(agora / 1000 + segundos), agora),
      esperado,
    );
  });
}
test("Token ilegível ou sem expiração exige novo login", () => {
  for (const token of ["invalido", tokenTeste(undefined), tokenTeste("amanhã")])
    assert.equal(prazoSessao(token, agora), "expirada");
});

for (const idade of [-1, 131, 20.5]) {
  test(`Idade inválida gera orientação de correção: ${idade}`, () => {
    const resultado = validarFechamento(
      ficha([{ id: "v1", estado: "ILESA", idade }]),
    );
    assert.ok(resultado.erros.some((e) => e.campo === "idade"));
  });
}
test("Idade zero é aceita, sem confundir com campo vazio", () => {
  assert.equal(
    validarFechamento(ficha([{ id: "v1", estado: "ILESA", idade: 0 }])).valido,
    true,
  );
});
