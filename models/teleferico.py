from extensions import db
from datetime import datetime


class LineaTeleferico(db.Model):
    __tablename__ = "linea_teleferico"

    id = db.Column(db.Integer, primary_key=True)
    codigo = db.Column(db.String(10), unique=True, nullable=False)
    nombre = db.Column(db.String(50), unique=True, nullable=False)
    color_hex = db.Column(db.String(7), nullable=False)
    activa = db.Column(db.Boolean, nullable=False, default=True)

    estaciones = db.relationship("LineaEstacion", back_populates="linea")
    componentes = db.relationship("ComponenteMecanico", back_populates="linea")


class EstacionTeleferico(db.Model):
    __tablename__ = "estacion_teleferico"

    id = db.Column(db.Integer, primary_key=True)
    nombre = db.Column(db.String(100), unique=True, nullable=False)
    zona = db.Column(db.String(120), nullable=True)
    municipio = db.Column(db.String(80), nullable=False, default="La Paz / El Alto")

    lineas = db.relationship("LineaEstacion", back_populates="estacion")
    componentes = db.relationship("ComponenteMecanico", back_populates="estacion")


class LineaEstacion(db.Model):
    __tablename__ = "linea_estacion"

    id = db.Column(db.Integer, primary_key=True)
    linea_id = db.Column(db.Integer, db.ForeignKey("linea_teleferico.id"), nullable=False)
    estacion_id = db.Column(db.Integer, db.ForeignKey("estacion_teleferico.id"), nullable=False)
    orden = db.Column(db.Integer, nullable=False, default=1)

    __table_args__ = (
        db.UniqueConstraint("linea_id", "estacion_id", name="uq_linea_estacion"),
    )

    linea = db.relationship("LineaTeleferico", back_populates="estaciones")
    estacion = db.relationship("EstacionTeleferico", back_populates="lineas")


class MantenimientoProgramado(db.Model):
    __tablename__ = "mantenimiento_programado"

    id = db.Column(db.Integer, primary_key=True)
    linea_id = db.Column(db.Integer, db.ForeignKey("linea_teleferico.id"), nullable=False)
    estacion_id = db.Column(db.Integer, db.ForeignKey("estacion_teleferico.id"), nullable=True)
    componente_id = db.Column(db.Integer, db.ForeignKey("componente_mecanico.id"), nullable=True)
    titulo = db.Column(db.String(140), nullable=False)
    tipo = db.Column(db.String(40), nullable=False, default="Preventivo")
    fecha_programada = db.Column(db.Date, nullable=False)
    fecha_fin = db.Column(db.Date, nullable=True)
    estado = db.Column(db.String(30), nullable=False, default="Programado")
    observacion = db.Column(db.Text, nullable=True)
    creado_en = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    linea = db.relationship("LineaTeleferico")
    estacion = db.relationship("EstacionTeleferico")
    componente = db.relationship("ComponenteMecanico")


class RegistroOscilacionZona(db.Model):
    __tablename__ = "registro_oscilacion_zona"

    id = db.Column(db.Integer, primary_key=True)
    zona = db.Column(db.String(120), nullable=False)
    linea_id = db.Column(db.Integer, db.ForeignKey("linea_teleferico.id"), nullable=True)
    estacion_id = db.Column(db.Integer, db.ForeignKey("estacion_teleferico.id"), nullable=True)
    valor = db.Column(db.Float, nullable=False)
    unidad = db.Column(db.String(30), nullable=False, default="m")
    fecha_medicion = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    observacion = db.Column(db.Text, nullable=True)

    linea = db.relationship("LineaTeleferico")
    estacion = db.relationship("EstacionTeleferico")
