// BACK-END: SUBSTITUIR (apagar este array e buscar da API)
// Rota sugerida: GET /api/chamados (todos os chamados do sistema, só para o administrador)
// Formato de cada item: { id, categoria, prioridade, status }
// status: "aberto", "analise", "atendimento" ou "encerrado"
// Aqui categoria e prioridade estão com o texto da tela (ex.: "Média"). Se a API
// devolver códigos (ex.: "media"), as listas "categorias" e "prioridades" abaixo
// precisam usar os mesmos códigos, senão a contagem dá 0. Criar um objeto de tradução
// (como o nomesStatus de outras telas) para mostrar o texto.
// Alternativa: a API mandar só os totais já calculados (ex.: GET /api/resumo).
// Nesse caso, mostrarTotais() e mostrarLista() escrevem esses números direto.
// Trocar "const" por "let", porque o valor passa a ser definido quando a API responde.
const chamados = [
    { id: 1, categoria: "Hardware", prioridade: "Alta", status: "atendimento" },
    { id: 2, categoria: "Software", prioridade: "Média", status: "aberto" },
    { id: 3, categoria: "Rede", prioridade: "Alta", status: "aberto" },
    { id: 4, categoria: "Hardware", prioridade: "Baixa", status: "encerrado" },
    { id: 5, categoria: "Software", prioridade: "Baixa", status: "encerrado" },
    { id: 6, categoria: "Hardware", prioridade: "Média", status: "analise" },
    { id: 7, categoria: "Rede", prioridade: "Média", status: "atendimento" },
    { id: 8, categoria: "Outros", prioridade: "Baixa", status: "encerrado" }
];
// BACK-END: FIM

// BACK-END: MANTER (conferir com o Back-end)
// Estas listas precisam ter as mesmas categorias e prioridades do formulário de novo chamado.
// Se o sistema ganhar uma categoria nova, ela precisa entrar aqui também.
const categorias = ["Hardware", "Software", "Rede", "Outros"];
const prioridades = ["Alta", "Média", "Baixa"];
// BACK-END: FIM

function contar(campo, valor) {
    let total = 0;

    for (let i = 0; i < chamados.length; i++) {
        if (chamados[i][campo] === valor) {
            total++;
        }
    }

    return total;
}

function mostrarTotais() {
    document.getElementById("tot-todos").textContent = chamados.length;
    document.getElementById("tot-aberto").textContent = contar("status", "aberto");
    document.getElementById("tot-analise").textContent = contar("status", "analise");
    document.getElementById("tot-atendimento").textContent = contar("status", "atendimento");
    document.getElementById("tot-encerrado").textContent = contar("status", "encerrado");
}

function mostrarLista(idTabela, valores, campo) {
    const tabela = document.getElementById(idTabela);
    tabela.innerHTML = "";

    for (let i = 0; i < valores.length; i++) {
        const tr = document.createElement("tr");

        const tdNome = document.createElement("td");
        tdNome.textContent = valores[i];

        const tdTotal = document.createElement("td");
        tdTotal.className = "col-numero";
        tdTotal.textContent = contar(campo, valores[i]);

        tr.appendChild(tdNome);
        tr.appendChild(tdTotal);
        tabela.appendChild(tr);
    }
}

// BACK-END: ACRESCENTAR
// Com a API, estas três chamadas só podem rodar depois que a resposta chegar.
mostrarTotais();
mostrarLista("listaCategorias", categorias, "categoria");
mostrarLista("listaPrioridades", prioridades, "prioridade");