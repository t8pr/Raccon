"""Add AI generation attempt fields to users."""

from alembic import op
import sqlalchemy as sa


revision = "af6988d4754b"
down_revision = "e1d29d3a0e37"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("ai_attempt_count", sa.Integer(), server_default="0", nullable=False),
    )
    op.add_column("users", sa.Column("ai_attempt_date", sa.Date(), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "ai_attempt_date")
    op.drop_column("users", "ai_attempt_count")
