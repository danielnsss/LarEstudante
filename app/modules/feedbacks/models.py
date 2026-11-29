
from __future__ import annotations

from datetime import datetime

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    String,
    Text,
    func
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Feedback(Base):
    __tablename__ = "feedbacks"

    __table_args__ = (
        CheckConstraint(
            "categoria IN ('sugestao', 'problema', 'elogio')",
            name="ck_feedbacks_categoria"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    usuario_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id"),
        nullable=False,
        index=True
    )
    categoria: Mapped[str] = mapped_column(
        String(20), nullable=False
    )
    mensagem: Mapped[str] = mapped_column(
        Text, nullable=False
    )
    criado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
