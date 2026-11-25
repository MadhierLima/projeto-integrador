const API_URL = window.location.hostname === "localhost" ||
                window.location.hostname === "127.0.0.1"
    ? "http://localhost:3000/api"
    : "https://sistema-chamados-backend-7bdc.onrender.com/api";
const token = sessionStorage.getItem("token");
const perfil = sessionStorage.getItem("perfil");
const tecnicoLogado = sessionStorage.getItem("nome");

const parametros = new URLSearchParams(window.location.search);
const idDaUrl = Number(parametros.get("id"));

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

const nomesStatus = {
    aberto: perfil === "tecnico" ? "Novo" : "Aberto",
    analise: "Em análise",
    atendimento: "Em atendimento",
    encerrado: perfil === "tecnico" ? "Resolvido" : "Encerrado"
};

const nomesCategoria = {
    hardware: "Hardware",
    software: "Software",
    rede: "Rede",
    outros: "Outros"
};

const nomesPrioridade = {
    baixa: "Baixa",
    media: "Média",
    alta: "Alta"
};

let chamado = null;

function avisar(texto, tipo) {
    mensagemAcao.textContent = texto;
    mensagemAcao.className = "mensagem " + tipo;
}

function mostrarNaoEncontrado(texto) {
    conteudo.hidden = true;
    naoEncontrado.textContent = texto;
}

async function requisicaoAPI(url, metodo = "GET", corpo = null) {
    const opcoes = {
        method: metodo,
        headers: {
            "Authorization": `Bearer ${token}`
        }
    };

    if (corpo !== null) {
        opcoes.headers["Content-Type"] = "application/json";
        opcoes.body = JSON.stringify(corpo);
    }

    const resposta = await fetch(`${API_URL}${url}`, opcoes);

    const dados = await resposta.json();

    if (resposta.status === 401) {
        sessionStorage.clear();
        window.location.href = "login.html";
        throw new Error("Sua sessão expirou. Faça login novamente.");
    }

    if (!resposta.ok) {
        throw new Error(
            dados.mensagem || "Ocorreu um erro na operação."
        );
    }

    return dados;
}

async function carregarChamado() {
    if (!token || !perfil) {
        window.location.href = "login.html";
        return;
    }

    if (!Number.isInteger(idDaUrl) || idDaUrl <= 0) {
        mostrarNaoEncontrado("Identificação do chamado inválida.");
        return;
    }

    naoEncontrado.textContent = "Carregando chamado...";

    try {
        chamado = await requisicaoAPI(`/chamados/${idDaUrl}`);

        naoEncontrado.textContent = "";
        conteudo.hidden = false;

        if (perfil === "tecnico") {
            acoes.hidden = false;
            document.querySelector(".voltar").href =
                "dashboard-tecnico.html";
            document.querySelector(".voltar").textContent =
                "Voltar para a lista de chamados";
            document.querySelector(".logo").href =
                "dashboard-tecnico.html";
        }

        mostrarChamado();

    } catch (erro) {
        console.error("Erro ao carregar chamado:", erro);

        if (!window.location.href.includes("login.html")) {
            mostrarNaoEncontrado(
                erro.message || "Chamado não encontrado."
            );
        }
    }
}

function atualizarAcoes() {
    const semTecnico = !chamado.tecnico;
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

    if (encerrado) {
        dicaAcao.textContent = "Este chamado já foi resolvido.";
    } else if (semTecnico) {
        dicaAcao.textContent =
            "Assuma o chamado para poder atualizá-lo.";
    } else if (!souResponsavel) {
        dicaAcao.textContent =
            "Este chamado está com " + chamado.tecnico + ".";
    } else {
        dicaAcao.textContent =
            "Você é o responsável por este chamado.";
    }
}

function mostrarChamado() {
    document.title =
        "Chamado #" + chamado.id + " | Chamados de TI";

    document.getElementById("titulo").textContent = chamado.titulo;
    document.getElementById("numero").textContent = chamado.id;

    document.getElementById("categoria").textContent =
        nomesCategoria[chamado.categoria] || chamado.categoria;

    document.getElementById("prioridade").textContent =
        nomesPrioridade[chamado.prioridade] || chamado.prioridade;

    document.getElementById("solicitante").textContent =
        chamado.solicitante;

    document.getElementById("data").textContent = chamado.data;

    document.getElementById("descricao").textContent =
        chamado.descricao;

    document.getElementById("tecnico").textContent =
        chamado.tecnico || "Ainda não atribuído";

    etiquetaStatus.textContent =
        nomesStatus[chamado.status] || chamado.status;

    etiquetaStatus.className =
        "badge badge-" + chamado.status;

    historico.innerHTML = "";

    for (const item of chamado.historico) {
        const li = document.createElement("li");

        const data = document.createElement("span");
        data.className = "hist-data";
        data.textContent = item.data;

        li.appendChild(data);
        li.appendChild(document.createTextNode(item.texto));

        historico.appendChild(li);
    }

    if (perfil === "tecnico") {
        atualizarAcoes();
    }
}

btnAssumir.addEventListener("click", async function() {
    btnAssumir.disabled = true;

    try {
        const dados = await requisicaoAPI(
            `/chamados/${idDaUrl}/assumir`,
            "POST"
        );

        chamado = dados;

        mostrarChamado();
        avisar("Você assumiu este chamado.", "sucesso");

    } catch (erro) {
        console.error("Erro ao assumir chamado:", erro);
        avisar(erro.message, "erro-geral");
        atualizarAcoes();

    }
});

async function atualizarStatus(status) {
    try {
        const dados = await requisicaoAPI(
            `/chamados/${idDaUrl}/status`,
            "PATCH",
            { status: status }
        );

        chamado = dados;

        mostrarChamado();
        avisar("Status atualizado com sucesso.", "sucesso");

    } catch (erro) {
        console.error("Erro ao atualizar status:", erro);
        avisar(erro.message, "erro-geral");
        atualizarAcoes();
    }
}

btnStatus.addEventListener("click", async function() {
    const novo = novoStatus.value;

    if (novo === chamado.status) {
        avisar("O chamado já está com esse status.", "erro-geral");
        return;
    }

    btnStatus.disabled = true;

    await atualizarStatus(novo);
});

btnResolver.addEventListener("click", async function() {
    btnResolver.disabled = true;

    await atualizarStatus("encerrado");
});

btnObservacao.addEventListener("click", async function() {
    const texto = observacao.value.trim();

    erroObservacao.textContent = "";

    if (texto.length < 5) {
        erroObservacao.textContent =
            "Escreva pelo menos 5 caracteres.";
        return;
    }

    btnObservacao.disabled = true;

    try {
        const dados = await requisicaoAPI(
            `/chamados/${idDaUrl}/observacoes`,
            "POST",
            { texto: texto }
        );

        chamado = dados;

        observacao.value = "";

        mostrarChamado();
        avisar("Observação adicionada ao histórico.", "sucesso");

    } catch (erro) {
        console.error("Erro ao adicionar observação:", erro);
        avisar(erro.message, "erro-geral");

    } finally {
        atualizarAcoes();
    }
});

if (perfil !== "funcionario" &&
    perfil !== "tecnico" &&
    perfil !== "administrador") {

    window.location.href = "login.html";

} else {
    carregarChamado();
}
