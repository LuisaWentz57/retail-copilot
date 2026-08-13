/* =========================================================================
   RETAIL COPILOT — script.js
   Toda a lógica roda 100% no navegador. Nenhuma chamada de API externa.
   Os dados abaixo são simulados, mas as relações entre eles (giro =
   vendas do período ÷ estoque médio) são coerentes, para que filtros,
   ordenações e o "Copilot" produzam respostas consistentes.
   ========================================================================= */

/* =========================================================================
   1) DADOS SIMULADOS
   Cada produto tem: nome, categoria, vendas (R$ no período), volume
   (unidades vendidas), estoque (unidades em estoque) e giro.
   giro = volume vendido no período / estoque médio (arredondado a 1 casa).
   status é calculado automaticamente a partir do giro (ver getStatus).
   ========================================================================= */
const PRODUCTS = [
  { nome: "Arroz Tipo 1 5kg",       categoria: "Mercearia",  vendas: 24800, volume: 1240, estoque: 180  },
  { nome: "Feijão Carioca 1kg",     categoria: "Mercearia",  vendas: 12600, volume: 2100, estoque: 260  },
  { nome: "Café 500g",              categoria: "Mercearia",  vendas: 15280, volume: 980,  estoque: 210  },
  { nome: "Açúcar Refinado 1kg",    categoria: "Mercearia",  vendas: 9200,  volume: 1840, estoque: 640  },
  { nome: "Óleo de Soja 900ml",     categoria: "Mercearia",  vendas: 11400, volume: 1520, estoque: 705  },

  { nome: "Refrigerante Cola 2L",   categoria: "Bebidas",    vendas: 21600, volume: 3600, estoque: 540  },
  { nome: "Água Mineral 1,5L",      categoria: "Bebidas",    vendas: 8400,  volume: 4200, estoque: 610  },
  { nome: "Cerveja Lager 350ml",    categoria: "Bebidas",    vendas: 26900, volume: 5380, estoque: 980  },
  { nome: "Suco de Laranja 1L",     categoria: "Bebidas",    vendas: 7300,  volume: 1460, estoque: 690  },

  { nome: "Leite Integral 1L",      categoria: "Laticínios", vendas: 18420, volume: 2840, estoque: 320  },
  { nome: "Iogurte Natural",        categoria: "Laticínios", vendas: 6840,  volume: 1120, estoque: 850  },
  { nome: "Queijo Muçarela 400g",   categoria: "Laticínios", vendas: 14100, volume: 940,  estoque: 260  },
  { nome: "Manteiga 200g",          categoria: "Laticínios", vendas: 9600,  volume: 960,  estoque: 410  },

  { nome: "Sabonete em Barra",      categoria: "Higiene",    vendas: 5200,  volume: 2080, estoque: 980  },
  { nome: "Shampoo 350ml",          categoria: "Higiene",    vendas: 8900,  volume: 890,  estoque: 610  },
  { nome: "Creme Dental 90g",       categoria: "Higiene",    vendas: 6100,  volume: 1220, estoque: 940  },
  { nome: "Papel Higiênico 12un",   categoria: "Higiene",    vendas: 10800, volume: 1080, estoque: 720  },

  { nome: "Detergente 500ml",       categoria: "Limpeza",    vendas: 4700,  volume: 1880, estoque: 1150 },
  { nome: "Amaciante 2L",           categoria: "Limpeza",    vendas: 5800,  volume: 580,  estoque: 470  },
  { nome: "Água Sanitária 1L",      categoria: "Limpeza",    vendas: 3900,  volume: 1300, estoque: 980  },

  { nome: "Banana Prata kg",        categoria: "Hortifruti", vendas: 6200,  volume: 2480, estoque: 210  },
  { nome: "Tomate kg",              categoria: "Hortifruti", vendas: 5400,  volume: 1350, estoque: 190  },
  { nome: "Alface Crespa un",       categoria: "Hortifruti", vendas: 2100,  volume: 1400, estoque: 95   },

  { nome: "Biscoito Recheado",      categoria: "Snacks",     vendas: 8420,  volume: 1840, estoque: 920  },
  { nome: "Salgadinho 100g",        categoria: "Snacks",     vendas: 5100,  volume: 1020, estoque: 780  },
  { nome: "Chocolate ao Leite",     categoria: "Snacks",     vendas: 7300,  volume: 1460, estoque: 690  },
];

/* KPIs do topo (resumo executivo) */
const KPIS = [
  { label: "Vendas",  value: "R$ 182.400", sub: "Últimos 30 dias", trend: "+8,2% vs. período anterior", dir: "up"   },
  { label: "Volume",  value: "14.820 un.", sub: "Unidades vendidas", trend: "+5,7%",                     dir: "up"   },
  { label: "Giro",    value: "4,8x",       sub: "Giro médio da operação", trend: "+0,6x",                dir: "up"   },
  { label: "Estoque", value: "R$ 384.200", sub: "Valor total em estoque", trend: "-2,1%",                dir: "down" },
];

/* Alertas de "O que merece sua atenção" */
const ALERTS = [
  {
    tone: "risk", icon: "🔴", kicker: "Risco de baixo giro",
    title: "18 produtos estão com giro abaixo do esperado.",
    impact: "R$ 28.400 em estoque parado", impactTone: "risk",
    button: "Ver produtos", filter: "baixo-giro"
  },
  {
    tone: "warn", icon: "🟡", kicker: "Atenção ao volume",
    title: "A categoria Bebidas representa 32% do volume vendido, mas seu crescimento desacelerou.",
    impact: null,
    button: "Analisar categoria", filter: "maior-volume"
  },
  {
    tone: "opp", icon: "🟢", kicker: "Oportunidade de venda",
    title: "12 produtos apresentam alta demanda e baixo estoque relativo.",
    impact: "+R$ 18.600 de potencial", impactTone: "opp",
    button: "Ver oportunidades", filter: "alto-giro"
  },
  {
    tone: "risk", icon: "🔴", kicker: "Risco de ruptura",
    title: "7 produtos podem ficar sem estoque nos próximos dias.",
    impact: null,
    button: "Ver produtos", filter: "ruptura"
  },
];

/* Giro médio por categoria (para o gráfico "Giro por categoria") */
const TURNOVER_BY_CATEGORY = [
  { categoria: "Mercearia",  giro: 6.1 },
  { categoria: "Laticínios", giro: 5.4 },
  { categoria: "Bebidas",    giro: 4.9 },
  { categoria: "Hortifruti", giro: 4.2 },
  { categoria: "Higiene",    giro: 2.6 },
  { categoria: "Limpeza",    giro: 2.1 },
];

/* Série de 7 dias para "Vendas x Volume" */
const TREND = {
  labels: ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"],
  vendas: [22800, 24100, 23500, 26200, 29800, 33900, 22100],
  volume: [1820,  1960,  1890,  2040,  2260,  2610,  1780],
};

/* Plano de ação gerado pelo Copilot */
const ACTION_PLAN = [
  {
    title: "Aumentar exposição — Café 500g",
    desc: "O produto apresenta aumento de 18% nas vendas e giro acima da média.",
    reco: "Aumentar exposição na loja e avaliar uma ação promocional.",
    impactLabel: "Impacto potencial: +R$ 4.200",
    impactTone: "pos"
  },
  {
    title: "Reduzir estoque — Biscoito Recheado",
    desc: "O produto apresenta baixo giro e estoque elevado.",
    reco: "Reduzir reposição e criar ação promocional para acelerar o giro.",
    impactLabel: "Estoque em risco: R$ 8.400",
    impactTone: "neg"
  },
  {
    title: "Priorizar compra — Leite Integral",
    desc: "Alta velocidade de venda e estoque abaixo do nível recomendado.",
    reco: "Antecipar pedido ao fornecedor.",
    impactLabel: "Vendas potencialmente protegidas: R$ 6.800",
    impactTone: "pos"
  },
];

/* =========================================================================
   2) DERIVAR GIRO E STATUS A PARTIR DOS DADOS
   ========================================================================= */
function enrichProducts(list){
  return list.map((p, i) => {
    const giro = Math.round((p.volume / p.estoque) * 10) / 10;
    return { id: i, ...p, giro, status: getStatus(giro) };
  });
}

function getStatus(giro){
  if (giro >= 4)   return { label: "Excelente", tone: "green" };
  if (giro >= 3)   return { label: "Atenção",   tone: "yellow" };
  return               { label: "Baixo giro", tone: "red"   };
}

const productData = enrichProducts(PRODUCTS);

/* Produtos com risco de ruptura simulado: estoque baixo em relação ao volume (< 12% do volume) */
function isRuptureRisk(p){
  return (p.estoque / p.volume) < 0.13;
}

/* =========================================================================
   3) FORMATADORES
   ========================================================================= */
const fmtBRL = (n) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const fmtNum = (n) => n.toLocaleString("pt-BR");

/* =========================================================================
   4) RENDER — KPIs
   ========================================================================= */
function renderKPIs(){
  const grid = document.getElementById("kpiGrid");
  grid.innerHTML = KPIS.map(k => `
    <div class="kpi-card">
      <div class="kpi-label">${k.label}</div>
      <div class="kpi-value">${k.value}</div>
      <div class="kpi-sub">${k.sub}</div>
      <div class="kpi-trend ${k.dir}">${k.dir === "up" ? "▲" : "▼"} ${k.trend}</div>
    </div>
  `).join("");
}

/* =========================================================================
   5) RENDER — ALERTAS
   ========================================================================= */
function renderAlerts(){
  const grid = document.getElementById("alertGrid");
  grid.innerHTML = ALERTS.map(a => `
    <div class="alert-card ${a.tone}">
      <div class="alert-top">
        <span class="alert-icon">${a.icon}</span>
        <span class="alert-kicker">${a.kicker}</span>
      </div>
      <div class="alert-title">${a.title}</div>
      ${a.impact ? `<div class="alert-impact">Impacto estimado: <strong>${a.impact}</strong></div>` : ""}
      <button class="alert-btn" data-filter="${a.filter}">${a.button}</button>
    </div>
  `).join("");

  grid.querySelectorAll(".alert-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      applyFilter(btn.dataset.filter);
      document.querySelector(".products").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

/* =========================================================================
   6) TABELA DE PRODUTOS — FILTRO + ORDENAÇÃO
   ========================================================================= */
let currentFilter = "todos";
let currentSort = { key: "vendas", dir: "desc" };

function getFilteredProducts(){
  let list = [...productData];
  switch (currentFilter){
    case "alto-giro":  list = list.filter(p => p.giro >= 4); break;
    case "baixo-giro": list = list.filter(p => p.giro < 3); break;
    case "maior-venda":  list = [...list].sort((a,b)=>b.vendas-a.vendas).slice(0, 10); break;
    case "maior-volume": list = [...list].sort((a,b)=>b.volume-a.volume).slice(0, 10); break;
    case "ruptura": list = list.filter(isRuptureRisk); break;
    default: break;
  }
  return list;
}

function sortProducts(list){
  const { key, dir } = currentSort;
  const sorted = [...list].sort((a, b) => {
    let va = a[key], vb = b[key];
    if (typeof va === "string") { va = va.toLowerCase(); vb = vb.toLowerCase(); }
    if (va < vb) return dir === "asc" ? -1 : 1;
    if (va > vb) return dir === "asc" ? 1 : -1;
    return 0;
  });
  return sorted;
}

function renderTable(){
  const tbody = document.getElementById("productTableBody");
  const list = sortProducts(getFilteredProducts());

  tbody.innerHTML = list.map(p => `
    <tr>
      <td class="product-name">${p.nome}</td>
      <td class="product-cat">${p.categoria}</td>
      <td class="num">${fmtBRL(p.vendas)}</td>
      <td class="num">${fmtNum(p.volume)}</td>
      <td class="num">${p.giro.toFixed(1)}x</td>
      <td class="num">${fmtNum(p.estoque)}</td>
      <td>
        <span class="status-chip ${p.status.tone}">
          <span class="dot"></span>${p.status.label}
        </span>
      </td>
    </tr>
  `).join("");

  document.getElementById("tableCount").textContent = `${list.length} produto${list.length !== 1 ? "s" : ""}`;

  document.querySelectorAll(".product-table th[data-sort]").forEach(th => {
    th.classList.toggle("sort-active", th.dataset.sort === currentSort.key);
    th.classList.toggle("sort-asc", th.dataset.sort === currentSort.key && currentSort.dir === "asc");
  });
}

function applyFilter(filter){
  currentFilter = filter;
  document.querySelectorAll(".pill").forEach(p => p.classList.toggle("active", p.dataset.filter === filter));
  renderTable();
}

function initTableControls(){
  document.querySelectorAll(".pill").forEach(pill => {
    pill.addEventListener("click", () => applyFilter(pill.dataset.filter));
  });

  document.querySelectorAll(".product-table th.sortable").forEach(th => {
    th.addEventListener("click", () => {
      const key = th.dataset.sort;
      if (currentSort.key === key){
        currentSort.dir = currentSort.dir === "asc" ? "desc" : "asc";
      } else {
        currentSort = { key, dir: "desc" };
      }
      renderTable();
    });
  });
}

/* =========================================================================
   7) GRÁFICO — GIRO POR CATEGORIA (barras horizontais)
   ========================================================================= */
function toneForGiro(giro){
  if (giro >= 4) return "green";
  if (giro >= 3) return "yellow";
  return "red";
}

function renderTurnoverChart(){
  const el = document.getElementById("turnoverChart");
  const max = Math.max(...TURNOVER_BY_CATEGORY.map(c => c.giro));

  el.innerHTML = TURNOVER_BY_CATEGORY
    .slice()
    .sort((a,b) => b.giro - a.giro)
    .map(c => `
      <div class="turnover-row">
        <div class="turnover-label">${c.categoria}</div>
        <div class="turnover-track">
          <div class="turnover-fill ${toneForGiro(c.giro)}" data-width="${(c.giro / max) * 100}"></div>
        </div>
        <div class="turnover-value">${c.giro.toFixed(1)}x</div>
      </div>
    `).join("");

  // Anima as barras após inserir no DOM
  requestAnimationFrame(() => {
    el.querySelectorAll(".turnover-fill").forEach(fill => {
      fill.style.width = fill.dataset.width + "%";
    });
  });
}

/* =========================================================================
   8) GRÁFICO — VENDAS x VOLUME (linha SVG simples, sem biblioteca)
   ========================================================================= */
let currentMetric = "vendas";

function renderTrendChart(){
  const svg = document.getElementById("trendChart");
  const labelsWrap = document.getElementById("trendLabels");
  const data = TREND[currentMetric];
  const W = 560, H = 220, PAD = 24;

  const max = Math.max(...data);
  const min = Math.min(...data) * 0.85;
  const stepX = (W - PAD * 2) / (data.length - 1);

  const points = data.map((v, i) => {
    const x = PAD + i * stepX;
    const y = H - PAD - ((v - min) / (max - min)) * (H - PAD * 2);
    return [x, y];
  });

  const linePath = points.map((p, i) => (i === 0 ? `M${p[0]},${p[1]}` : `L${p[0]},${p[1]}`)).join(" ");
  const areaPath = `${linePath} L${points[points.length-1][0]},${H-PAD} L${points[0][0]},${H-PAD} Z`;

  const accent = currentMetric === "vendas" ? "#1E8E5A" : "#14161A";

  const gridLines = [0.25, 0.5, 0.75].map(f => {
    const y = PAD + f * (H - PAD * 2);
    return `<line x1="${PAD}" y1="${y}" x2="${W-PAD}" y2="${y}" stroke="#E5E4E0" stroke-width="1" />`;
  }).join("");

  svg.innerHTML = `
    <defs>
      <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    ${gridLines}
    <path d="${areaPath}" fill="url(#areaFill)" stroke="none"></path>
    <path d="${linePath}" fill="none" stroke="${accent}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></path>
    ${points.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${accent}" stroke="#fff" stroke-width="1.5" />`).join("")}
  `;

  labelsWrap.innerHTML = TREND.labels.map(l => `<span>${l}</span>`).join("");
}

function initTrendToggle(){
  document.querySelectorAll(".toggle-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      currentMetric = btn.dataset.metric;
      document.querySelectorAll(".toggle-btn").forEach(b => b.classList.toggle("active", b === btn));
      renderTrendChart();
    });
  });
}

/* =========================================================================
   9) COPILOT — GERAR PLANO DE AÇÃO
   ========================================================================= */
function initCopilotPlan(){
  const btn = document.getElementById("generatePlanBtn");
  const processing = document.getElementById("copilotProcessing");
  const label = document.getElementById("processingLabel");
  const planWrap = document.getElementById("actionPlan");
  const list = document.getElementById("actionList");

  const steps = [
    "Cruzando giro, vendas e estoque…",
    "Identificando produtos críticos…",
    "Calculando impacto financeiro…",
  ];

  btn.addEventListener("click", () => {
    planWrap.hidden = true;
    list.innerHTML = "";
    processing.hidden = false;
    btn.disabled = true;

    let step = 0;
    label.textContent = steps[0];
    const interval = setInterval(() => {
      step++;
      if (step < steps.length){
        label.textContent = steps[step];
      }
    }, 550);

    setTimeout(() => {
      clearInterval(interval);
      processing.hidden = true;
      btn.disabled = false;

      list.innerHTML = ACTION_PLAN.map((a, i) => `
        <li class="action-item" style="animation-delay:${i * 0.12}s">
          <div class="action-head">
            <span class="action-num">${i + 1}.</span>
            <span class="action-title">${a.title}</span>
          </div>
          <div class="action-desc">${a.desc}</div>
          <div class="action-reco"><strong>Ação recomendada:</strong> ${a.reco}</div>
          <div class="action-impact ${a.impactTone}">${a.impactLabel}</div>
        </li>
      `).join("");

      planWrap.hidden = false;
      planWrap.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, steps.length * 550 + 250);
  });
}

/* =========================================================================
   10) PERGUNTE AO COPILOT — respostas contextuais simuladas
   ========================================================================= */
function topBy(list, key, n = 3){
  return [...list].sort((a,b) => b[key] - a[key]).slice(0, n);
}

function buildAnswer(topic){
  const lowGiro = productData.filter(p => p.giro < 3).sort((a,b) => a.giro - b.giro);
  const rupture = productData.filter(isRuptureRisk);
  const bestGiro = topBy(productData, "giro", 1)[0];
  const worstStock = [...lowGiro].sort((a,b) => b.estoque - a.estoque)[0];

  // Categoria com maior soma de vendas mas giro médio abaixo de 4 = "oportunidade"
  const catStats = {};
  productData.forEach(p => {
    if (!catStats[p.categoria]) catStats[p.categoria] = { vendas: 0, giroSum: 0, n: 0 };
    catStats[p.categoria].vendas += p.vendas;
    catStats[p.categoria].giroSum += p.giro;
    catStats[p.categoria].n += 1;
  });
  const catList = Object.entries(catStats).map(([nome, s]) => ({
    nome, vendas: s.vendas, giroMedio: s.giroSum / s.n
  }));
  const catOportunidade = [...catList].sort((a,b) => (b.vendas / b.giroMedio) - (a.vendas / a.giroMedio))[0];

  switch (topic){
    case "priorizar":
      return `Prioridade recomendada: <strong>${bestGiro.nome}</strong> (${bestGiro.categoria}). Giro de ${bestGiro.giro.toFixed(1)}x e vendas de ${fmtBRL(bestGiro.vendas)} no período — vale reforçar exposição e garantir abastecimento antes que falte estoque.`;

    case "perdendo":
      return `O maior ponto de perda está em <strong>${worstStock ? worstStock.nome : lowGiro[0].nome}</strong>: giro de ${(worstStock||lowGiro[0]).giro.toFixed(1)}x com ${fmtNum((worstStock||lowGiro[0]).estoque)} unidades paradas em estoque. No total, ${lowGiro.length} produtos estão com baixo giro, representando capital parado que poderia estar girando.`;

    case "categoria":
      return `A categoria com maior oportunidade é <strong>${catOportunidade.nome}</strong>: soma ${fmtBRL(catOportunidade.vendas)} em vendas, mas giro médio de apenas ${catOportunidade.giroMedio.toFixed(1)}x. Ações de exposição ou promoção nessa categoria tendem a ter o maior retorno relativo.`;

    case "baixo-giro":
      return `${lowGiro.length} produtos estão com giro abaixo de 3x, liderados por <strong>${lowGiro.slice(0,3).map(p=>p.nome).join(", ")}</strong>. Recomendo reduzir reposição desses itens e avaliar ações promocionais para acelerar a saída.`;

    case "ruptura":
      return rupture.length
        ? `Existe risco de ruptura em ${rupture.length} produtos, com destaque para <strong>${rupture.slice(0,3).map(p=>p.nome).join(", ")}</strong>. O estoque atual está abaixo de 13% do volume vendido no período — recomendo antecipar o pedido a fornecedores.`
        : `No momento não há produtos com estoque criticamente baixo em relação ao volume vendido.`;

    default:
      return `Ainda não tenho uma leitura específica sobre isso, mas com base nos indicadores atuais, o ponto de maior atenção é <strong>${lowGiro[0].nome}</strong> (giro de ${lowGiro[0].giro.toFixed(1)}x) e a maior oportunidade está em <strong>${bestGiro.nome}</strong>.`;
  }
}

function addChatBubble(text, from){
  const chat = document.getElementById("chatWindow");
  const empty = document.getElementById("chatEmpty");
  if (empty) empty.remove();

  const bubble = document.createElement("div");
  bubble.className = `chat-bubble ${from}`;
  bubble.innerHTML = from === "bot"
    ? `<span class="bot-label">RETAIL COPILOT</span>${text}`
    : text;
  chat.appendChild(bubble);
  chat.scrollTop = chat.scrollHeight;
}

function askCopilot(topic, questionText){
  addChatBubble(questionText, "user");
  setTimeout(() => {
    addChatBubble(buildAnswer(topic), "bot");
  }, 380);
}

function initAskCopilot(){
  document.querySelectorAll(".qq").forEach(btn => {
    btn.addEventListener("click", () => {
      askCopilot(btn.dataset.q, btn.textContent);
    });
  });

  const form = document.getElementById("chatForm");
  const input = document.getElementById("chatInput");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = input.value.trim();
    if (!val) return;

    // Roteamento simples por palavra-chave para simular leitura da pergunta livre
    const v = val.toLowerCase();
    let topic = "default";
    if (v.includes("prioriz")) topic = "priorizar";
    else if (v.includes("perd") || v.includes("dinheiro")) topic = "perdendo";
    else if (v.includes("categoria")) topic = "categoria";
    else if (v.includes("giro")) topic = "baixo-giro";
    else if (v.includes("ruptura") || v.includes("falta")) topic = "ruptura";

    askCopilot(topic, val);
    input.value = "";
  });
}

/* =========================================================================
   11) INIT
   ========================================================================= */
document.addEventListener("DOMContentLoaded", () => {
  renderKPIs();
  renderAlerts();
  initTableControls();
  renderTable();
  renderTurnoverChart();
  renderTrendChart();
  initTrendToggle();
  initCopilotPlan();
  initAskCopilot();
});
