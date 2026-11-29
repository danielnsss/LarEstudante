from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import obter_usuario_atual
from app.database.session import get_db
from app.modules.conversas import repository, service
from app.modules.conversas.schemas import (
    ConversaCriar,
    ConversaResposta,
    MensagemCriar,
    MensagemResposta,
)
from app.modules.usuarios.models import Usuario

router = APIRouter(prefix="/conversas", tags=["Conversas"])

Banco = Annotated[Session, Depends(get_db)]
UsuarioAtual = Annotated[Usuario, Depends(obter_usuario_atual)]


@router.post("", response_model=ConversaResposta)
def abrir_conversa(dados: ConversaCriar, db: Banco, usuario: UsuarioAtual):
    return service.iniciar_conversa(db, usuario, dados.republica_id)


@router.get("", response_model=list[ConversaResposta])
def listar_conversas(db: Banco, usuario: UsuarioAtual):
    return repository.consultar_conversas(db, usuario).all()


@router.get("/{conversa_id}/mensagens", response_model=list[MensagemResposta])
def listar_mensagens(conversa_id: int, db: Banco, usuario: UsuarioAtual):
    return service.consultar_historico(db, usuario, conversa_id)


@router.post("/{conversa_id}/mensagens", response_model=MensagemResposta, status_code=201)
def enviar_mensagem(conversa_id: int, dados: MensagemCriar, db: Banco, usuario: UsuarioAtual):
    return service.enviar_mensagem(db, usuario, conversa_id, dados.conteudo)
