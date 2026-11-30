function sairSistema(event) {
    event.preventDefault();

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("perfil");
    sessionStorage.removeItem("nome");

    window.location.href = "login.html";
}

document.querySelectorAll(".btn-sair").forEach(botao => {
    botao.addEventListener("click", sairSistema);
});