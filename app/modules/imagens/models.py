
from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base


class ImagemRepublica(Base):
    __tablename__ = "imagens_republica"

    id: Mapped[int] = mapped_column(primary_key=True)
    republica_id: Mapped[int] = mapped_column(
        ForeignKey("republicas.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    caminho: Mapped[str] = mapped_column(
        String(255), unique=True, nullable=False
    )
    criado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    republica: Mapped[Republica] = relationship(
        back_populates="imagens"
    )

    @property
    def url(self) -> str:
        return f"/imagens/{self.caminho}"
