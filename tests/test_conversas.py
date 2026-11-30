import pytest

from test_republicas import criar_conta_e_token, dados_republica


@pytest.fixture
def cenario_chat(cliente_api):
    cliente, _ = cliente_api
    locador = criar_conta_e_token(cliente, "locador-chat@example.com", "locador")
    estudante = criar_conta_e_token(cliente, "estudante-chat@example.com", "estudante")
    resposta = cliente.post("/republicas", json=dados_republica(), headers=locador)
    assert resposta.status_code == 201
    return cliente, locador, estudante, resposta.json()["id"]


def abrir_conversa(cliente, estudante, republica_id):
    resposta = cliente.post(
        "/conversas", json={"republica_id": republica_id}, headers=estudante
    )
    assert resposta.status_code == 200
    return resposta.json()["id"]


def test_participantes_trocam_mensagens_e_recuperam_historico(cenario_chat):
    cliente, locador, estudante, republica_id = cenario_chat
    conversa_id = abrir_conversa(cliente, estudante, republica_id)
    assert abrir_conversa(cliente, estudante, republica_id) == conversa_id

    for participante in (estudante, locador):
        conversa, = cliente.get("/conversas", headers=participante).json()
        assert conversa["id"] == conversa_id
        assert conversa["titulo_republica"] == dados_republica()["titulo"]

    rota = f"/conversas/{conversa_id}/mensagens"
    pergunta = cliente.post(rota, json={"conteudo": "  Ainda há vaga?  "}, headers=estudante)
    resposta = cliente.post(rota, json={"conteudo": "Sim!"}, headers=locador)
    assert pergunta.status_code == resposta.status_code == 201
    assert pergunta.json()["remetente_id"] != resposta.json()["remetente_id"]

    historico = cliente.get(rota, headers=estudante)
    assert historico.status_code == 200
    assert historico.json() == [pergunta.json(), resposta.json()]
    assert [item["conteudo"] for item in historico.json()] == ["Ainda há vaga?", "Sim!"]


def test_terceiro_nao_lista_le_ou_escreve_na_conversa(cenario_chat):
    cliente, _, estudante, republica_id = cenario_chat
    terceira_pessoa = criar_conta_e_token(cliente, "outro-chat@example.com", "locador")
    conversa_id = abrir_conversa(cliente, estudante, republica_id)
    rota = f"/conversas/{conversa_id}/mensagens"

    assert cliente.get("/conversas", headers=terceira_pessoa).json() == []
    assert cliente.get(rota, headers=terceira_pessoa).status_code == 403
    assert cliente.post(rota, json={"conteudo": "Olá"}, headers=terceira_pessoa).status_code == 403


def test_requer_login_em_todas_as_rotas(cenario_chat):
    cliente, _, estudante, republica_id = cenario_chat
    conversa_id = abrir_conversa(cliente, estudante, republica_id)
    rota = f"/conversas/{conversa_id}/mensagens"

    assert cliente.get("/conversas").status_code == 401
    assert cliente.post("/conversas", json={"republica_id": republica_id}).status_code == 401
    assert cliente.get(rota).status_code == 401
    assert cliente.post(rota, json={"conteudo": "Olá"}).status_code == 401


@pytest.mark.parametrize("conteudo", ["", " \n\t ", "a" * 2001])
def test_rejeita_mensagem_invalida(cenario_chat, conteudo):
    cliente, _, estudante, republica_id = cenario_chat
    conversa_id = abrir_conversa(cliente, estudante, republica_id)
    rota = f"/conversas/{conversa_id}/mensagens"

    assert cliente.post(rota, json={"conteudo": conteudo}, headers=estudante).status_code == 422
    assert cliente.get(rota, headers=estudante).json() == []


def test_abertura_exige_estudante_e_republica_existente(cenario_chat):
    cliente, locador, estudante, republica_id = cenario_chat

    assert cliente.post(
        "/conversas", json={"republica_id": republica_id}, headers=locador
    ).status_code == 403
    assert cliente.post(
        "/conversas", json={"republica_id": republica_id + 1}, headers=estudante
    ).status_code == 404
