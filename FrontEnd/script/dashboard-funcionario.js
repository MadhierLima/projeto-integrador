const API_URL = window.location.hostname === "localhost" ||
                window.location.hostname === "127.0.0.1"
    ? "http://localhost:3000/api"
    : "https://sistema-chamados-backend-7bdc.onrender.com/api";
let chamados = [];

const nomesStatus = {
    aberto: "Aberto",
    analise: "Em análise",
    atendimento: "Em atendimento",
    encerrado: "Encerrado"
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

const listaChamados = document.getElementById("listaChamados");
const vazio = document.getElementById("vazio");
const filtros = document.querySelectorAll(".filtro");

function contar(status) {
    return chamados.filter(c => c.status === status).length;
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
    td.textContent = texto || "";
    return td;
}

function mostrarChamados(filtro) {
    listaChamados.innerHTML = "";
    vazio.textContent = "";

    let encontrados = 0;

    for (const c of chamados) {
        if (filtro === "todos" || c.status === filtro) {
            const tr = document.createElement("tr");

            // Título e número do chamado
            const tdTitulo = document.createElement("td");

            const numero = document.createElement("span");
            numero.className = "id-chamado";
            numero.textContent = "#" + c.id + " ";

            const link = document.createElement("a");
            link.href = "detalhes-chamado.html?id=" + c.id;
            link.textContent = c.titulo;

            tdTitulo.appendChild(numero);
            tdTitulo.appendChild(link);

            // Status
            const tdStatus = document.createElement("td");

            const etiqueta = document.createElement("span");
            etiqueta.className = "badge badge-" + c.status;
            etiqueta.textContent = nomesStatus[c.status] || c.status;

            tdStatus.appendChild(etiqueta);

            // Ação
            const tdAcao = document.createElement("td");

            const botao = document.createElement("a");
            botao.href = "detalhes-chamado.html?id=" + c.id;
            botao.className = "btn btn-pequeno";
            botao.textContent = "Ver detalhes";

            tdAcao.appendChild(botao);

            tr.appendChild(tdTitulo);
            tr.appendChild(criarCelula(nomesCategoria[c.categoria] || c.categoria));
            tr.appendChild(criarCelula(nomesPrioridade[c.prioridade] || c.prioridade));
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

async function carregarChamados() {
    const token = sessionStorage.getItem("token");
    const perfil = sessionStorage.getItem("perfil");

    if (!token || perfil !== "funcionario") {
        alert("Sua sessão não está válida. Faça login novamente.");
        window.location.href = "login.html";
        return;
    }

    vazio.textContent = "Carregando chamados...";

    try {
        const resposta = await fetch(API_URL + "/chamados", {
            method: "GET",
            headers: {
                "Authorization": "Bearer " + token
            }
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            throw new Error(
                dados.mensagem || "Não foi possível carregar os chamados."
            );
        }

        chamados = dados;

        console.log("Chamados recebidos:", chamados);
        console.log("Quantidade de chamados:", chamados.length);

        atualizarContadores();

        const filtroAtivo = document.querySelector(".filtro.ativo");

        mostrarChamados(
            filtroAtivo ? filtroAtivo.dataset.filtro : "todos"
        );

    } catch (erro) {
        console.error("Erro ao carregar chamados:", erro);

        listaChamados.innerHTML = "";
        vazio.textContent = erro.message;
    }
}

filtros.forEach(filtro => {
    filtro.addEventListener("click", function () {

        filtros.forEach(f => f.classList.remove("ativo"));

        this.classList.add("ativo");

        mostrarChamados(this.dataset.filtro);
    });
});

carregarChamados();
