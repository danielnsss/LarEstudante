from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class AvaliacaoCriar(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    avaliado_id: int = Field(gt=0, strict=True)
    nota: int = Field(ge=1, le=5, strict=True)
    comentario: str = Field(min_length=1)


class AvaliacaoResposta(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    autor_id: int
    avaliado_id: int
    nota: int
    comentario: str
    criado_em: datetime


class DestinatarioResposta(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nome: str
