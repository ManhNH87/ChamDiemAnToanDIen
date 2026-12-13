"""tieu chi chung, hai loai diem, lien doi

Revision ID: 5c2e9a1f0b3d
Revises: 3b4a1b7d816b
Create Date: 2026-12-14 09:00:00

Dữ liệu cũ giữ nguyên: số điểm cũ của tiêu chí và lượt trừ được hiểu là điểm ATĐ, điểm HTNV = 0.
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = '5c2e9a1f0b3d'
down_revision: Union[str, Sequence[str], None] = '3b4a1b7d816b'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table('depts') as b:
        b.add_column(sa.Column('head_id', sa.Integer(), nullable=True))
        b.create_foreign_key('fk_depts_head_id', 'employees', ['head_id'], ['id'])

    with op.batch_alter_table('criteria') as b:
        b.alter_column('dept_id', existing_type=sa.Integer(), nullable=True)
        b.add_column(sa.Column('htnv', sa.Float(), nullable=False, server_default='0'))
        for name, length in (('origin_code', 50), ('business', 300), ('target', 200), ('unit', 100)):
            b.add_column(sa.Column(name, sa.String(length=length), nullable=False, server_default=''))
        b.add_column(sa.Column('scopes', sa.String(length=50), nullable=False, server_default='CA_NHAN'))
        b.add_column(sa.Column('ld_mode', sa.String(length=20), nullable=False, server_default='NONE'))
        b.add_column(sa.Column('rule', sa.String(length=40), nullable=False, server_default='STANDARD'))
        for name in ('ld_desc', 'rule_desc', 'tech_note'):
            b.add_column(sa.Column(name, sa.Text(), nullable=False, server_default=''))

    with op.batch_alter_table('deductions') as b:
        b.alter_column('employee_id', existing_type=sa.Integer(), nullable=True)
        b.add_column(sa.Column('kind', sa.String(length=20), nullable=False, server_default='personal'))
        b.add_column(sa.Column('parent_id', sa.Integer(), nullable=True))
        b.add_column(sa.Column('htnv', sa.Float(), nullable=False, server_default='0'))
        b.add_column(sa.Column('bb_no', sa.String(length=100), nullable=True))
        b.add_column(sa.Column('bb_text', sa.Text(), nullable=True))
        b.add_column(sa.Column('cut_months', sa.Integer(), nullable=True))
        b.add_column(sa.Column('kpi', sa.Boolean(), nullable=False, server_default=sa.false()))
        b.create_foreign_key('fk_deductions_parent_id', 'deductions', ['parent_id'], ['id'])


def downgrade() -> None:
    with op.batch_alter_table('deductions') as b:
        b.drop_constraint('fk_deductions_parent_id', type_='foreignkey')
        for name in ('kpi', 'cut_months', 'bb_text', 'bb_no', 'htnv', 'parent_id', 'kind'):
            b.drop_column(name)
    with op.batch_alter_table('criteria') as b:
        for name in ('tech_note', 'rule_desc', 'ld_desc', 'rule', 'ld_mode', 'scopes', 'unit', 'target', 'business',
                     'origin_code', 'htnv'):
            b.drop_column(name)
    with op.batch_alter_table('depts') as b:
        b.drop_constraint('fk_depts_head_id', type_='foreignkey')
        b.drop_column('head_id')
