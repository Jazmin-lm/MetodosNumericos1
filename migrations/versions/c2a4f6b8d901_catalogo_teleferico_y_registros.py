"""Agregar catálogo Mi Teleférico, programación y registros por zona.

Revision ID: c2a4f6b8d901
Revises: 57a155a90030
Create Date: 2026-12-01
"""
from alembic import op
import sqlalchemy as sa

revision = "c2a4f6b8d901"
down_revision = "57a155a90030"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "linea_teleferico",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("codigo", sa.String(length=10), nullable=False, unique=True),
        sa.Column("nombre", sa.String(length=50), nullable=False, unique=True),
        sa.Column("color_hex", sa.String(length=7), nullable=False),
        sa.Column("activa", sa.Boolean(), nullable=False, server_default=sa.true()),
    )
    op.create_table(
        "estacion_teleferico",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("nombre", sa.String(length=100), nullable=False, unique=True),
        sa.Column("zona", sa.String(length=120), nullable=True),
        sa.Column("municipio", sa.String(length=80), nullable=False, server_default="La Paz / El Alto"),
    )
    op.create_table(
        "linea_estacion",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("linea_id", sa.Integer(), sa.ForeignKey("linea_teleferico.id"), nullable=False),
        sa.Column("estacion_id", sa.Integer(), sa.ForeignKey("estacion_teleferico.id"), nullable=False),
        sa.Column("orden", sa.Integer(), nullable=False, server_default="1"),
        sa.UniqueConstraint("linea_id", "estacion_id", name="uq_linea_estacion"),
    )
    op.create_table(
        "mantenimiento_programado",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("linea_id", sa.Integer(), sa.ForeignKey("linea_teleferico.id"), nullable=False),
        sa.Column("estacion_id", sa.Integer(), sa.ForeignKey("estacion_teleferico.id"), nullable=True),
        sa.Column("componente_id", sa.Integer(), sa.ForeignKey("componente_mecanico.id"), nullable=True),
        sa.Column("titulo", sa.String(length=140), nullable=False),
        sa.Column("tipo", sa.String(length=40), nullable=False, server_default="Preventivo"),
        sa.Column("fecha_programada", sa.Date(), nullable=False),
        sa.Column("fecha_fin", sa.Date(), nullable=True),
        sa.Column("estado", sa.String(length=30), nullable=False, server_default="Programado"),
        sa.Column("observacion", sa.Text(), nullable=True),
        sa.Column("creado_en", sa.DateTime(), nullable=False, server_default=sa.func.now()),
    )
    op.create_table(
        "registro_oscilacion_zona",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("zona", sa.String(length=120), nullable=False),
        sa.Column("linea_id", sa.Integer(), sa.ForeignKey("linea_teleferico.id"), nullable=True),
        sa.Column("estacion_id", sa.Integer(), sa.ForeignKey("estacion_teleferico.id"), nullable=True),
        sa.Column("valor", sa.Float(), nullable=False),
        sa.Column("unidad", sa.String(length=30), nullable=False, server_default="m"),
        sa.Column("fecha_medicion", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column("observacion", sa.Text(), nullable=True),
    )
    op.add_column("componente_mecanico", sa.Column("linea_id", sa.Integer(), nullable=True))
    op.add_column("componente_mecanico", sa.Column("estacion_id", sa.Integer(), nullable=True))
    op.create_foreign_key(
        "fk_componente_mecanico_linea", "componente_mecanico", "linea_teleferico",
        ["linea_id"], ["id"]
    )
    op.create_foreign_key(
        "fk_componente_mecanico_estacion", "componente_mecanico", "estacion_teleferico",
        ["estacion_id"], ["id"]
    )


def downgrade():
    op.drop_constraint("fk_componente_mecanico_estacion", "componente_mecanico", type_="foreignkey")
    op.drop_constraint("fk_componente_mecanico_linea", "componente_mecanico", type_="foreignkey")
    op.drop_column("componente_mecanico", "estacion_id")
    op.drop_column("componente_mecanico", "linea_id")
    op.drop_table("registro_oscilacion_zona")
    op.drop_table("mantenimiento_programado")
    op.drop_table("linea_estacion")
    op.drop_table("estacion_teleferico")
    op.drop_table("linea_teleferico")
