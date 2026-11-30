/**
 * LarEstudante — Entrada e navegação por perfil.
 *
 * Preserva os scripts existentes. A vitrine index.html é pública;
 * estudantes autenticados vão para Explorar e locadores autenticados
 * vão para Minhas repúblicas. O logotipo respeita o mesmo destino.
 */
import { obterToken, encerrarSessao } from "./autenticacao.js";

const raizWeb = new URL("./", window.location.href);
const destinos = Object.freeze({
    estudante: new URL("explorar.html", raizWeb),
    locador: new URL("minhas-republicas.html", raizWeb)
});

const caminhoInicial = raizWeb.pathname;
const caminhoIndex = new URL("index.html", raizWeb).pathname;

let versaoVerificacao = 0;
let observadorCabecalho = null;

function estaNaVitrine() {
    return (
        window.location.pathname === caminhoInicial ||
        window.location.pathname === caminhoIndex
    );
}

function eLinkParaInicio(link) {
    const endereco = link.getAttribute("href");

    if (!endereco) return false;

    try {
        const url = new URL(endereco, window.location.href);
        return (
            url.origin === window.location.origin &&
            (url.pathname === caminhoInicial || url.pathname === caminhoIndex)
        );
    } catch {
        return false;
    }
}

function atualizarCabecalho(destino) {
    const cabecalho = document.querySelector(".cabecalho");
    if (!cabecalho) return;

    // O logotipo funciona como link para a página principal do perfil.
    const marca = cabecalho.querySelector("a.marca");
    if (marca) {
        marca.href = destino.href;
        marca.setAttribute("aria-label", "LarEstudante — minha página principal");
    }

    // Remove apenas links de Início do cabeçalho (não links de outras páginas).
    for (const link of cabecalho.querySelectorAll("a:not(.marca)")) {
        if (eLinkParaInicio(link)) {
            link.remove();
        }
    }
}

function observarMudancasNoMenu(destino) {
    observadorCabecalho?.disconnect();

    const cabecalho = document.querySelector(".cabecalho");
    if (!cabecalho) return;

    // Outros scripts podem adicionar links ao menu depois da consulta do perfil.
    observadorCabecalho = new MutationObserver(() => atualizarCabecalho(destino));
    observadorCabecalho.observe(cabecalho, { childList: true, subtree: true });
}

async function aplicarFluxoPorPerfil() {
    const versao = ++versaoVerificacao;
    const token = obterToken();

    if (!token) {
        observadorCabecalho?.disconnect();
        observadorCabecalho = null;
        return; // Visitantes permanecem na página Início.
    }

    try {
        const resposta = await fetch("/usuarios/me", {
            method: "GET",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`
            }
        });

        if (versao !== versaoVerificacao || token !== obterToken()) return;

        if (resposta.status === 401 || resposta.status === 403) {
            // Sessão inválida: mantém a vitrine pública e atualiza o menu.
            encerrarSessao();
            document.dispatchEvent(new Event("larestudante:sessao"));
            return;
        }

        if (!resposta.ok) {
            console.warn("Não foi possível confirmar o perfil do usuário.");
            return;
        }

        const perfil = await resposta.json();
        if (versao !== versaoVerificacao || token !== obterToken()) return;

        const destino = destinos[perfil?.tipo];
        if (!destino) return;

        if (estaNaVitrine()) {
            window.location.replace(destino.href);
            return;
        }

        atualizarCabecalho(destino);
        observarMudancasNoMenu(destino);
    } catch (erro) {
        console.warn("Não foi possível verificar a sessão para a navegação.", erro);
    }
}

document.addEventListener("larestudante:sessao", aplicarFluxoPorPerfil);
aplicarFluxoPorPerfil();
