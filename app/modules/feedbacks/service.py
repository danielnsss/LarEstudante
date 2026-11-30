
from sqlalchemy.orm import Session

from app.modules.feedbacks import repository
from app.modules.feedbacks.schemas import FeedbackCriar
from app.modules.usuarios.models import Usuario


def enviar_feedback(
    db: Session,
    dados: FeedbackCriar,
    usuario: Usuario
):
    return repository.criar_feedback(
        db,
        usuario_id=usuario.id,
        categoria=dados.categoria,
        mensagem=dados.mensagem
    )


def listar_meus_feedbacks(
    db: Session,
    usuario: Usuario
):
    return repository.listar_por_usuario(
        db,
        usuario.id
    )
