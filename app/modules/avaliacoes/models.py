from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Avaliacao(Base):
    __tablename__ = "avaliacoes"
    __table_args__ = (
        CheckConstraint("nota BETWEEN 1 AND 5", name="ck_avaliacoes_nota"),
        CheckConstraint("autor_id <> avaliado_id", name="ck_avaliacoes_pessoas_distintas"),
        UniqueConstraint("autor_id", "avaliado_id", name="uq_avaliacoes_autor_avaliado"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    autor_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"))
    avaliado_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"), index=True)
    nota: Mapped[int] = mapped_column()
    comentario: Mapped[str] = mapped_column(Text)
    criado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
