const API_URL = window.location.hostname === "localhost" ||
                window.location.hostname === "127.0.0.1"
    ? "http://localhost:3000/api"
    : "https://sistema-chamados-backend-7bdc.onrender.com/api";
const token = sessionStorage.getItem("token");

const categorias = ["hardware", "software", "rede", "outros"];
const prioridades = ["alta", "media", "baixa"];

const nomesCategoria = {
    hardware: "Hardware",
    software: "Software",
    rede: "Rede",
    outros: "Outros"
};

const nomesPrioridade = {
    alta: "Alta",
    media: "Média",
    baixa: "Baixa"
};

function mostrarTotais(resumo) {
    document.getElementById("tot-todos").textContent = resumo.total;
    document.getElementById("tot-aberto").textContent = resumo.porStatus.aberto;
    document.getElementById("tot-analise").textContent = resumo.porStatus.analise;
    document.getElementById("tot-atendimento").textContent = resumo.porStatus.atendimento;
    document.getElementById("tot-encerrado").textContent = resumo.porStatus.encerrado;
}

function mostrarLista(idTabela, valores, dados, nomes) {
    const tabela = document.getElementById(idTabela);
    tabela.innerHTML = "";

    valores.forEach(valor => {
        const tr = document.createElement("tr");

        const tdNome = document.createElement("td");
        tdNome.textContent = nomes[valor] || valor;

        const tdTotal = document.createElement("td");
        tdTotal.className = "col-numero";
        tdTotal.textContent = dados[valor] ?? 0;

        tr.appendChild(tdNome);
        tr.appendChild(tdTotal);

        tabela.appendChild(tr);
    });
}

async function carregarResumo() {
    if (!token) {
        window.location.href = "login.html";
        return;
    }

    try {
        const resposta = await fetch(`${API_URL}/resumo`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            if (resposta.status === 401) {
                sessionStorage.clear();
                window.location.href = "login.html";
                return;
            }

            throw new Error(dados.mensagem || "Não foi possível carregar o resumo.");
        }

        mostrarTotais(dados);

        mostrarLista(
            "listaCategorias",
            categorias,
            dados.porCategoria,
            nomesCategoria
        );

        mostrarLista(
            "listaPrioridades",
            prioridades,
            dados.porPrioridade,
            nomesPrioridade
        );

    } catch (erro) {
        console.error("Erro ao carregar resumo:", erro);

        document.getElementById("tot-todos").textContent = "Erro";

        document.getElementById("listaCategorias").innerHTML = "";
        document.getElementById("listaPrioridades").innerHTML = "";
    }
}

carregarResumo();
