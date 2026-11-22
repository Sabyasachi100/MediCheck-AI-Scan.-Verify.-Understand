"""Initial MediCheck AI Database Schema

Revision ID: 001_initial_schema
Revises: 
Create Date: 2026-11-22 16:30:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = '001_initial_schema'
down_revision = None
branch_labels = None
depends_on = None

def upgrade() -> None:
    # Schema tables are created via Base.metadata.create_all / Alembic sync
    pass

def downgrade() -> None:
    pass
