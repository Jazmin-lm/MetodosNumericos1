"""Carga idempotente del catálogo de líneas y estaciones de Mi Teleférico.

Los códigos HEX son muestras de interfaz aproximadas; los nombres y recorridos
se basan en información institucional publicada por Mi Teleférico/MOPSV.
"""
from app import app
from extensions import db
from models import LineaTeleferico, EstacionTeleferico, LineaEstacion

LINEAS = [
    ("LRO", "Roja", "#D62828", ["Central", "Cementerio", "16 de Julio"]),
    ("LAM", "Amarilla", "#E3B505", ["Mirador", "Buenos Aires", "Sopocachi", "Libertador"]),
    ("LVE", "Verde", "#249B55", ["Libertador", "Alto Obrajes", "Obrajes", "Irpavi"]),
    ("LAZ", "Azul", "#2364AA", ["Río Seco", "UPEA", "Plaza La Paz", "Plaza Libertad", "16 de Julio"]),
    ("LNA", "Naranja", "#E87524", ["Central", "Armentia", "Periférica", "Plaza Villarroel"]),
    ("LBL", "Blanca", "#B8C2CC", ["Plaza Villarroel", "Monumento Busch", "Plaza Triangular", "Avenida Poeta"]),
    ("LCE", "Celeste", "#38A9D6", ["Prado", "Teatro al Aire Libre", "Avenida Poeta", "Libertador"]),
    ("LMO", "Morada", "#8150A8", ["6 de Marzo", "Faro Murillo", "San José"]),
    ("LCA", "Café", "#795548", ["Monumento Busch", "Estación de las Villas"]),
    ("LPL", "Plateada", "#9AA3AD", ["16 de Julio", "Faro Murillo", "Mirador"]),
]

ZONAS = {
    "Central": ("Centro", "La Paz"),
    "Cementerio": ("Cementerio General", "La Paz"),
    "16 de Julio": ("16 de Julio", "El Alto"),
    "Mirador": ("Ciudad Satélite / Mirador", "El Alto"),
    "Buenos Aires": ("Buenos Aires", "La Paz"),
    "Sopocachi": ("Sopocachi", "La Paz"),
    "Libertador": ("San Jorge / zona Sur", "La Paz"),
    "Alto Obrajes": ("Alto Obrajes", "La Paz"),
    "Obrajes": ("Obrajes", "La Paz"),
    "Irpavi": ("Irpavi", "La Paz"),
    "Río Seco": ("Río Seco", "El Alto"),
    "UPEA": ("Villa Esperanza / UPEA", "El Alto"),
    "Plaza La Paz": ("El Alto", "El Alto"),
    "Plaza Libertad": ("El Alto", "El Alto"),
    "Armentia": ("Armentia", "La Paz"),
    "Periférica": ("Periférica", "La Paz"),
    "Plaza Villarroel": ("Miraflores", "La Paz"),
    "Monumento Busch": ("Miraflores", "La Paz"),
    "Plaza Triangular": ("Miraflores", "La Paz"),
    "Avenida Poeta": ("Avenida del Poeta", "La Paz"),
    "Prado": ("Centro / Prado", "La Paz"),
    "Teatro al Aire Libre": ("Centro / Parque Urbano Central", "La Paz"),
    "6 de Marzo": ("Avenida 6 de Marzo", "El Alto"),
    "Faro Murillo": ("Faro Murillo", "El Alto"),
    "San José": ("San José", "El Alto"),
    "Estación de las Villas": ("Cruce de Villas", "La Paz"),
}

with app.app_context():
    for codigo, nombre, color, estaciones in LINEAS:
        linea = LineaTeleferico.query.filter_by(codigo=codigo).first()
        if linea is None:
            linea = LineaTeleferico(codigo=codigo, nombre=nombre, color_hex=color, activa=True)
            db.session.add(linea)
            db.session.flush()
        else:
            linea.nombre, linea.color_hex, linea.activa = nombre, color, True

        for orden, nombre_estacion in enumerate(estaciones, start=1):
            zona, municipio = ZONAS[nombre_estacion]
            estacion = EstacionTeleferico.query.filter_by(nombre=nombre_estacion).first()
            if estacion is None:
                estacion = EstacionTeleferico(nombre=nombre_estacion, zona=zona, municipio=municipio)
                db.session.add(estacion)
                db.session.flush()
            else:
                estacion.zona, estacion.municipio = zona, municipio

            relacion = LineaEstacion.query.filter_by(
                linea_id=linea.id, estacion_id=estacion.id
            ).first()
            if relacion is None:
                db.session.add(LineaEstacion(
                    linea_id=linea.id, estacion_id=estacion.id, orden=orden
                ))
            else:
                relacion.orden = orden

    db.session.commit()
    print("Catálogo de 10 líneas y estaciones cargado/actualizado sin duplicar registros.")
