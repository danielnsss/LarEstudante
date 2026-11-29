from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.core.exceptions import PermissaoNegadaError, RepublicaNaoEncontradaError
from app.modules.conversas import repository
from app.modules.conversas.models import Conversa, Mensagem
from app.modules.republicas.models import Republica
from app.modules.usuarios.models import Usuario


def iniciar_conversa(db: Session, usuario: Usuario, republica_id: int):
    if usuario.tipo != "estudante":
        raise PermissaoNegadaError("Somente estudantes podem iniciar conversas")
    republica = db.get(Republica, republica_id)
    if republica is None:
        raise RepublicaNaoEncontradaError("República não encontrada")

    conversa_id = repository.abrir_conversa(db, republica, usuario.id)
    return repository.consultar_conversas(db, usuario, conversa_id).one()


def verificar_participacao(db: Session, usuario: Usuario, conversa_id: int):
    conversa = db.get(Conversa, conversa_id)
    if conversa is None:
        raise HTTPException(status_code=404, detail="Conversa não encontrada")
    if usuario.id not in (conversa.estudante_id, conversa.locador_id):
        raise PermissaoNegadaError("Somente participantes podem acessar a conversa")


def consultar_historico(db: Session, usuario: Usuario, conversa_id: int):
    verificar_participacao(db, usuario, conversa_id)
    return repository.listar_mensagens(db, conversa_id)


def enviar_mensagem(db: Session, usuario: Usuario, conversa_id: int, conteudo: str):
    verificar_participacao(db, usuario, conversa_id)
    return repository.salvar_mensagem(
        db, Mensagem(conversa_id=conversa_id, remetente_id=usuario.id, conteudo=conteudo)
    )
