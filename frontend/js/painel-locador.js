/**
 * Melhoria progressiva do painel do locador.
 * Não substitui nem altera os eventos da lógica de cadastro, edição,
 * exclusão e upload de imagens de minhas-republicas.js.
 */
(function iniciarPainelLocador() {
    const area = document.getElementById("conteudo-gestao");
    const painel = document.querySelector(".gestao-painel");
    const lista = document.getElementById("lista-minhas-republicas");
    const cabecalho = document.querySelector(".gestao-cabecalho-lista");
    const botaoAtualizar = document.getElementById("botao-atualizar");
    const botaoCancelar = document.getElementById("botao-cancelar");

    // Se o HTML mudar, não interfere no funcionamento original.
    if (!area || !painel || !lista || !cabecalho || !botaoAtualizar) {
        return;
    }

    document.body.classList.add("pl-pagina");
    area.classList.add("pl-layout");
    painel.id = painel.id || "painel-formulario-republica";

    // Os indicadores ficam dentro da área protegida (oculta para visitantes).
    const resumo = document.createElement("section");
    resumo.className = "pl-resumo";
    resumo.setAttribute("aria-label", "Resumo dos meus anúncios");

    function criarIndicador(icone, titulo, id, descricao) {
        const cartao = document.createElement("div");
        cartao.className = "pl-metrica";

        const simbolo = document.createElement("span");
        simbolo.className = "pl-metrica-icone";
        simbolo.textContent = icone;
        simbolo.setAttribute("aria-hidden", "true");

        const texto = document.createElement("div");
        texto.className = "pl-metrica-conteudo";

        const rotulo = document.createElement("span");
        rotulo.className = "pl-metrica-titulo";
        rotulo.textContent = titulo;

        const valor = document.createElement("strong");
        valor.className = "pl-metrica-valor";
        valor.id = id;
        valor.textContent = "0";

        const detalhe = document.createElement("span");
        detalhe.className = "pl-metrica-detalhe";
        detalhe.textContent = descricao;

        texto.append(rotulo, valor, detalhe);
        cartao.append(simbolo, texto);
        return cartao;
    }

    resumo.append(
        criarIndicador("⌂", "Meus anúncios", "pl-total-anuncios", "Repúblicas cadastradas"),
        criarIndicador("▦", "Vagas disponíveis", "pl-total-vagas", "Somadas nos anúncios"),
        criarIndicador("!", "Sem vagas", "pl-total-sem-vagas", "Anúncios com lotação completa")
    );
    area.prepend(resumo);

    // Preserva o botão Atualizar e seu evento original: apenas muda de posição.
    const acoes = document.createElement("div");
    acoes.className = "pl-acoes-cabecalho";

    const botaoNovo = document.createElement("button");
    botaoNovo.type = "button";
    botaoNovo.className = "botao-primario pl-botao-novo";
    botaoNovo.textContent = "+ Cadastrar república";
    botaoNovo.setAttribute("aria-controls", painel.id);
    botaoNovo.setAttribute("aria-expanded", "false");

    acoes.append(botaoAtualizar, botaoNovo);
    cabecalho.append(acoes);

    function mostrarFormulario() {
        painel.hidden = false;
        botaoNovo.setAttribute("aria-expanded", "true");
        botaoNovo.textContent = "Fechar formulário";
        requestAnimationFrame(() => {
            painel.scrollIntoView({ behavior: "smooth", block: "start" });
        });
    }

    function ocultarFormulario() {
        painel.hidden = true;
        botaoNovo.setAttribute("aria-expanded", "false");
        botaoNovo.textContent = "+ Cadastrar república";
    }

    // O cadastro começa recolhido; a listagem é o conteúdo principal.
    ocultarFormulario();

    botaoNovo.addEventListener("click", () => {
        if (!painel.hidden) {
            // Não descarta silenciosamente uma edição ativa.
            if (botaoCancelar && !botaoCancelar.hidden) {
                const confirmou = window.confirm("Cancelar a edição atual e fechar o formulário?");
                if (!confirmou) return;
                botaoCancelar.click();
            }
            ocultarFormulario();
            return;
        }

        // Quando havia uma edição ativa, usa o cancelamento original
        // para restaurar o formulário ao modo cadastro.
        if (botaoCancelar && !botaoCancelar.hidden) {
            botaoCancelar.click();
        }
        mostrarFormulario();
    });

    // Clique em Editar continua sendo tratado pelo script original.
    // A captura apenas revela o formulário antes do preenchimento.
    lista.addEventListener("click", evento => {
        if (evento.target.closest(".gestao-botao-editar")) {
            mostrarFormulario();
        }
    }, true);

    if (botaoCancelar) {
        botaoCancelar.addEventListener("click", () => {
            ocultarFormulario();
        });
    }

    function vagasDoCartao(cartao) {
        const conteudo = cartao.querySelector(".gestao-indicador")?.textContent ?? "";
        const numero = conteudo.match(/\d+/);
        return numero ? Number(numero[0]) : null;
    }

    function atualizarIndicadores() {
        const cartoes = Array.from(lista.querySelectorAll(".gestao-cartao"));
        let vagas = 0;
        let lotados = 0;

        for (const cartao of cartoes) {
            const quantidade = vagasDoCartao(cartao);
            if (quantidade === null) continue;

            vagas += quantidade;
            if (quantidade === 0) {
                lotados += 1;
                cartao.classList.add("pl-lotado");
            } else {
                cartao.classList.remove("pl-lotado");
            }
        }

        document.getElementById("pl-total-anuncios").textContent = String(cartoes.length);
        document.getElementById("pl-total-vagas").textContent = String(vagas);
        document.getElementById("pl-total-sem-vagas").textContent = String(lotados);
    }

    // A listagem já é atualizada por minhas-republicas.js. Este observador
    // somente reflete os dados exibidos, sem refazer consultas à API.
    const observador = new MutationObserver(atualizarIndicadores);
    observador.observe(lista, { childList: true, subtree: true, characterData: true });
    atualizarIndicadores();
})();
