
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

CategoriaFeedback = Literal["sugestao", "problema", "elogio"]


class FeedbackCriar(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True
    )

    categoria: CategoriaFeedback
    mensagem: str = Field(min_length=10, max_length=1000)


class FeedbackResposta(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    categoria: CategoriaFeedback
    mensagem: str
    criado_em: datetime
