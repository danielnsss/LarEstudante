
import pytest
from sqlalchemy import select

from app.modules.feedbacks.models import Feedback


def criar_conta_e_token(cliente, email, tipo="estudante"):
    cadastro = cliente.post(
        "/usuarios",
        json={
            "nome": "Usuario de Teste",
            "email": email,
            "senha": "Teste1234!",
            "tipo": tipo
        }
    )

    assert cadastro.status_code == 201

    login = cliente.post(
        "/login",
        json={
            "email": email,
            "senha": "Teste1234!"
        }
    )

    assert login.status_code == 200

    return {
        "Authorization": f"Bearer {login.json()['access_token']}"
    }


def dados_feedback(**alteracoes):
    dados = {
        "categoria": "sugestao",
        "mensagem": "Seria ótimo poder salvar anúncios favoritos."
    }

    dados.update(alteracoes)

    return dados


def test_envio_valido_retorna_201_e_persiste(cliente_api):
    cliente, fabrica_sessao = cliente_api
    headers = criar_conta_e_token(cliente, "aluno@example.com")

    resposta = cliente.post(
        "/feedbacks",
        json=dados_feedback(),
        headers=headers
    )

    assert resposta.status_code == 201

    dados = resposta.json()

    assert dados["categoria"] == "sugestao"
    assert dados["mensagem"].startswith("Seria ótimo")
    assert dados["criado_em"]
    assert "usuario_id" not in dados

    with fabrica_sessao() as db:
        feedback = db.scalar(select(Feedback))

        assert feedback is not None
        assert feedback.id == dados["id"]
        assert feedback.categoria == "sugestao"
        assert feedback.usuario_id is not None


@pytest.mark.parametrize(
    "categoria", ["sugestao", "problema", "elogio"]
)
def test_aceita_todas_as_categorias(cliente_api, categoria):
    cliente, _ = cliente_api
    headers = criar_conta_e_token(cliente, "aluno@example.com")

    resposta = cliente.post(
        "/feedbacks",
        json=dados_feedback(categoria=categoria),
        headers=headers
    )

    assert resposta.status_code == 201
    assert resposta.json()["categoria"] == categoria


def test_locador_tambem_envia_feedback(cliente_api):
    cliente, _ = cliente_api
    headers = criar_conta_e_token(
        cliente, "locador@example.com", "locador"
    )

    resposta = cliente.post(
        "/feedbacks",
        json=dados_feedback(categoria="elogio"),
        headers=headers
    )

    assert resposta.status_code == 201


def test_mensagem_tem_espacos_removidos(cliente_api):
    cliente, _ = cliente_api
    headers = criar_conta_e_token(cliente, "aluno@example.com")

    resposta = cliente.post(
        "/feedbacks",
        json=dados_feedback(mensagem="   Plataforma muito útil!   "),
        headers=headers
    )

    assert resposta.status_code == 201
    assert resposta.json()["mensagem"] == "Plataforma muito útil!"


@pytest.mark.parametrize(
    "alteracoes",
    [
        {"categoria": "reclamacao"},
        {"categoria": ""},
        {"mensagem": "curta"},
        {"mensagem": "         "},
        {"mensagem": "x" * 1001},
        {"campo_extra": "valor"},
    ]
)
def test_dados_invalidos_retornam_422(cliente_api, alteracoes):
    cliente, fabrica_sessao = cliente_api
    headers = criar_conta_e_token(cliente, "aluno@example.com")

    resposta = cliente.post(
        "/feedbacks",
        json=dados_feedback(**alteracoes),
        headers=headers
    )

    assert resposta.status_code == 422

    with fabrica_sessao() as db:
        assert db.scalar(select(Feedback)) is None


@pytest.mark.parametrize("campo", ["categoria", "mensagem"])
def test_campos_obrigatorios(cliente_api, campo):
    cliente, _ = cliente_api
    headers = criar_conta_e_token(cliente, "aluno@example.com")

    dados = dados_feedback()
    del dados[campo]

    resposta = cliente.post(
        "/feedbacks",
        json=dados,
        headers=headers
    )

    assert resposta.status_code == 422


def test_mensagem_no_limite_de_1000_caracteres(cliente_api):
    cliente, _ = cliente_api
    headers = criar_conta_e_token(cliente, "aluno@example.com")

    resposta = cliente.post(
        "/feedbacks",
        json=dados_feedback(mensagem="x" * 1000),
        headers=headers
    )

    assert resposta.status_code == 201


def test_envio_sem_login_retorna_401(cliente_api):
    cliente, fabrica_sessao = cliente_api

    resposta = cliente.post(
        "/feedbacks",
        json=dados_feedback()
    )

    assert resposta.status_code == 401

    with fabrica_sessao() as db:
        assert db.scalar(select(Feedback)) is None


def test_envio_com_token_invalido_retorna_401(cliente_api):
    cliente, _ = cliente_api

    resposta = cliente.post(
        "/feedbacks",
        json=dados_feedback(),
        headers={"Authorization": "Bearer token-invalido"}
    )

    assert resposta.status_code == 401


def test_listagem_sem_login_retorna_401(cliente_api):
    cliente, _ = cliente_api

    resposta = cliente.get("/feedbacks/meus")

    assert resposta.status_code == 401


def test_listagem_retorna_apenas_feedbacks_do_autor(cliente_api):
    cliente, _ = cliente_api
    ana = criar_conta_e_token(cliente, "ana@example.com")
    bruno = criar_conta_e_token(cliente, "bruno@example.com")

    cliente.post(
        "/feedbacks",
        json=dados_feedback(mensagem="Feedback da Ana, bem útil."),
        headers=ana
    )
    cliente.post(
        "/feedbacks",
        json=dados_feedback(
            categoria="problema",
            mensagem="Feedback do Bruno sobre um erro."
        ),
        headers=bruno
    )

    da_ana = cliente.get("/feedbacks/meus", headers=ana).json()
    do_bruno = cliente.get("/feedbacks/meus", headers=bruno).json()

    assert [f["mensagem"] for f in da_ana] == [
        "Feedback da Ana, bem útil."
    ]
    assert [f["categoria"] for f in do_bruno] == ["problema"]


def test_listagem_mais_recente_primeiro_e_persistente(cliente_api):
    cliente, fabrica_sessao = cliente_api
    headers = criar_conta_e_token(cliente, "aluno@example.com")

    for numero in range(3):
        cliente.post(
            "/feedbacks",
            json=dados_feedback(
                mensagem=f"Mensagem número {numero} do usuário."
            ),
            headers=headers
        )

    lista = cliente.get("/feedbacks/meus", headers=headers).json()

    assert [f["mensagem"] for f in lista] == [
        "Mensagem número 2 do usuário.",
        "Mensagem número 1 do usuário.",
        "Mensagem número 0 do usuário."
    ]

    # Nova consulta ao banco: os registros continuam disponíveis.
    with fabrica_sessao() as db:
        assert len(db.scalars(select(Feedback)).all()) == 3


def test_listagem_vazia(cliente_api):
    cliente, _ = cliente_api
    headers = criar_conta_e_token(cliente, "aluno@example.com")

    resposta = cliente.get("/feedbacks/meus", headers=headers)

    assert resposta.status_code == 200
    assert resposta.json() == []
