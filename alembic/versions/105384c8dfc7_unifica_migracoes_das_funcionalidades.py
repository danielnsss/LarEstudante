"""Unifica migracoes das funcionalidades

Revision ID: 105384c8dfc7
Revises: 138bc121b565, 6f07c4a9d201, a41c7d92b3e1
Create Date: 2026-11-30 17:56:28.549599

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '105384c8dfc7'
down_revision: Union[str, Sequence[str], None] = ('138bc121b565', '6f07c4a9d201', 'a41c7d92b3e1')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
