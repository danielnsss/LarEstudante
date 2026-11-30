/**
 * LarEstudante — aprimoramento visual de Explorar.
 * Não realiza fetch, não altera filtros e não modifica os endpoints da aplicação.
 * Complementa explorar.js: organiza cartões reais e permite ordenação local.
 */
const grade = document.getElementById("grade-resultados");
const seletorOrdem = document.getElementById("le-ordenar");
const painel = document.querySelector(".le-filtros");
const alternar = document.getElementById("le-alternar-filtros");
const formulario = document.getElementById("form-filtros");

function icone(nome) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.classList.add("le-icone");
    svg.setAttribute("aria-hidden", "true");
    const uso = document.createElementNS("http://www.w3.org/2000/svg", "use");
    uso.setAttribute("href", `#le-i-${nome}`);
    svg.appendChild(uso);
    return svg;
}

// Filtros permanecem abertos no desktop; são recolhíveis em telas menores.
if (painel && alternar && formulario) {
    document.body.classList.add("le-js-pronto");
    alternar.addEventListener("click", () => {
        const aberto = painel.classList.toggle("le-filtros-abertos");
        alternar.setAttribute("aria-expanded", String(aberto));
        alternar.querySelector("span").textContent = aberto ? "Ocultar" : "Mostrar";
    });
    formulario.addEventListener("submit", () => {
        // Em celulares, devolve o foco aos resultados após aplicar os filtros.
        if (window.matchMedia("(max-width: 920px)").matches) {
            painel.classList.remove("le-filtros-abertos");
            alternar.setAttribute("aria-expanded", "false");
            alternar.querySelector("span").textContent = "Mostrar";
        }
    });
}

if (grade && seletorOrdem) {
    const posicoes = new WeakMap();
    let posicaoAtual = 0;

    function moedaParaNumero(texto) {
        if (!texto) return Number.NaN;
        const encontrado = texto.match(/\d[\d.]*,\d{1,2}|\d[\d.]*/);
        return encontrado ? Number(encontrado[0].replace(/\./g, "").replace(",", ".")) : Number.NaN;
    }

    function precoDoCartao(cartao) {
        const preco = cartao.querySelector(".preco")?.textContent;
        const valor = moedaParaNumero(preco);
        return Number.isFinite(valor) ? valor : Number.POSITIVE_INFINITY;
    }

    function vagasDoCartao(cartao) {
        const texto = cartao.dataset.vagas || cartao.querySelector(".indicador")?.textContent || "";
        const numero = texto.match(/\d+/);
        return numero ? Number(numero[0]) : 0;
    }

    function placeholder() {
        const caixa = document.createElement("div");
        caixa.className = "cartao-sem-imagem le-imagem-vazia";
        caixa.append(icone("image"));
        const legenda = document.createElement("span");
        legenda.textContent = "Foto não disponível";
        caixa.append(legenda);
        return caixa;
    }

    function aprimorarCartao(cartao) {
        if (cartao.dataset.leAprimorado === "sim") return;
        cartao.dataset.leAprimorado = "sim";
        posicoes.set(cartao, posicaoAtual++);

        const filhos = Array.from(cartao.children);
        const imagem = filhos.find(filho => filho.matches("img.cartao-imagem, .cartao-sem-imagem"));
        const indicador = filhos.find(filho => filho.matches(".indicador"));
        const links = filhos.filter(filho => filho.tagName === "A");

        const topo = document.createElement("div");
        topo.className = "le-cartao-midia";
        if (imagem) {
            if (imagem.matches("img")) {
                topo.append(imagem);
                imagem.addEventListener("error", () => {
                    if (imagem.isConnected) imagem.replaceWith(placeholder());
                }, { once: true });
            } else {
                imagem.replaceChildren(...placeholder().childNodes);
                imagem.classList.add("le-imagem-vazia");
                topo.append(imagem);
            }
        } else {
            topo.append(placeholder());
        }

        if (indicador) {
            cartao.dataset.vagas = indicador.textContent || "";
            const quantidade = Number((indicador.textContent || "").match(/\d+/)?.[0]);
            if (Number.isInteger(quantidade)) {
                indicador.textContent = quantidade === 1
                    ? "1 vaga disponível"
                    : `${quantidade} vagas disponíveis`;
            }
            indicador.classList.add("le-vagas-selo");
            indicador.prepend(icone("bed"));
            topo.append(indicador);
        }

        const corpo = document.createElement("div");
        corpo.className = "le-cartao-corpo";
        // Preserva os textos, os preços, o título e os IDs gerados pelo JS atual.
        for (const filho of Array.from(cartao.children)) {
            if (filho !== topo && filho !== indicador && !links.includes(filho)) {
                corpo.append(filho);
            }
        }

        const acoes = document.createElement("div");
        acoes.className = "le-cartao-acoes";
        for (const link of links) {
            if (link.classList.contains("cartao-link")) {
                link.prepend(icone("arrow"));
            } else {
                link.prepend(icone("chat"));
            }
            acoes.append(link);
        }
        cartao.append(topo, corpo);
        if (links.length) cartao.append(acoes);
    }

    function compararComAusentes(a, b, ordem) {
        const av = precoDoCartao(a);
        const bv = precoDoCartao(b);
        if (!Number.isFinite(av)) return Number.isFinite(bv) ? 1 : 0;
        if (!Number.isFinite(bv)) return -1;
        return (av - bv) * ordem;
    }

    function ordenarCartoes() {
        const cartoes = Array.from(grade.children).filter(filho => filho.matches("article.cartao"));
        if (cartoes.length < 2) return;
        const criterio = seletorOrdem.value;
        const ordenados = [...cartoes].sort((a, b) => {
            let diferenca = 0;
            if (criterio === "preco-menor") diferenca = compararComAusentes(a, b, 1);
            if (criterio === "preco-maior") diferenca = compararComAusentes(a, b, -1);
            if (criterio === "mais-vagas") diferenca = vagasDoCartao(b) - vagasDoCartao(a);
            if (criterio === "nome") {
                diferenca = (a.querySelector("h3")?.textContent || "")
                    .localeCompare(b.querySelector("h3")?.textContent || "", "pt-BR");
            }
            return diferenca || posicoes.get(a) - posicoes.get(b);
        });
        // Evita ciclos: só altera o DOM se a ordem realmente mudou.
        if (ordenados.some((cartao, indice) => cartao !== cartoes[indice])) {
            grade.append(...ordenados);
        }
    }

    function atualizar() {
        const cartoes = Array.from(grade.children).filter(filho => filho.matches("article.cartao"));
        for (const cartao of cartoes) aprimorarCartao(cartao);
        ordenarCartoes();
    }

    seletorOrdem.addEventListener("change", ordenarCartoes);
    const observador = new MutationObserver(atualizar);
    observador.observe(grade, { childList: true });
    atualizar();
}
