// ======================================================================
// 🔹 CONFIGURAÇÕES BÁSICAS
// ======================================================================

// Taxas mensais que serão simuladas
const SIMULATION_RATES = [
  0.0185, // 1,85%
  0.0180, // 1,80%
  0.0178, // 1,78%
  0.0175, // 1,75%
  0.0172, // 1,72%
  0.0170, // 1,70%
  0.0168, // 1,68%
  0.0166  // 1,66%
];

// Prazo fixo para simulações (todas simulam até 96 parcelas)
const FIXED_NPER_TABLE = 96;

// ======================================================================
// 🔸 COEFICIENTES DE TROCO E COMISSÃO
// Cada tipo de tabela (Exclusiva, Plus, Power) tem seus próprios valores
// ======================================================================
const COEFICIENTES_TROCO = {
  exclusiva: {
    "1.85": 0.022974439,
    "1.80": 0.022565213,
    "1.78": 0.022402471,
    "1.75": 0.022159404,
    "1.72": 0.021917584,
    "1.70": 0.021757072,
    "1.68": 0.021597137,
    "1.66": 0.021437759
  },
  plus: {
    "1.85": 0,
    "1.80": 0,
    "1.78": 0,
    "1.75": 0,
    "1.72": 0,
    "1.70": 0,
    "1.68": 0,
    "1.66": 0
  },
  power: {
    "1.85": 0,
    "1.80": 0,
    "1.78": 0,
    "1.75": 0,
    "1.72": 0,
    "1.70": 0,
    "1.68": 0,
    "1.66": 0
  }
};

const COEFICIENTES_COMISSAO = {
  exclusiva: {
    "1.85": 0.002625,
    "1.80": 0.00225,
    "1.78": 0.0021,
    "1.75": 0.00195,
    "1.72": 0.00175,
    "1.70": 0.0016,
    "1.68": 0.0015,
    "1.66": 0.0014,
  },
  plus: {
    "1.85": 0.002775,
    "1.80": 0.0024,
    "1.78": 0.00225,
    "1.75": 0.00215,
    "1.72": 0.0019,
    "1.70": 0.00175,
    "1.68": 0.00165,
    "1.66": 0.00155,
  },
  power: {
    "1.85": 0.002975,
    "1.80": 0.0026,
    "1.78": 0.00245,
    "1.75": 0.00235,
    "1.72": 0.0021,
    "1.70": 0.00195,
    "1.68": 0.00185,
    "1.66": 0.00175,
  },
};


// ======================================================================
// 🔹 FORMATADORES DE NÚMERO E MOEDA (PT-BR)
// ======================================================================
const fmtBRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const fmtPct = new Intl.NumberFormat('pt-BR', { style: 'percent', minimumFractionDigits: 2 });
const fmtNum2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 });

// ======================================================================
// 🔸 FUNÇÕES DE AJUDA PARA FORMATAR E LER OS CAMPOS
// ======================================================================

// Remove tudo que não for número
function onlyDigits(str) {
  return (str || '').replace(/\D+/g, '');
}

// Converte texto tipo "R$ 1.200,00" para número 1200
function parseBRL(str) {
  const cents = onlyDigits(str);
  return cents ? Number(cents) / 100 : 0;
}

// Formata automaticamente o campo de dinheiro
function formatBRLInput(el) {
  const cursor = el.selectionStart;
  const antes = el.value;
  const valor = parseBRL(el.value);
  el.value = fmtBRL.format(valor);
  const delta = el.value.length - antes.length;
  el.setSelectionRange(cursor + delta, cursor + delta);
}

// Converte o campo de prazo ("84,00") para número 84
function parsePrazo(str) {
  const s = String(str).replace(/\D/g, '');
  if (!s) return 0;
  return s.length > 2 ? Number(s) / 100 : Number(s);
}

// ======================================================================
// 🔹 FUNÇÕES FINANCEIRAS (iguais do Excel)
// ======================================================================

// PMT: calcula o valor da parcela
function pmt(rate, nper, pv, fv = 0, type = 0) {
  if (rate === 0) return -(pv + fv) / nper;
  const p = Math.pow(1 + rate, nper);
  return -(rate * (fv + pv * p)) / ((1 + rate * type) * (p - 1));
}

// RATE: calcula a taxa de juros mensal
function rate(nper, pmt, pv, fv = 0, type = 0, guess = 0.01) {
  const MAX_IT = 100;
  const EPS = 1e-10;
  if (pv > 0 && pmt > 0) pmt = -pmt;
  let r = guess;
  for (let i = 0; i < MAX_IT; i++) {
    const t = Math.pow(1 + r, nper);
    const fr = pv * t + pmt * (1 + r * type) * (t - 1) / r + fv;
    const d = (pv * nper * Math.pow(1 + r, nper - 1)) +
      (pmt * (1 + r * type) * ((t - 1) / (r * r) - nper * t / r));
    const rn = r - fr / d;
    if (Math.abs(rn - r) < EPS) return rn;
    r = rn;
  }
  return r;
}

// ======================================================================
// 🔸 PEGANDO ELEMENTOS DO HTML
// ======================================================================
const els = {
  saldo: document.querySelector('#saldo'),
  parcela: document.querySelector('#parcela'),
  prazo: document.querySelector('#prazo'),
  kpiTaxa: document.querySelector('#kpi-taxa'),
  kpiTroco: document.querySelector('#kpi-troco'),
  kpiPrazo: document.querySelector('#kpi-prazo'),
  btnClear: document.querySelector('#btn-clear'),
  resultsTableBody: document.querySelector('#results-table tbody')
};

// ======================================================================
// 🔹 EVENTOS (executam funções quando o usuário digita ou clica)
// ======================================================================

// Atualiza valores quando o usuário digita
document.querySelectorAll('.money').forEach(inp => {
  inp.addEventListener('input', () => {
    formatBRLInput(inp);
    compute();
  });
});
document.querySelectorAll('.prazo').forEach(inp => inp.addEventListener('input', compute));

// Botão de limpar tudo
els.btnClear.addEventListener('click', () => {
  els.saldo.value = '';
  els.parcela.value = '';
  els.prazo.value = '';
  renderKPIs(null, null, null);
  renderSimulationTable([]);
});

// ======================================================================
// 🔸 FUNÇÃO PRINCIPAL — compute()
// ======================================================================
function compute() {
  const saldo = parseBRL(els.saldo.value);
  const parcela = parseBRL(els.parcela.value);
  const prazoAberto = parsePrazo(els.prazo.value);

  // Se algum campo estiver vazio, limpa tudo e sai
  if (saldo <= 0 || parcela <= 0 || prazoAberto <= 0) {
    renderKPIs(null, null, null);
    renderSimulationTable([]);
    return;
  }

  // Calcula prazo a acrescentar (quanto falta até 96)
  const prazoVolta = 96 - prazoAberto;

  // Troco mínimo de 5%
  const trocoMin = parcela * prazoVolta * 0.05;

  // Taxa aproximada com base nos dados do cliente
  const taxaAprox = rate(prazoAberto, parcela, saldo);

  // Mostra os valores nos KPIs
  renderKPIs(taxaAprox, trocoMin, prazoVolta);

  // Aqui montamos a tabela de simulação
  const resultados = [];

  SIMULATION_RATES.forEach(simRate => {
    const newPmt = parcela;
    if (!isFinite(newPmt)) return;

    // Taxa em formato string ex: "1.85"
    const taxaStr = (simRate * 100).toFixed(2);

    // Função interna pra calcular troco e comissão de cada tipo
    // Função para calcular troco e comissão conforme o tipo de tabela
    function calcular(tipo) {
      const coefTroco = COEFICIENTES_TROCO[tipo]?.[taxaStr] || 0;
      const coefComissao = COEFICIENTES_COMISSAO[tipo]?.[taxaStr] || 0;
      if (!coefTroco || !coefComissao) return { troco: 0, comissao: 0 };

      // 1. Cálculo do troco bruto
      const novoSaldo = parcela / coefTroco;
      const trocoBruto = novoSaldo - saldo;

      // 2. Define o desconto de acordo com o tipo
      let descontoPercentual = 0;
      switch (tipo) {
        case "exclusiva":
          descontoPercentual = 0;       // não desconta nada
          break;
        case "plus":
          descontoPercentual = 0.15;    // 15% de desconto
          break;
        case "power":
          descontoPercentual = 0.25;    // 25% de desconto
          break;
      }

      //Função para calcular e retirar o iof
      function calcularIOF(trocoBruto) {
        const IOF_FIXO = 0.0038;      // 0,38%
        const IOF_DIARIO = 0.000082;  // 0,0082% por dia
        const DIAS = 365;             // Sempre 365 dias no consignado

        const iofFixo = trocoBruto * IOF_FIXO;
        const iofDiario = trocoBruto * IOF_DIARIO * DIAS;

        return iofFixo + iofDiario;
      }

      let troco1 = trocoBruto - (trocoBruto * descontoPercentual);

      // Calcula o IOF real sobre o troco bruto
      let iof = calcularIOF(trocoBruto);

      // Subtrai o IOF real
      let troco = (troco1 - iof) - 30;


      // 4. Garante um valor mínimo de troco
      if (troco < 100 || troco < trocoMin) {
        troco = 0;
      }

      // 5. Calcula a comissão
      const comissao = saldo * coefComissao;

      // 6. Retorna os resultados
      return { troco, comissao };
    }


    const exclusiva = calcular("exclusiva");
    const plus = calcular("plus");
    const power = calcular("power");

    resultados.push({
      tabela: `${taxaStr}%`,
      prazo: FIXED_NPER_TABLE,
      saldoDevedor: fmtBRL.format(saldo),
      parcela: fmtBRL.format(Math.abs(newPmt)),
      trocoExclusiva: fmtBRL.format(exclusiva.troco),
      comissaoExclusiva: fmtBRL.format(exclusiva.comissao),
      trocoPlus: fmtBRL.format(plus.troco),
      comissaoPlus: fmtBRL.format(plus.comissao),
      trocoPower: fmtBRL.format(power.troco),
      comissaoPower: fmtBRL.format(power.comissao)
    });
  });

  // Exibe a tabela
  renderSimulationTable(resultados);
}

// ======================================================================
// 🔹 FUNÇÕES DE EXIBIÇÃO (render)
// ======================================================================
function renderKPIs(taxa, troco, prazoVolta) {
  els.kpiTaxa.textContent = (!taxa || !isFinite(taxa)) ? '—' : fmtPct.format(taxa);
  els.kpiTroco.textContent = (!troco || !isFinite(troco)) ? '—' : fmtBRL.format(troco);
  els.kpiPrazo.textContent = (!prazoVolta || !isFinite(prazoVolta)) ? '—' : fmtNum2.format(prazoVolta);
}

function renderSimulationTable(resultados) {
  const tbody = els.resultsTableBody;
  tbody.innerHTML = '';

  if (!resultados.length) return;

  resultados.forEach(linha => {
    const row = tbody.insertRow();
    row.insertCell().textContent = linha.tabela;
    row.insertCell().textContent = linha.prazo;
    row.insertCell().textContent = linha.saldoDevedor;
    row.insertCell().textContent = linha.parcela;
    row.insertCell().textContent = linha.trocoExclusiva;
    row.insertCell().textContent = linha.comissaoExclusiva;
    row.insertCell().textContent = linha.trocoPlus;
    row.insertCell().textContent = linha.comissaoPlus;
    row.insertCell().textContent = linha.trocoPower;
    row.insertCell().textContent = linha.comissaoPower;
  });
}

// Inicializa a tela zerada
renderKPIs(null, null, null);

document.addEventListener("DOMContentLoaded", () => {
  const rows = document.querySelectorAll(".results-table tbody tr");

  rows.forEach(row => {
    row.addEventListener("click", () => {
      // Remove seleção anterior
      rows.forEach(r => r.classList.remove("selected"));
      // Adiciona destaque na linha clicada
      row.classList.add("selected");
    });
  });
});


/// ------------------> Segundo card <------------------
// === Função RATE: já existente ===
// === Funções financeiras ===

// TAXA (equivalente à =TAXA do Excel)
function rate(nper, pmt, pv, fv = 0, type = 0, guess = 0.01) {
  const MAX_IT = 100;
  const EPS = 1e-10;
  if (pv > 0 && pmt > 0) pmt = -pmt;
  let r = guess;
  for (let i = 0; i < MAX_IT; i++) {
    const t = Math.pow(1 + r, nper);
    const fr = pv * t + pmt * (1 + r * type) * (t - 1) / r + fv;
    const d = (pv * nper * Math.pow(1 + r, nper - 1)) +
      (pmt * (1 + r * type) * ((t - 1) / (r * r) - nper * t / r));
    const rn = r - fr / d;
    if (Math.abs(rn - r) < EPS) return rn;
    r = rn;
  }
  return r;
}

// VP (Valor Presente) = saldo devedor
function pv(rate, nper, pmt, fv = 0, type = 0) {
  if (rate === 0) return -(fv + pmt * nper);
  const pvValue = -(fv + pmt * (1 + rate * type) * (Math.pow(1 + rate, nper) - 1) / rate) / Math.pow(1 + rate, nper);
  return pvValue;
}

// PGTO (Valor da Prestação)
function pmt(rate, nper, pv, fv = 0, type = 0) {
  if (rate === 0) return -(pv + fv) / nper;
  const pmtValue = -(pv * Math.pow(1 + rate, nper) + fv) * rate / ((1 + rate * type) * (Math.pow(1 + rate, nper) - 1));
  return pmtValue;
}

// NPER (Número de Parcelas)
function nper(rate, pmt, pv, fv = 0, type = 0) {
  if (rate === 0) return -(pv + fv) / pmt;
  return Math.log((pmt * (1 + rate * type) - fv * rate) /
    (pmt * (1 + rate * type) + pv * rate)) / Math.log(1 + rate);
}

// === Utilitários monetários ===
function parseMoney(value) {
  if (!value) return 0;
  return parseFloat(value.replace(/[R$\s.]/g, "").replace(",", ".")) || 0;
}

function formatMoney(value) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2
  });
}

// === Referências DOM ===
const mesesEl = document.getElementById("meses");
const taxaEl = document.getElementById("taxa");
const prestacaoEl = document.getElementById("prestacao");
const financiadoEl = document.getElementById("financiado");
const btnCalcular = document.getElementById("calcularCard");
const btnLimpar = document.getElementById("limparCard");
const btnVincular = document.getElementById("Vincular");

// === Função de alerta simples no topo ===
function exibirMensagem(msg, tipo = "erro") {
  const existente = document.querySelector(".alerta-temp");
  if (existente) existente.remove();

  const div = document.createElement("div");
  div.className = `alerta-temp ${tipo}`;
  div.textContent = msg;
  document.body.appendChild(div);

  setTimeout(() => div.remove(), 3000);
}

// === Estilos inline para o alerta ===
const estilo = document.createElement("style");
estilo.textContent = `
.alerta-temp {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  background: #ff7a08;
  color: #fff;
  padding: 10px 18px;
  border-radius: 8px;
  font-weight: 600;
  box-shadow: 0 4px 10px rgba(0,0,0,0.2);
  z-index: 9999;
}
.alerta-temp.ok { background: #10b981; }
`;
document.head.appendChild(estilo);

// === Botão Calcular ===
btnCalcular.addEventListener("click", () => {
  const nper = parseInt(mesesEl.value);
  const taxa = parseFloat(taxaEl.value.replace(",", ".")) / 100;
  const pmtValue = parseMoney(prestacaoEl.value);
  const pvValue = parseMoney(financiadoEl.value);

  // Verificação: pelo menos 3 campos devem estar preenchidos
  const preenchidos = [!!nper, !!taxaEl.value, !!pmtValue, !!pvValue].filter(Boolean).length;
  if (preenchidos < 3) {
    exibirMensagem("Preencha pelo menos 3 campos para calcular o quarto.");
    return;
  }

  // === Calcular Taxa ===
  if (!taxaEl.value && pmtValue && pvValue && nper) {
    const taxaCalc = rate(nper, -pmtValue, pvValue) * 100;
    taxaEl.value = taxaCalc.toFixed(2);
    exibirMensagem("Taxa calculada com sucesso!", "ok");
  }

  // === Calcular Prestação ===
  else if (!pmtValue && taxa && nper && pvValue) {
    const resultado = pmt(taxa, nper, pvValue);
    prestacaoEl.value = formatMoney(resultado * -1);
    exibirMensagem("Prestação calculada com sucesso!", "ok");
  }

  // === Calcular Saldo (VP) ===
  else if (!pvValue && taxa && nper && pmtValue) {
    const resultado = pv(taxa, nper, -pmtValue);
    financiadoEl.value = formatMoney(resultado);
    exibirMensagem("Saldo calculado com sucesso!", "ok");
  }

  // === Calcular Prazo (NPER) ===
  else if (!nper && taxa && pmtValue && pvValue) {
    const resultado = nper(taxa, -pmtValue, pvValue);
    mesesEl.value = Math.round(resultado);
    exibirMensagem("Prazo calculado com sucesso!", "ok");
  }

  else {
    exibirMensagem("Não foi possível identificar qual campo calcular.");
  }
});

// === Botão Limpar Campos ===
btnLimpar.addEventListener("click", () => {
  mesesEl.value = "";
  taxaEl.value = "";
  prestacaoEl.value = "";
  financiadoEl.value = "";
  exibirMensagem("Campos limpos!", "ok");
});


// === Vincular dados do Card 2 → Card 1 e recalcular ===
btnVincular.addEventListener("click", () => {
  const saldoPrincipal = document.getElementById("saldo");
  const parcelaPrincipal = document.getElementById("parcela");
  const prazoPrincipal = document.getElementById("prazo");

  if (!saldoPrincipal || !parcelaPrincipal || !prazoPrincipal) {
    exibirMensagem("Não foi possível encontrar os campos do simulador principal.");
    return;
  }

  const saldoCalc = financiadoEl.value.trim();
  const parcelaCalc = prestacaoEl.value.trim();
  const prazoCalc = mesesEl.value.trim();

  if (!saldoCalc && !parcelaCalc && !prazoCalc) {
    exibirMensagem("Preencha os campos da calculadora antes de vincular.");
    return;
  }

  // Define os valores no Card 1
  saldoPrincipal.value = saldoCalc;
  parcelaPrincipal.value = parcelaCalc;
  prazoPrincipal.value = prazoCalc;

  // 🔥 Dispara eventos "input" para recalcular tudo
  saldoPrincipal.dispatchEvent(new Event("input"));
  parcelaPrincipal.dispatchEvent(new Event("input"));
  prazoPrincipal.dispatchEvent(new Event("input"));

  exibirMensagem("Dados enviados e cálculo atualizado!", "ok");
});

let contador = 0;

// ------------------------------------------------------
// FORMATAR MOEDA
// ------------------------------------------------------
function formatarMoeda(valor) {
  let numero = valor.replace(/\D/g, "");
  if (numero === "") return "";
  return Number(numero / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function desformatarMoeda(valor) {
  if (!valor) return 0;
  return Number(valor.replace(/\D/g, "")) / 100;
}

// ------------------------------------------------------
// RESET TOTAL AO TROCAR SELETOR
// ------------------------------------------------------
function resetarCampos() {
  contador = 0;
  document.getElementById("parcelas").innerHTML = "";

  document.getElementById("nome").value = "";
  document.getElementById("cpf").value = "";

  document.getElementById("novoValor").value = "";
  document.getElementById("novoParcela").value = "";

  document.getElementById("novoAprovado").value = "";
  document.getElementById("novoParcelaSimples").value = "";
  document.getElementById("novoBanco").value = "";
  document.getElementById("novoAgencia").value = "";
  document.getElementById("novoConta").value = "";
}

// ------------------------------------------------------
// EXIBIR OU OCULTAR BLOCOS
// ------------------------------------------------------
function mostrarBlocos() {
  let tipo = document.getElementById("tipoSimulacao").value;

  resetarCampos();

  const btnAddParcela = document.querySelector(".btn-add-parcela");
  btnAddParcela.style.display = (tipo === "novo") ? "none" : "inline-block";

  document.getElementById("novoContrato").style.display =
    tipo === "portRefiNovo" ? "block" : "none";

  document.getElementById("novoSimples").style.display =
    tipo === "novo" ? "block" : "none";
}

// ------------------------------------------------------
// ADICIONAR PARCELA
// ------------------------------------------------------
function addParcela() {
  contador++;

  const div = document.createElement("div");
  div.classList.add("card");
  div.id = "parcela" + contador;

  div.innerHTML = `
        <h3>Parcela ${contador}</h3>

        <label>Valor da Parcela:</label>
        <input type="text" id="parcelaValor${contador}" class="input"
               oninput="this.value = formatarMoeda(this.value); atualizarEstorno(${contador});">

        <label>Banco:</label>
        <input type="text" id="banco${contador}" class="input">

        <label>Valor do Troco:</label>
        <input type="text" id="troco${contador}" class="input"
               oninput="this.value = formatarMoeda(this.value);">

        <label>Estorno:</label>
        <input type="text" id="estorno${contador}" class="input" disabled>

        <button class="btn btn-remove" onclick="removerParcela(${contador})">Remover Parcela</button>
    `;

  document.getElementById("parcelas").appendChild(div);
}

function removerParcela(id) {
  document.getElementById("parcela" + id).remove();
}

function atualizarEstorno(id) {
  document.getElementById("estorno" + id).value =
    document.getElementById("parcelaValor" + id).value;
}

// ------------------------------------------------------
// GERAR TEXTO + COPIAR DIRETO
// ------------------------------------------------------

function copyPhrase(texto) {
  // Tenta usar clipboard moderno
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(texto)
      .catch(() => fallbackCopy(texto)); // Se der erro, usa fallback
  } else {
    fallbackCopy(texto);
  }
}

function fallbackCopy(texto) {
  const temp = document.createElement("textarea");
  temp.value = texto;
  document.body.appendChild(temp);
  temp.select();
  document.execCommand("copy");
  document.body.removeChild(temp);
}


function gerarTexto() {
  let nome = document.getElementById("nome").value;
  let cpf = document.getElementById("cpf").value;
  let tipo = document.getElementById("tipoSimulacao").value;

  let texto = "";

  // ------------------------
  // PORT + REFI
  // ------------------------
  if (tipo === "portRefi") {

    texto += `Nome: ${nome}\nCPF: ${cpf}\n\nSIMULAÇÃO DE VALORES\n\n`;

    let total = 0;

    document.querySelectorAll(".card[id^='parcela']").forEach((p) => {
      let id = p.id.replace("parcela", "");
      let parcela = desformatarMoeda(document.getElementById("parcelaValor" + id).value);
      let banco = document.getElementById("banco" + id).value;
      let troco = desformatarMoeda(document.getElementById("troco" + id).value);

      let totalParcela = parcela + troco;
      total += totalParcela;

      texto += `📌\nparcela de R$${parcela.toFixed(2)} com banco ${banco}, libera de troco + estorno R$${totalParcela.toFixed(2)}\n\n`;
    });

    texto += `Total liberado: R$${total.toFixed(2)}`;
  }

  // ------------------------
  // PORT + REFI + NOVO
  // ------------------------
  else if (tipo === "portRefiNovo") {

    let totalParcelas = 0;

    texto += `💰 Simulação de valores disponíveis : 💰\n\n`;
    texto += `Nome: ${nome}\nCPF: ${cpf}\n\n`;

    texto += `1 - Simulação portabilidade + refinanciamento:\n`;

    document.querySelectorAll(".card[id^='parcela']").forEach((p) => {
      let id = p.id.replace("parcela", "");
      let parcela = desformatarMoeda(document.getElementById("parcelaValor" + id).value);
      let banco = document.getElementById("banco" + id).value;
      let troco = desformatarMoeda(document.getElementById("troco" + id).value);

      let total = parcela + troco;
      totalParcelas += total;

      texto += `parcela de R$${parcela.toFixed(2)} com banco ${banco}, libera de troco + estorno R$${total.toFixed(2)}\n`;
    });

    texto += `\n`;

    let novoValor = desformatarMoeda(document.getElementById("novoValor").value);
    let novoParcela = desformatarMoeda(document.getElementById("novoParcela").value);

    const proxMes = new Date();
    proxMes.setMonth(proxMes.getMonth() + 1);
    const mes = proxMes.toLocaleDateString("pt-BR", { month: "long" });
    const mesFmt = mes.charAt(0).toUpperCase() + mes.slice(1);

    texto += `2 - Contrato novo:\n`;
    texto += `Valor liberado: R$${novoValor.toFixed(2)}\n`;
    texto += `Parcela: R$${novoParcela.toFixed(2)}\n`;
    texto += `Primeiro desconto somente em ${mesFmt}\n\n`;

    texto += `Total Troco + Novo: R$${(totalParcelas + novoValor).toFixed(2)}\n\n`;
    texto += `Esses valores te ajudariam hoje?`;
  }

  // ------------------------
  // SIMULAÇÃO DE NOVO
  // ------------------------
  else if (tipo === "novo") {

    let val = desformatarMoeda(document.getElementById("novoAprovado").value);
    let parcela = desformatarMoeda(document.getElementById("novoParcelaSimples").value);
    let banco = document.getElementById("novoBanco").value;
    let agencia = document.getElementById("novoAgencia").value;
    let conta = document.getElementById("novoConta").value;

    const hoje = new Date().toLocaleDateString("pt-BR");

    texto += `💰Valor aprovado: R$${val.toFixed(2)}\n`;
    texto += `(parcela de apenas: R$${parcela.toFixed(2)})\n`;
    texto += `🏦\n\n`;
    texto += `Banco: ${banco}\n`;
    texto += `Agência: ${agencia}\n`;
    texto += `Conta: ${conta}\n`;
    texto += `Liberação: ${hoje} - em 30 minutos⏰\n\n`;
    texto += `Podemos fazer a liberação?`;
  }

  // COPIAR AUTOMÁTICO
  copyPhrase(texto);
  exibirMensagem("Texto Copiado!", "ok")
}


document.getElementById("openAumentoBtn").onclick = () => {
  document.getElementById("aumentoMenu").classList.add("active");
};

function fecharAumento() {
  document.getElementById("aumentoMenu").classList.remove("active");
}

function moedaParaNumero(v) {
  return Number(v.replace(/\./g, "").replace(",", ".").replace("R$", "").trim()) || 0;
}

function calcularAumento() {
  let salario = moedaParaNumero(document.getElementById("salarioAumento").value);

  if (salario <= 0) {
    alert("Digite um salário válido.");
    return;
  }

  // Regras:
  // Até 1518 → 7,18%
  // Acima   → 4%
  let percentual = salario <= 1518 ? 7.18 : 4.50;
  let aumento = salario * (percentual / 100);
  let margem = aumento * 0.35; // parcela

  let coef = 0.0237631291288437
  let liberacao = (margem / coef) - 0.30;

  // Formatação
  let parcelaF = margem.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  let liberacaoF = liberacao.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  let texto = `
            <h3>Simulação De Novo Aumento 2026</h3>
            <p><strong>Parcela:</strong> ${parcelaF}</p>
            <p><strong>Prazo:</strong> 96x</p>
            <p><strong>Liberação:</strong> ${liberacaoF}</p>
            <p><strong>Banco:</strong> Finanto Bank</p>
        `;

  let resultBox = document.getElementById("resultadoAumento");
  resultBox.style.display = "block";
  resultBox.innerHTML = texto;
}



