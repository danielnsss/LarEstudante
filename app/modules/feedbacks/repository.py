
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.modules.feedbacks.models import Feedback


def criar_feedback(
    db: Session,
    usuario_id: int,
    categoria: str,
    mensagem: str
) -> Feedback:
    feedback = Feedback(
        usuario_id=usuario_id,
        categoria=categoria,
        mensagem=mensagem
    )

    db.add(feedback)

    try:
        db.commit()
        db.refresh(feedback)
    except SQLAlchemyError:
        db.rollback()
        raise

    return feedback


def listar_por_usuario(
    db: Session,
    usuario_id: int
):
    consulta = (
        select(Feedback)
        .where(Feedback.usuario_id == usuario_id)
        .order_by(Feedback.criado_em.desc(), Feedback.id.desc())
    )

    return db.scalars(consulta).all()
