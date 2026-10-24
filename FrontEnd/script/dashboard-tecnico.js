// BACK-END: SUBSTITUIR (apagar este array e buscar da API)
// Rota sugerida: GET /api/chamados
// Para o técnico, a API devolve os chamados de TODOS os funcionários.
// Formato de cada item: { id, titulo, solicitante, categoria, prioridade, status }
// solicitante: nome de quem abriu o chamado.
// status: "aberto", "analise", "atendimento" ou "encerrado"
// Aqui categoria e prioridade estão com o texto da tela (ex.: "Média"). Se a API
// devolver códigos (ex.: "media"), criar um objeto de tradução como o nomesStatus.
// Trocar "const" por "let", porque o valor passa a ser definido quando a API responde.
// Se a API falhar, escrever a mensagem de erro em "vazio" (ex.: "Não foi possível carregar os chamados.").
const chamados = [
  { id: 1, titulo: "Computador não liga", solicitante: "Mariana Souza", categoria: "Hardware", prioridade: "Alta", status: "atendimento" },
  { id: 2, titulo: "Erro no sistema", solicitante: "Rafael Costa", categoria: "Software", prioridade: "Média", status: "aberto" },
  { id: 3, titulo: "Sem internet na sala 3", solicitante: "Juliana Alves", categoria: "Rede", prioridade: "Alta", status: "aberto" },
  { id: 4, titulo: "Impressora travada", solicitante: "Mariana Souza", categoria: "Hardware", prioridade: "Baixa", status: "encerrado" },
  { id: 5, titulo: "Instalar programa de planilhas", solicitante: "Rafael Costa", categoria: "Software", prioridade: "Baixa", status: "encerrado" },
  { id: 6, titulo: "Teclado com teclas falhando", solicitante: "Juliana Alves", categoria: "Hardware", prioridade: "Média", status: "analise" }
];
// BACK-END: FIM

const nomesStatus = {
  aberto: "Novo",
  analise: "Em análise",
  atendimento: "Em atendimento",
  encerrado: "Resolvido"
};

const listaChamados = document.getElementById("listaChamados");
const vazio = document.getElementById("vazio");
const filtros = document.querySelectorAll(".filtro");

function contar(status) {
  let total = 0;

  for (let i = 0; i < chamados.length; i++) {
    if (chamados[i].status === status) {
      total++;
    }
  }

  return total;
}

function atualizarContadores() {
  document.getElementById("num-todos").textContent = chamados.length;
  document.getElementById("num-aberto").textContent = contar("aberto");
  document.getElementById("num-analise").textContent = contar("analise");
  document.getElementById("num-atendimento").textContent = contar("atendimento");
  document.getElementById("num-encerrado").textContent = contar("encerrado");
}

function criarCelula(texto) {
  const td = document.createElement("td");
  td.textContent = texto;
  return td;
}

function mostrarChamados(filtro) {
  listaChamados.innerHTML = "";
  vazio.textContent = "";

  let encontrados = 0;

  for (let i = 0; i < chamados.length; i++) {
    const c = chamados[i];

    if (filtro === "todos" || c.status === filtro) {
      const tr = document.createElement("tr");

      const tdTitulo = document.createElement("td");
      const numero = document.createElement("span");
      numero.className = "id-chamado";
      numero.textContent = "#" + c.id;
      tdTitulo.appendChild(numero);
      tdTitulo.appendChild(document.createTextNode(c.titulo));

      const tdStatus = document.createElement("td");
      const etiqueta = document.createElement("span");
      etiqueta.className = "badge badge-" + c.status;
      etiqueta.textContent = nomesStatus[c.status];
      tdStatus.appendChild(etiqueta);

      let textoBotao = "Atender chamado";
      if (c.status === "encerrado") {
        textoBotao = "Ver detalhes";
      }

      const tdAcao = document.createElement("td");
      const botao = document.createElement("a");
      botao.href = "detalhes-chamado.html?id=" + c.id;
      botao.className = "btn btn-pequeno";
      botao.textContent = textoBotao;
      tdAcao.appendChild(botao);

      tr.appendChild(tdTitulo);
      tr.appendChild(criarCelula(c.solicitante));
      tr.appendChild(criarCelula(c.categoria));
      tr.appendChild(criarCelula(c.prioridade));
      tr.appendChild(tdStatus);
      tr.appendChild(tdAcao);

      listaChamados.appendChild(tr);
      encontrados++;
    }
  }

  if (encontrados === 0) {
    vazio.textContent = "Nenhum chamado nesta lista.";
  }
}

for (let i = 0; i < filtros.length; i++) {
  filtros[i].addEventListener("click", function () {
    for (let j = 0; j < filtros.length; j++) {
      filtros[j].classList.remove("ativo");
    }

    filtros[i].classList.add("ativo");
    mostrarChamados(filtros[i].dataset.filtro);
  });
}

// BACK-END: ACRESCENTAR
// Com a API, estas duas chamadas só podem rodar depois que a resposta chegar.
atualizarContadores();
mostrarChamados("todos");