// BACK-END: SUBSTITUIR (apagar este array e a busca logo abaixo)
// Rota sugerida: GET /api/chamados/:id (devolve um chamado só)
// Formato: { id, titulo, categoria, prioridade, status, solicitante, data, tecnico, descricao, historico }
// tecnico: nome do técnico responsável, ou "" se ninguém assumiu ainda.
// historico: lista de { data, texto }, do mais antigo para o mais novo.
// status: "aberto", "analise", "atendimento" ou "encerrado"
// O funcionário só pode ver os chamados dele. O técnico e o administrador veem todos.
const chamados = [
    {
        id: 1,
        titulo: "Computador não liga",
        categoria: "Hardware",
        prioridade: "Alta",
        status: "atendimento",
        solicitante: "Mariana Souza",
        data: "02/10/2026",
        tecnico: "Carlos Lima",
        descricao: "O computador não liga ao pressionar o botão de energia.",
        historico: [
            { data: "02/10/2026 09:15", texto: "Chamado aberto." },
            { data: "02/10/2026 10:40", texto: "Carlos Lima assumiu o chamado." },
            { data: "02/10/2026 11:05", texto: "Fonte de energia em teste." }
        ]
    },
    {
        id: 2,
        titulo: "Erro no sistema",
        categoria: "Software",
        prioridade: "Média",
        status: "aberto",
        solicitante: "Mariana Souza",
        data: "05/10/2026",
        tecnico: "",
        descricao: "O sistema de vendas fecha sozinho ao emitir um relatório.",
        historico: [
            { data: "05/10/2026 14:20", texto: "Chamado aberto." }
        ]
    },
    {
        id: 3,
        titulo: "Sem internet na sala 3",
        categoria: "Rede",
        prioridade: "Alta",
        status: "aberto",
        solicitante: "Mariana Souza",
        data: "07/10/2026",
        tecnico: "",
        descricao: "Nenhum computador da sala 3 consegue acessar a internet.",
        historico: [
            { data: "07/10/2026 08:50", texto: "Chamado aberto." }
        ]
    },
    {
        id: 4,
        titulo: "Impressora travada",
        categoria: "Hardware",
        prioridade: "Baixa",
        status: "encerrado",
        solicitante: "Mariana Souza",
        data: "28/09/2026",
        tecnico: "Carlos Lima",
        descricao: "A impressora do setor trava o papel a cada impressão.",
        historico: [
            { data: "28/09/2026 15:00", texto: "Chamado aberto." },
            { data: "29/09/2026 09:30", texto: "Carlos Lima assumiu o chamado." },
            { data: "29/09/2026 10:10", texto: "Rolo de papel limpo. Chamado encerrado." }
        ]
    },
    {
        id: 5,
        titulo: "Instalar programa de planilhas",
        categoria: "Software",
        prioridade: "Baixa",
        status: "encerrado",
        solicitante: "Mariana Souza",
        data: "25/09/2026",
        tecnico: "Ana Paula",
        descricao: "Preciso de um programa de planilhas instalado no meu computador.",
        historico: [
            { data: "25/09/2026 13:45", texto: "Chamado aberto." },
            { data: "26/09/2026 16:20", texto: "Programa instalado. Chamado encerrado." }
        ]
    },
    {
        id: 6,
        titulo: "Teclado com teclas falhando",
        categoria: "Hardware",
        prioridade: "Média",
        status: "analise",
        solicitante: "Juliana Alves",
        data: "12/10/2026",
        tecnico: "Ana Paula",
        descricao: "Algumas teclas do teclado não respondem ao pressionar.",
        historico: [
            { data: "12/10/2026 10:05", texto: "Chamado aberto." },
            { data: "12/10/2026 11:30", texto: "Ana Paula assumiu o chamado." }
        ]
    }
];
// BACK-END: FIM

// BACK-END: SUBSTITUIR
// O técnico logado deve vir da API (ex.: resposta do login ou GET /api/me).
// Hoje é fixo, só para testar. Se a API usar id, comparar ids em vez de nomes.
const tecnicoLogado = "Carlos Lima";
// BACK-END: FIM

// BACK-END: MANTER
// Só controla o que aparece na tela. A segurança das ações é do Back-end.
const perfil = sessionStorage.getItem("perfil");

let nomesStatus = {
    aberto: "Aberto",
    analise: "Em análise",
    atendimento: "Em atendimento",
    encerrado: "Encerrado"
};

if (perfil === "tecnico") {
    nomesStatus = {
        aberto: "Novo",
        analise: "Em análise",
        atendimento: "Em atendimento",
        encerrado: "Resolvido"
    };
}

const parametros = new URLSearchParams(window.location.search);
const idDaUrl = Number(parametros.get("id"));

// BACK-END: SUBSTITUIR (buscar o chamado na API usando idDaUrl)
// Se a API não encontrar o chamado, ou o usuário não puder vê-lo, deixar chamado = null.
let chamado = null;

for (let i = 0; i < chamados.length; i++) {
    if (chamados[i].id === idDaUrl) {
        chamado = chamados[i];
    }
}
// BACK-END: FIM

const conteudo = document.getElementById("conteudo");
const naoEncontrado = document.getElementById("naoEncontrado");
const etiquetaStatus = document.getElementById("status");
const historico = document.getElementById("historico");

const acoes = document.getElementById("acoes");
const dicaAcao = document.getElementById("dicaAcao");
const btnAssumir = document.getElementById("btnAssumir");
const btnResolver = document.getElementById("btnResolver");
const novoStatus = document.getElementById("novoStatus");
const btnStatus = document.getElementById("btnStatus");
const observacao = document.getElementById("observacao");
const erroObservacao = document.getElementById("erro-observacao");
const btnObservacao = document.getElementById("btnObservacao");
const mensagemAcao = document.getElementById("mensagemAcao");

// BACK-END: SUBSTITUIR (apagar agora() e adicionarHistorico() depois de ligar as ações)
// A data/hora e o histórico passam a ser registrados pela API.
function agora() {
    return new Date().toLocaleString("pt-BR").replace(",", "");
}

function adicionarHistorico(texto) {
    chamado.historico.push({ data: agora(), texto: texto });
}
// BACK-END: FIM

function avisar(texto, tipo) {
    mensagemAcao.textContent = texto;
    mensagemAcao.className = "mensagem " + tipo;
}

function atualizarAcoes() {
    const semTecnico = chamado.tecnico === "";
    const souResponsavel = chamado.tecnico === tecnicoLogado;
    const encerrado = chamado.status === "encerrado";
    const podeAtuar = souResponsavel && !encerrado;

    btnAssumir.disabled = !(semTecnico && !encerrado);
    btnResolver.disabled = !podeAtuar;
    novoStatus.disabled = !podeAtuar;
    btnStatus.disabled = !podeAtuar;
    observacao.disabled = !podeAtuar;
    btnObservacao.disabled = !podeAtuar;

    novoStatus.value = chamado.status;

    let dica = "";
    if (encerrado) {
        dica = "Este chamado já foi resolvido.";
    } else if (semTecnico) {
        dica = "Assuma o chamado para poder atualizá-lo.";
    } else if (!souResponsavel) {
        dica = "Este chamado está com " + chamado.tecnico + ".";
    } else {
        dica = "Você é o responsável por este chamado.";
    }
    dicaAcao.textContent = dica;
}

function mostrarChamado() {
    document.title = "Chamado #" + chamado.id + " | Chamados de TI";

    document.getElementById("titulo").textContent = chamado.titulo;
    document.getElementById("numero").textContent = chamado.id;
    document.getElementById("categoria").textContent = chamado.categoria;
    document.getElementById("prioridade").textContent = chamado.prioridade;
    document.getElementById("solicitante").textContent = chamado.solicitante;
    document.getElementById("data").textContent = chamado.data;
    document.getElementById("descricao").textContent = chamado.descricao;

    if (chamado.tecnico === "") {
        document.getElementById("tecnico").textContent = "Ainda não atribuído";
    } else {
        document.getElementById("tecnico").textContent = chamado.tecnico;
    }

    etiquetaStatus.textContent = nomesStatus[chamado.status];
    etiquetaStatus.className = "badge badge-" + chamado.status;

    historico.innerHTML = "";
    for (let i = 0; i < chamado.historico.length; i++) {
        const item = chamado.historico[i];

        const li = document.createElement("li");
        const data = document.createElement("span");
        data.className = "hist-data";
        data.textContent = item.data;

        li.appendChild(data);
        li.appendChild(document.createTextNode(item.texto));
        historico.appendChild(li);
    }

    atualizarAcoes();
}

btnAssumir.addEventListener("click", function () {
    // BACK-END: SUBSTITUIR as 4 linhas abaixo (até o FIM) pela chamada à API
    // Rota sugerida: POST /api/chamados/:id/assumir
    // Envia: nada no corpo (o técnico é o usuário logado)
    // Recebe: o chamado atualizado (tecnico, status e historico)
    // A API decide o novo status (hoje: "aberto" vira "analise").
    // Com a resposta: chamado = resposta, e só então mostrarChamado() e avisar().
    // Se a API devolver erro: avisar(texto, "erro-geral") e não atualizar a tela.
    chamado.tecnico = tecnicoLogado;
    if (chamado.status === "aberto") {
        chamado.status = "analise";
    }
    adicionarHistorico(tecnicoLogado + " assumiu o chamado.");
    // BACK-END: FIM

    mostrarChamado();
    avisar("Você assumiu este chamado.", "sucesso");
});

btnStatus.addEventListener("click", function () {
    const novo = novoStatus.value;

    if (novo === chamado.status) {
        avisar("O chamado já está com esse status.", "erro-geral");
        return;
    }

    // BACK-END: SUBSTITUIR as 2 linhas abaixo (até o FIM) pela chamada à API
    // Rota sugerida: PATCH /api/chamados/:id/status
    // Envia: { status: novo }
    // Recebe: o chamado atualizado (status e historico)
    // Se a API devolver erro: avisar(texto, "erro-geral") e não atualizar a tela.
    chamado.status = novo;
    adicionarHistorico("Status alterado para " + nomesStatus[novo] + ".");
    // BACK-END: FIM

    mostrarChamado();
    avisar("Status atualizado.", "sucesso");
});

btnObservacao.addEventListener("click", function () {
    const texto = observacao.value.trim();
    erroObservacao.textContent = "";

    if (texto.length < 5) {
        erroObservacao.textContent = "Escreva pelo menos 5 caracteres.";
        return;
    }

    // BACK-END: SUBSTITUIR a linha abaixo (até o FIM) pela chamada à API
    // Rota sugerida: POST /api/chamados/:id/observacoes
    // Envia: { texto }
    // Recebe: o chamado atualizado (com a observação no historico)
    // Se a API devolver erro: avisar(texto, "erro-geral"), sem limpar o campo.
    adicionarHistorico(tecnicoLogado + ": " + texto);
    // BACK-END: FIM

    observacao.value = "";
    mostrarChamado();
    avisar("Observação adicionada ao histórico.", "sucesso");
});

btnResolver.addEventListener("click", function () {
    // BACK-END: SUBSTITUIR as 2 linhas abaixo (até o FIM) pela chamada à API
    // Rota sugerida: a mesma do botão Salvar status: PATCH /api/chamados/:id/status
    // Envia: { status: "encerrado" }
    // Recebe: o chamado atualizado
    // Se a API devolver erro: avisar(texto, "erro-geral") e não atualizar a tela.
    chamado.status = "encerrado";
    adicionarHistorico("Chamado marcado como resolvido por " + tecnicoLogado + ".");
    // BACK-END: FIM

    mostrarChamado();
    avisar("Chamado resolvido.", "sucesso");
});

if (perfil === "tecnico") {
    document.querySelector(".voltar").href = "dashboard-tecnico.html";
    document.querySelector(".voltar").textContent = "Voltar para a lista de chamados";
    document.querySelector(".logo").href = "dashboard-tecnico.html";
}

// BACK-END: ACRESCENTAR
// Com a API, este bloco só pode rodar depois que o chamado chegar.
// Enquanto espera, dá para mostrar "Carregando..." em naoEncontrado.
if (chamado === null) {
    conteudo.hidden = true;
    naoEncontrado.textContent = "Chamado não encontrado.";
} else {
    if (perfil === "tecnico") {
        acoes.hidden = false;
    }
    mostrarChamado();
}