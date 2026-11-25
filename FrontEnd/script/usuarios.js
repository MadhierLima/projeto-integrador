const API_URL = window.location.hostname === "localhost" ||
                window.location.hostname === "127.0.0.1"
    ? "http://localhost:3000/api"
    : "https://sistema-chamados-backend-7bdc.onrender.com/api";
let usuarios = [];
let idEditando = null;

const token = sessionStorage.getItem("token");
const perfilLogado = sessionStorage.getItem("perfil");
const idLogado = null;

const nomesPerfil = {
    funcionario: "Funcionário",
    tecnico: "Técnico",
    administrador: "Administrador"
};

const btnNovo = document.getElementById("btnNovo");
const btnCancelar = document.getElementById("btnCancelar");
const areaForm = document.getElementById("areaForm");
const tituloForm = document.getElementById("tituloForm");
const form = document.getElementById("formUsuario");
const nome = document.getElementById("nome");
const email = document.getElementById("email");
const perfil = document.getElementById("perfil");
const senha = document.getElementById("senha");
const ajudaSenha = document.getElementById("ajudaSenha");
const mensagemLista = document.getElementById("mensagemLista");
const listaUsuarios = document.getElementById("listaUsuarios");

async function requisicao(url, metodo = "GET", corpo = null) {
    const configuracao = {
        method: metodo,
        headers: {
            "Authorization": "Bearer " + token,
            "Content-Type": "application/json"
        }
    };

    if (corpo !== null) {
        configuracao.body = JSON.stringify(corpo);
    }

    const resposta = await fetch(API_URL + url, configuracao);
    const dados = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
        throw new Error(dados.mensagem || "Erro ao comunicar com o servidor.");
    }

    return dados;
}

function mostrarErro(campo, texto) {
    campo.classList.add("campo-invalido");
    document.getElementById("erro-" + campo.id).textContent = texto;
}

function limparErro(campo) {
    campo.classList.remove("campo-invalido");
    document.getElementById("erro-" + campo.id).textContent = "";
}

function limparErros() {
    limparErro(nome);
    limparErro(email);
    limparErro(perfil);
    limparErro(senha);
}

function avisar(texto, tipo) {
    mensagemLista.textContent = texto;
    mensagemLista.className = "mensagem " + tipo;
}

function buscarUsuario(id) {
    return usuarios.find(u => u.id === id) || null;
}

function emailJaExiste(emailDigitado) {
    return usuarios.some(u =>
        u.email.toLowerCase() === emailDigitado &&
        u.id !== idEditando
    );
}

function criarCelula(texto) {
    const td = document.createElement("td");
    td.textContent = texto;
    return td;
}

function criarBotao(texto, classeExtra) {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "btn btn-pequeno " + classeExtra;
    botao.textContent = texto;
    return botao;
}

function mostrarUsuarios() {
    listaUsuarios.innerHTML = "";

    for (let i = 0; i < usuarios.length; i++) {
        const u = usuarios[i];
        const tr = document.createElement("tr");

        tr.appendChild(criarCelula(u.nome));
        tr.appendChild(criarCelula(u.email));
        tr.appendChild(criarCelula(nomesPerfil[u.perfil]));

        const tdStatus = document.createElement("td");
        const etiqueta = document.createElement("span");

        etiqueta.className = u.ativo
            ? "badge badge-ativo"
            : "badge badge-inativo";

        etiqueta.textContent = u.ativo ? "Ativo" : "Inativo";

        tdStatus.appendChild(etiqueta);
        tr.appendChild(tdStatus);

        const tdAcoes = document.createElement("td");
        const grupo = document.createElement("div");
        grupo.className = "acoes-tabela";

        const btnEditar = criarBotao("Editar", "btn-secundario");

        btnEditar.addEventListener("click", function () {
            abrirEdicao(u.id);
        });

        const btnAtivo = criarBotao(
            u.ativo ? "Desativar" : "Reativar",
            "btn-secundario"
        );

        btnAtivo.addEventListener("click", function () {
            alternarAtivo(u.id);
        });

        grupo.appendChild(btnEditar);
        grupo.appendChild(btnAtivo);

        tdAcoes.appendChild(grupo);
        tr.appendChild(tdAcoes);

        listaUsuarios.appendChild(tr);
    }
}

function abrirCadastro() {
    idEditando = null;
    form.reset();
    limparErros();

    mensagemLista.textContent = "";
    tituloForm.textContent = "Cadastrar usuário";
    ajudaSenha.textContent = "";

    areaForm.hidden = false;
    nome.focus();
}

function abrirEdicao(id) {
    const u = buscarUsuario(id);

    if (!u) return;

    idEditando = id;
    form.reset();
    limparErros();

    nome.value = u.nome;
    email.value = u.email;
    perfil.value = u.perfil;

    senha.value = "";

    tituloForm.textContent = "Editar usuário";
    ajudaSenha.textContent = "Deixe em branco para manter a senha atual.";

    mensagemLista.textContent = "";
    areaForm.hidden = false;
    nome.focus();
}

function fecharFormulario() {
    areaForm.hidden = true;
    form.reset();
    limparErros();
    idEditando = null;
}

async function alternarAtivo(id) {
    const u = buscarUsuario(id);

    if (!u) return;

    const novoAtivo = !u.ativo;

    const acao = novoAtivo ? "reativar" : "desativar";

    const confirmou = confirm(
        (novoAtivo ? "Reativar " : "Desativar ") +
        u.nome + "?"
    );

    if (!confirmou) return;

    try {
        const atualizado = await requisicao(
            "/usuarios/" + id + "/ativo",
            "PATCH",
            { ativo: novoAtivo }
        );

        const indice = usuarios.findIndex(usuario => usuario.id === id);
        usuarios[indice] = atualizado;

        mostrarUsuarios();

        avisar(
            u.nome + (novoAtivo
                ? " foi reativado."
                : " foi desativado."),
            "sucesso"
        );

    } catch (erro) {
        avisar(erro.message, "erro-geral");
    }
}

function validar() {
    let valido = true;
    limparErros();

    if (nome.value.trim().length < 3) {
        mostrarErro(nome, "Digite o nome completo.");
        valido = false;
    }

    const emailDigitado = email.value.trim().toLowerCase();

    if (emailDigitado.indexOf("@") < 1 ||
        emailDigitado.indexOf(".") === -1) {
        mostrarErro(email, "Digite um e-mail válido.");
        valido = false;
    } else if (emailJaExiste(emailDigitado)) {
        mostrarErro(email, "Já existe um usuário com este e-mail.");
        valido = false;
    }

    if (perfil.value === "") {
        mostrarErro(perfil, "Escolha o perfil.");
        valido = false;
    }

    if (idEditando === null && senha.value === "") {
        mostrarErro(senha, "Digite uma senha.");
        valido = false;
    } else if (senha.value !== "" && senha.value.length < 8) {
        mostrarErro(senha, "A senha deve ter pelo menos 8 caracteres.");
        valido = false;
    }

    return valido;
}

form.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (!validar()) return;

    const dados = {
        nome: nome.value.trim(),
        email: email.value.trim().toLowerCase(),
        perfil: perfil.value
    };

    if (senha.value !== "") {
        dados.senha = senha.value;
    }

    const botaoSalvar = form.querySelector('button[type="submit"]');

    botaoSalvar.disabled = true;
    botaoSalvar.textContent = "Salvando...";

    try {
        if (idEditando === null) {
            dados.senha = senha.value;

            const novoUsuario = await requisicao(
                "/usuarios",
                "POST",
                dados
            );

            usuarios.push(novoUsuario);

            avisar("Usuário cadastrado com sucesso.", "sucesso");

        } else {
            const usuarioAtualizado = await requisicao(
                "/usuarios/" + idEditando,
                "PUT",
                dados
            );

            const indice = usuarios.findIndex(
                u => u.id === idEditando
            );

            usuarios[indice] = usuarioAtualizado;

            avisar("Usuário atualizado com sucesso.", "sucesso");
        }

        mostrarUsuarios();
        fecharFormulario();

    } catch (erro) {
        if (erro.message.toLowerCase().includes("e-mail")) {
            mostrarErro(email, erro.message);
        } else {
            avisar(erro.message, "erro-geral");
        }

    } finally {
        botaoSalvar.disabled = false;
        botaoSalvar.textContent = "Salvar";
    }
});

async function carregarUsuarios() {
    if (!token) {
        window.location.href = "login.html";
        return;
    }

    if (perfilLogado !== "administrador") {
        alert("Acesso permitido somente para administradores.");
        window.location.href = "login.html";
        return;
    }

    try {
        mensagemLista.textContent = "Carregando usuários...";

        usuarios = await requisicao("/usuarios");

        mostrarUsuarios();
        mensagemLista.textContent = "";

    } catch (erro) {
        avisar(erro.message, "erro-geral");
    }
}

btnNovo.addEventListener("click", abrirCadastro);
btnCancelar.addEventListener("click", fecharFormulario);

carregarUsuarios();
