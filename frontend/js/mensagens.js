import { consultarPerfil, obterToken, requisitarJson } from "./autenticacao.js";

const token = obterToken();
const chat = document.getElementById("chat");
const estado = document.getElementById("estado-chat");
const lista = document.getElementById("conversas-chat");
const titulo = document.getElementById("titulo-chat");
const historico = document.getElementById("historico-chat");
const formulario = document.getElementById("form-chat");
const campo = document.getElementById("mensagem-chat");
const botaoEnviar = formulario.querySelector("button");
const atualizar = document.getElementById("atualizar-chat");
const dataMensagem = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
});

let perfil;
let conversas = [];

function requisitar(caminho, opcoes = {}) {
    return requisitarJson(caminho, { ...opcoes, token });
}

function exibirMensagem(mensagem, conversa) {
    const item = document.createElement("li");
    const autor = document.createElement("strong");
    const data = document.createElement("time");
    const conteudo = document.createElement("p");

    autor.textContent = mensagem.remetente_id === perfil.id ? "Você" : conversa.nome_participante;
    data.dateTime = mensagem.enviado_em;
    data.textContent = dataMensagem.format(new Date(mensagem.enviado_em));
    conteudo.textContent = mensagem.conteudo;
    item.append(autor, " · ", data, conteudo);
    historico.append(item);
}

async function executar(acao) {
    lista.disabled = true;
    atualizar.disabled = true;
    campo.disabled = true;
    botaoEnviar.disabled = true;
    estado.textContent = "Carregando…";

    try {
        estado.textContent = await acao() || "";
    } catch (erro) {
        estado.textContent = erro.message;
    } finally {
        lista.disabled = conversas.length === 0;
        atualizar.disabled = false;
        campo.disabled = false;
        botaoEnviar.disabled = false;
    }
}

async function carregarHistorico() {
    const conversa = conversas.find(item => String(item.id) === lista.value);
    historico.replaceChildren();
    formulario.hidden = true;
    titulo.textContent = conversa ? conversa.titulo_republica : "Histórico";
    if (!conversa) {
        return "Nenhuma conversa. Estudantes podem iniciar uma pelo anúncio em Explorar repúblicas.";
    }

    const mensagens = await requisitar(`/conversas/${conversa.id}/mensagens`);
    for (const mensagem of mensagens) {
        exibirMensagem(mensagem, conversa);
    }
    historico.scrollTop = historico.scrollHeight;
    formulario.hidden = false;
    return mensagens.length ? "" : "Conversa aberta. Envie a primeira mensagem.";
}

async function carregarConversas(selecao = lista.value) {
    conversas = await requisitar("/conversas");
    lista.replaceChildren();
    for (const conversa of conversas) {
        lista.add(new Option(
            `${conversa.titulo_republica} · ${conversa.nome_participante}`, conversa.id
        ));
    }
    if (conversas.some(conversa => String(conversa.id) === String(selecao))) {
        lista.value = selecao;
    }
    return carregarHistorico();
}

async function iniciar() {
    if (!token) {
        estado.textContent = "Entre na sua conta para acessar as mensagens.";
        document.getElementById("entrar-chat").hidden = false;
        return;
    }

    await executar(async () => {
        try {
            perfil = await consultarPerfil(token);
        } catch (erro) {
            document.getElementById("entrar-chat").hidden = false;
            throw erro;
        }

        chat.hidden = false;
        const republica = new URLSearchParams(location.search).get("republica");
        if (republica === null) {
            return carregarConversas();
        }

        try {
            const conversa = await requisitar("/conversas", {
                method: "POST",
                body: { republica_id: Number(republica) },
            });
            history.replaceState(null, "", location.pathname);
            return carregarConversas(conversa.id);
        } catch (erro) {
            await carregarConversas();
            return erro.message;
        }
    });
}

lista.addEventListener("change", () => {
    campo.value = "";
    executar(carregarHistorico);
});
atualizar.addEventListener("click", () => executar(() => carregarConversas()));
formulario.addEventListener("submit", evento => {
    evento.preventDefault();
    const conteudo = campo.value.trim();
    if (!conteudo) {
        estado.textContent = "Digite uma mensagem antes de enviar.";
        return;
    }

    executar(async () => {
        const conversa = conversas.find(item => String(item.id) === lista.value);
        const mensagem = await requisitar(`/conversas/${conversa.id}/mensagens`, {
            method: "POST",
            body: { conteudo },
        });
        campo.value = "";
        exibirMensagem(mensagem, conversa);
        historico.scrollTop = historico.scrollHeight;
        return "Mensagem enviada.";
    });
});

iniciar();
