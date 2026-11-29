from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Conversa(Base):
    __tablename__ = "conversas"
    __table_args__ = (
        UniqueConstraint("estudante_id", "republica_id", name="uq_conversas_estudante_republica"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    republica_id: Mapped[int] = mapped_column(
        ForeignKey("republicas.id", ondelete="CASCADE"), index=True
    )
    estudante_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"))
    locador_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"), index=True)
    criado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class Mensagem(Base):
    __tablename__ = "mensagens"

    id: Mapped[int] = mapped_column(primary_key=True)
    conversa_id: Mapped[int] = mapped_column(
        ForeignKey("conversas.id", ondelete="CASCADE"), index=True
    )
    remetente_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"))
    conteudo: Mapped[str] = mapped_column(String(2000))
    enviado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
