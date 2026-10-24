// BACK-END: SUBSTITUIR (apagar este array e buscar da API)
// Rota sugerida: GET /api/usuarios (só para o perfil administrador)
// Formato de cada item: { id, nome, email, perfil, ativo }
// perfil: "funcionario", "tecnico" ou "administrador"
// ativo: true ou false
// A API nunca devolve a senha, nem criptografada.
// Trocar "const" por "let", porque o valor passa a ser definido quando a API responde.
const usuarios = [
    { id: 1, nome: "Mariana Souza", email: "mariana.souza@empresa.com", perfil: "funcionario", ativo: true },
    { id: 2, nome: "Rafael Costa", email: "rafael.costa@empresa.com", perfil: "funcionario", ativo: true },
    { id: 3, nome: "Juliana Alves", email: "juliana.alves@empresa.com", perfil: "funcionario", ativo: false },
    { id: 4, nome: "Carlos Lima", email: "carlos.lima@empresa.com", perfil: "tecnico", ativo: true },
    { id: 5, nome: "Ana Paula", email: "ana.paula@empresa.com", perfil: "tecnico", ativo: true },
    { id: 6, nome: "Admin Geral", email: "admin@empresa.com", perfil: "administrador", ativo: true }
];
// BACK-END: FIM

// BACK-END: SUBSTITUIR
// O id do administrador logado deve vir da API (ex.: resposta do login ou GET /api/me).
// Hoje é fixo, só para testar. A API também precisa recusar essa regra por conta própria.
const idLogado = 6;
// BACK-END: FIM

// BACK-END: SUBSTITUIR (apagar proximoId)
// O id do usuário novo passa a ser criado pela API.
let proximoId = 7;
// BACK-END: FIM

let idEditando = null;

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

function mostrarErro(campo, texto) {
    campo.classList.add("campo-invalido");
    document.getElementById("erro-" + campo.id).textContent = texto;
}

function limparErro(campo) {
    campo.classList.remove("campo-invalido");
    document.getElementById("erro-" + campo.id).textContent = "";
}

function avisar(texto, tipo) {
    mensagemLista.textContent = texto;
    mensagemLista.className = "mensagem " + tipo;
}

function buscarUsuario(id) {
    for (let i = 0; i < usuarios.length; i++) {
        if (usuarios[i].id === id) {
            return usuarios[i];
        }
    }
    return null;
}

// BACK-END: MANTER (só ajuda a pessoa na tela)
// Confere apenas os usuários já carregados. A API também precisa recusar e-mail repetido
// (ex.: erro 409), e esse erro deve aparecer com mostrarErro(email, "...").
function emailJaExiste(emailDigitado) {
    for (let i = 0; i < usuarios.length; i++) {
        if (usuarios[i].email === emailDigitado && usuarios[i].id !== idEditando) {
            return true;
        }
    }
    return false;
}
// BACK-END: FIM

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
        if (u.ativo) {
            etiqueta.className = "badge badge-ativo";
            etiqueta.textContent = "Ativo";
        } else {
            etiqueta.className = "badge badge-inativo";
            etiqueta.textContent = "Inativo";
        }
        tdStatus.appendChild(etiqueta);
        tr.appendChild(tdStatus);

        const tdAcoes = document.createElement("td");
        const grupo = document.createElement("div");
        grupo.className = "acoes-tabela";

        const btnEditar = criarBotao("Editar", "btn-secundario");
        btnEditar.addEventListener("click", function () {
            abrirEdicao(u.id);
        });

        let textoAtivo = "Desativar";
        if (!u.ativo) {
            textoAtivo = "Reativar";
        }
        const btnAtivo = criarBotao(textoAtivo, "btn-secundario");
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

function limparErros() {
    limparErro(nome);
    limparErro(email);
    limparErro(perfil);
    limparErro(senha);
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

    idEditando = id;
    form.reset();
    limparErros();
    mensagemLista.textContent = "";

    nome.value = u.nome;
    email.value = u.email;
    perfil.value = u.perfil;

    tituloForm.textContent = "Editar usuário";
    ajudaSenha.textContent = "Deixe em branco para manter a senha atual.";
    areaForm.hidden = false;
    nome.focus();
}

function fecharFormulario() {
    areaForm.hidden = true;
    form.reset();
    limparErros();
    idEditando = null;
}

function alternarAtivo(id) {
    const u = buscarUsuario(id);

    if (id === idLogado) {
        avisar("Você não pode desativar a sua própria conta.", "erro-geral");
        return;
    }

    if (u.ativo) {
        const confirmou = confirm("Desativar " + u.nome + "? Ele não conseguirá mais entrar no sistema.");
        if (!confirmou) {
            return;
        }

        // BACK-END: SUBSTITUIR a linha abaixo (até o FIM) pela chamada à API
        // Rota sugerida: PATCH /api/usuarios/:id/ativo
        // Envia: { ativo: false }
        // Recebe: o usuário atualizado
        // Se a API devolver erro: avisar(texto, "erro-geral") e não atualizar a tela.
        u.ativo = false;
        // BACK-END: FIM

        avisar(u.nome + " foi desativado.", "sucesso");
    } else {
        // BACK-END: SUBSTITUIR a linha abaixo (até o FIM) pela chamada à API
        // Mesma rota do desativar, enviando { ativo: true }
        u.ativo = true;
        // BACK-END: FIM

        avisar(u.nome + " foi reativado.", "sucesso");
    }

    mostrarUsuarios();
}

function validar() {
    let valido = true;
    limparErros();

    if (nome.value.trim().length < 3) {
        mostrarErro(nome, "Digite o nome completo.");
        valido = false;
    }

    const emailDigitado = email.value.trim().toLowerCase();
    if (emailDigitado.indexOf("@") < 1 || emailDigitado.indexOf(".") === -1) {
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

form.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!validar()) {
        return;
    }

    if (idEditando === null) {
        // BACK-END: SUBSTITUIR o bloco abaixo (até o FIM) pela chamada à API
        // Rota sugerida: POST /api/usuarios
        // Envia: { nome, email, perfil, senha }
        // A API cria o id, define ativo = true e guarda a senha de forma segura.
        // Recebe: o usuário criado { id, nome, email, perfil, ativo }
        // Se a API devolver erro (ex.: e-mail repetido): mostrar o erro e não fechar o formulário.
        usuarios.push({
            id: proximoId,
            nome: nome.value.trim(),
            email: email.value.trim().toLowerCase(),
            perfil: perfil.value,
            ativo: true
        });
        proximoId++;
        // BACK-END: FIM

        avisar("Usuário cadastrado com sucesso.", "sucesso");
    } else {
        // BACK-END: SUBSTITUIR o bloco abaixo (até o FIM) pela chamada à API
        // Rota sugerida: PUT /api/usuarios/:id (ou PATCH)
        // Envia: { nome, email, perfil } e, só se a pessoa digitou uma senha nova, { senha }
        // Se a senha vier vazia, a API mantém a atual.
        // Recebe: o usuário atualizado
        // Se a API devolver erro: mostrar o erro e não fechar o formulário.
        const u = buscarUsuario(idEditando);
        u.nome = nome.value.trim();
        u.email = email.value.trim().toLowerCase();
        u.perfil = perfil.value;
        // BACK-END: FIM

        avisar("Usuário atualizado com sucesso.", "sucesso");
    }

    // BACK-END: ACRESCENTAR
    // Com a API, estas duas linhas só podem rodar depois que a resposta chegar com sucesso.
    mostrarUsuarios();
    fecharFormulario();
});

btnNovo.addEventListener("click", abrirCadastro);
btnCancelar.addEventListener("click", fecharFormulario);

// BACK-END: ACRESCENTAR
// Com a API, esta chamada só pode rodar depois que a lista chegar.
mostrarUsuarios();