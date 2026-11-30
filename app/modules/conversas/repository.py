from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.modules.conversas.models import Conversa, Mensagem
from app.modules.republicas.models import Republica
from app.modules.usuarios.models import Usuario


def abrir_conversa(db: Session, republica: Republica, estudante_id: int) -> int:
    consulta = select(Conversa.id).where(
        Conversa.republica_id == republica.id, Conversa.estudante_id == estudante_id
    )
    existente = db.scalar(consulta)
    if existente is not None:
        return existente

    conversa = Conversa(
        republica_id=republica.id, estudante_id=estudante_id, locador_id=republica.locador_id
    )
    try:
        db.add(conversa)
        db.flush()
        conversa_id = conversa.id
        db.commit()
    except IntegrityError:
        db.rollback()
        # Outra requisição pode ter criado a mesma conversa durante o envio.
        existente = db.scalar(consulta)
        if existente is None:
            raise
        return existente

    return conversa_id


def consultar_conversas(db: Session, usuario: Usuario, conversa_id: int | None = None):
    participante_id = Conversa.locador_id if usuario.tipo == "estudante" else Conversa.estudante_id
    consulta = (
        select(
            Conversa.id,
            Conversa.republica_id,
            Republica.titulo.label("titulo_republica"),
            Usuario.nome.label("nome_participante"),
            Conversa.criado_em,
        )
        .join(Republica, Republica.id == Conversa.republica_id)
        .join(Usuario, Usuario.id == participante_id)
        .where(or_(Conversa.estudante_id == usuario.id, Conversa.locador_id == usuario.id))
        .order_by(Conversa.id.desc())
    )
    if conversa_id is not None:
        consulta = consulta.where(Conversa.id == conversa_id)
    return db.execute(consulta).mappings()


def listar_mensagens(db: Session, conversa_id: int):
    return db.scalars(
        select(Mensagem)
        .where(Mensagem.conversa_id == conversa_id)
        .order_by(Mensagem.enviado_em, Mensagem.id)
    ).all()


def salvar_mensagem(db: Session, mensagem: Mensagem) -> Mensagem:
    db.add(mensagem)
    db.commit()
    db.refresh(mensagem)
    return mensagem
