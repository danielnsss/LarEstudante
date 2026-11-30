"""Cria conversas e mensagens do RF07."""

from alembic import op
import sqlalchemy as sa

revision = "6f07c4a9d201"
down_revision = "30226e539e23"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "conversas",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "republica_id", sa.Integer(), sa.ForeignKey("republicas.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "estudante_id", sa.Integer(), sa.ForeignKey("usuarios.id"),
            nullable=False,
        ),
        sa.Column(
            "locador_id", sa.Integer(), sa.ForeignKey("usuarios.id"),
            nullable=False,
        ),
        sa.Column(
            "criado_em", sa.DateTime(timezone=True), server_default=sa.func.now(),
            nullable=False,
        ),
        sa.UniqueConstraint("estudante_id", "republica_id", name="uq_conversas_estudante_republica"),
    )
    op.create_index("ix_conversas_republica_id", "conversas", ["republica_id"])
    op.create_index("ix_conversas_locador_id", "conversas", ["locador_id"])

    op.create_table(
        "mensagens",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "conversa_id", sa.Integer(), sa.ForeignKey("conversas.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "remetente_id", sa.Integer(), sa.ForeignKey("usuarios.id"),
            nullable=False,
        ),
        sa.Column("conteudo", sa.String(2000), nullable=False),
        sa.Column(
            "enviado_em", sa.DateTime(timezone=True), server_default=sa.func.now(),
            nullable=False,
        ),
    )
    op.create_index("ix_mensagens_conversa_id", "mensagens", ["conversa_id"])


def downgrade():
    op.drop_table("mensagens")
    op.drop_table("conversas")
