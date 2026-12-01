import { consultarPerfil, obterToken, requisitarJson } from "./autenticacao.js";

const token = obterToken();
const chat = document.getElementById("chat");
const estado = document.getElementById("estado-chat");
const lista = document.getElementById("conversas-chat");
const listaVisual = document.getElementById("lista-visual-conversas");
const busca = document.getElementById("buscar-conversas");
const total = document.getElementById("total-conversas");
const vazioLista = document.getElementById("conversas-vazio");
const titulo = document.getElementById("titulo-chat");
const subtitulo = document.getElementById("subtitulo-chat");
const historico = document.getElementById("historico-chat");
const vazioHistorico = document.getElementById("vazio-historico");
const tituloVazio = document.getElementById("titulo-vazio-chat");
const textoVazio = document.getElementById("texto-vazio-chat");
const formulario = document.getElementById("form-chat");
const campo = document.getElementById("mensagem-chat");
const botaoEnviar = formulario.querySelector('button[type="submit"]');
const atualizar = document.getElementById("atualizar-chat");
const voltar = document.getElementById("voltar-conversas");
const contador = document.getElementById("contador-chat");

const dataMensagem = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short"
});

let perfil = null;
let conversas = [];
let ocupado = false;
let versaoHistorico = 0;

function requisitar(caminho, opcoes = {}) {
    return requisitarJson(caminho, { ...opcoes, token });
}

function conversaSelecionada() {
    return conversas.find(conversa => String(conversa.id) === lista.value);
}

function normalizar(texto) {
    return String(texto ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function criarElemento(tag, classe, texto) {
    const elemento = document.createElement(tag);
    if (classe) elemento.className = classe;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
}

function renderizarLista() {
    const termo = normalizar(busca.value.trim());
    const filtradas = conversas.filter(conversa => normalizar(
        `${conversa.titulo_republica ?? ""} ${conversa.nome_participante ?? ""}`
    ).includes(termo));

    listaVisual.replaceChildren();
    total.textContent = String(conversas.length);
    total.setAttribute("aria-label", `${conversas.length} conversas`);
    vazioLista.hidden = filtradas.length !== 0;
    vazioLista.textContent = conversas.length === 0
        ? "Você ainda não tem conversas. Estudantes podem iniciar uma pelo anúncio de uma república."
        : "Nenhuma conversa corresponde à sua busca.";

    for (const conversa of filtradas) {
        const botao = criarElemento("button", "chat-conversa-item");
        botao.type = "button";
        botao.dataset.id = String(conversa.id);
        botao.setAttribute("aria-pressed", String(lista.value === String(conversa.id)));
        if (lista.value === String(conversa.id)) botao.classList.add("ativa");
        botao.disabled = ocupado;

        const avatar = criarElemento("span", "chat-conversa-avatar", "⌂");
        avatar.setAttribute("aria-hidden", "true");
        const texto = criarElemento("span", "chat-conversa-texto");
        const nome = criarElemento("strong", "chat-conversa-nome", conversa.titulo_republica || "República");
        const participante = criarElemento("small", "chat-conversa-participante", conversa.nome_participante || "Participante");
        texto.append(nome, participante);
        botao.append(avatar, texto);
        botao.addEventListener("click", () => {
            if (ocupado || lista.value === String(conversa.id)) {
                chat.classList.add("chat-modo-conversa");
                return;
            }
            lista.value = String(conversa.id);
            campo.value = "";
            atualizarContador();
            chat.classList.add("chat-modo-conversa");
            executar(carregarHistorico);
        });
        listaVisual.appendChild(botao);
    }
}

function exibirMensagem(mensagem, conversa) {
    const enviada = String(mensagem.remetente_id) === String(perfil.id);
    const item = criarElemento("li", `chat-bolha-item ${enviada ? "enviada" : "recebida"}`);
    const bolha = criarElemento("div", "chat-bolha");
    const autor = criarElemento("strong", "chat-bolha-autor", enviada ? "Você" : (conversa.nome_participante || "Participante"));
    const conteudo = criarElemento("p", "chat-bolha-conteudo", mensagem.conteudo ?? "");
    const horario = criarElemento("time", "chat-bolha-horario");
    const data = new Date(mensagem.enviado_em);
    if (!Number.isNaN(data.getTime())) {
        horario.dateTime = mensagem.enviado_em;
        horario.textContent = dataMensagem.format(data);
    }
    bolha.append(autor, conteudo, horario);
    item.append(bolha);
    historico.append(item);
}

function atualizarContador() {
    contador.textContent = `${campo.value.length} / 2000`;
    campo.style.height = "auto";
    campo.style.height = `${Math.min(campo.scrollHeight, 140)}px`;
}

function mostrarVazio(tituloTexto, descricao) {
    tituloVazio.textContent = tituloTexto;
    textoVazio.textContent = descricao;
    vazioHistorico.hidden = false;
}

function atualizarControles() {
    lista.disabled = ocupado || conversas.length === 0;
    atualizar.disabled = ocupado;
    campo.disabled = ocupado || !conversaSelecionada();
    botaoEnviar.disabled = campo.disabled;
    busca.disabled = ocupado;
    renderizarLista();
}

async function executar(acao) {
    if (ocupado) return;
    ocupado = true;
    atualizarControles();
    estado.textContent = "Carregando...";
    try {
        estado.textContent = await acao() || "";
    } catch (erro) {
        estado.textContent = erro?.message || "Não foi possível concluir a operação.";
    } finally {
        ocupado = false;
        atualizarControles();
    }
}

async function carregarHistorico() {
    const minhaVersao = ++versaoHistorico;
    const conversa = conversaSelecionada();
    historico.replaceChildren();
    formulario.hidden = true;
    vazioHistorico.hidden = true;
    titulo.textContent = conversa ? (conversa.titulo_republica || "República") : "Selecione uma conversa";
    subtitulo.textContent = conversa
        ? `Conversando com ${conversa.nome_participante || "participante"}`
        : "Seu histórico de mensagens aparece aqui.";
    if (!conversa) {
        mostrarVazio("Nenhuma conversa selecionada", "Selecione uma conversa na lista para ver suas mensagens.");
        return "";
    }

    const mensagens = await requisitar(`/conversas/${conversa.id}/mensagens`);
    if (minhaVersao !== versaoHistorico) return "";
    for (const mensagem of mensagens) exibirMensagem(mensagem, conversa);
    vazioHistorico.hidden = mensagens.length > 0;
    if (!mensagens.length) {
        mostrarVazio("Sua conversa começa aqui", "Escreva a primeira mensagem para iniciar o contato.");
    }
    historico.scrollTop = historico.scrollHeight;
    formulario.hidden = false;
    return "";
}

async function carregarConversas(selecao = lista.value) {
    conversas = await requisitar("/conversas");
    lista.replaceChildren();
    for (const conversa of conversas) {
        lista.add(new Option(
            `${conversa.titulo_republica || "República"} · ${conversa.nome_participante || "Participante"}`,
            String(conversa.id)
        ));
    }
    if (conversas.some(conversa => String(conversa.id) === String(selecao))) {
        lista.value = String(selecao);
    }
    renderizarLista();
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
        if (republica === null) return carregarConversas();

        const numeroRepublica = Number(republica);
        if (!Number.isSafeInteger(numeroRepublica) || numeroRepublica <= 0) {
            await carregarConversas();
            return "Identificador de república inválido.";
        }

        try {
            const conversa = await requisitar("/conversas", {
                method: "POST",
                body: { republica_id: numeroRepublica }
            });
            history.replaceState(null, "", location.pathname);
            chat.classList.add("chat-modo-conversa");
            return carregarConversas(conversa.id);
        } catch (erro) {
            await carregarConversas();
            return erro?.message || "Não foi possível iniciar a conversa.";
        }
    });
}

lista.addEventListener("change", () => executar(carregarHistorico));
busca.addEventListener("input", renderizarLista);
atualizar.addEventListener("click", () => executar(carregarConversas));
voltar.addEventListener("click", () => chat.classList.remove("chat-modo-conversa"));

campo.addEventListener("input", atualizarContador);
campo.addEventListener("keydown", evento => {
    if (evento.key === "Enter" && !evento.shiftKey && !evento.isComposing) {
        evento.preventDefault();
        if (!botaoEnviar.disabled && campo.value.trim()) formulario.requestSubmit();
    }
});

formulario.addEventListener("submit", evento => {
    evento.preventDefault();
    const conteudo = campo.value.trim();
    if (!conteudo) {
        estado.textContent = "Digite uma mensagem antes de enviar.";
        campo.focus();
        return;
    }
    executar(async () => {
        const conversa = conversaSelecionada();
        if (!conversa) return "Selecione uma conversa antes de enviar.";
        const mensagem = await requisitar(`/conversas/${conversa.id}/mensagens`, {
            method: "POST",
            body: { conteudo }
        });
        campo.value = "";
        atualizarContador();
        vazioHistorico.hidden = true;
        exibirMensagem(mensagem, conversa);
        historico.scrollTop = historico.scrollHeight;
        campo.focus();
        return "Mensagem enviada.";
    });
});

atualizarContador();
iniciar();
