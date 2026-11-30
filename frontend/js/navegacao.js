
import {
    obterToken,
    encerrarSessao
} from "./autenticacao.js";

const menu = document.getElementById("menu-usuario");

let versaoNavegacao = 0;


function criarLink(texto, destino) {
    const link = document.createElement("a");

    link.textContent = texto;
    link.href = destino;

    return link;
}


function criarBotaoSair() {
    const sair = document.createElement("button");

    sair.type = "button";
    sair.textContent = "Sair";

    sair.addEventListener("click", () => {
        encerrarSessao();
        window.location.assign("./");
    });

    return sair;
}


function criarIndicadorSessao() {
    const indicador = document.createElement("span");

    indicador.className = "estado-sessao";
    indicador.textContent = "Sessão iniciada";

    return indicador;
}


async function renderizarNavegacao() {
    if (!menu) {
        return;
    }

    const versaoAtual = ++versaoNavegacao;

    menu.replaceChildren();

    const token = obterToken();

    // Visitante não autenticado
    if (!token) {
        menu.append(
            criarLink("Entrar", "./login.html"),
            criarLink("Criar conta", "./cadastro.html")
        );

        return;
    }

    // Navegação inicial do usuário autenticado
    menu.append(
        criarLink("Feedback", "./feedback.html"),
        criarIndicadorSessao(),
        criarBotaoSair()
    );

    try {
        const resposta = await fetch("/usuarios/me", {
            method: "GET",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`
            }
        });

        if (!resposta.ok) {
            throw new Error(
                `Não foi possível consultar o perfil (HTTP ${resposta.status}).`
            );
        }

        const usuario = await resposta.json();

        // Evita atualizar o menu de uma sessão antiga
        if (
            versaoAtual !== versaoNavegacao ||
            token !== obterToken()
        ) {
            return;
        }

        // Remove links estáticos de Explorar para locadores.
        // O menu principal já oferece "Minhas repúblicas".
        if (usuario.tipo === "locador") {
            document.querySelectorAll(
                'a.link-inicio[href="./explorar.html"]'
            ).forEach(link => {
                link.remove();
            });
        }

        const linksPerfil = [];

        // Menu principal do estudante
        if (usuario.tipo === "estudante") {
            linksPerfil.push(
                criarLink("Explorar", "./explorar.html")
            );
        }

        // Menu principal do locador
        else if (usuario.tipo === "locador") {
            linksPerfil.push(
                criarLink(
                    "Minhas repúblicas",
                    "./minhas-republicas.html"
                )
            );
        }

        // Funcionalidades compartilhadas
        menu.replaceChildren(
            ...linksPerfil,
            criarLink("Avaliações", "./avaliacoes.html"),
            criarLink("Mensagens", "./mensagens.html"),
            criarLink("Feedback", "./feedback.html"),
            criarIndicadorSessao(),
            criarBotaoSair()
        );

    } catch (erro) {
        console.error(
            "Não foi possível consultar o perfil:",
            erro
        );
    }
}


document.addEventListener(
    "larestudante:sessao",
    renderizarNavegacao
);

renderizarNavegacao();
