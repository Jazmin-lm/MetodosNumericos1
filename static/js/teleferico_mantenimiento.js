(() => {
  const $ = (id) => document.getElementById(id);
  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
  let catalogo = [];
  let mantenimientosActuales = [];
  let mesCalendario = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

  async function cargarCatalogo() {
    const res = await fetch("/api/teleferico/catalogo");
    const data = await res.json();
    if (!res.ok || !data.exito) throw new Error(data.error || "No se pudo cargar el catálogo.");
    catalogo = data.lineas || [];

    const lineaSelect = $("mp-linea");
    lineaSelect.innerHTML = '<option value="">Selecciona una línea</option>' +
      catalogo.map(l => `<option value="${l.id}">${escapeHTML(l.nombre)} (${escapeHTML(l.codigo)})</option>`).join("");
    const componenteLinea = $("componente-linea");
    if (componenteLinea) {
      componenteLinea.innerHTML = '<option value="">Sin línea asociada</option>' +
        catalogo.map(l => `<option value="${l.id}">${escapeHTML(l.nombre)}</option>`).join("");
      componenteLinea.addEventListener("change", actualizarEstacionesComponente);
    }

    $("catalogo-lineas-teleferico").innerHTML = catalogo.map(l => `
      <article class="linea-catalogo-item">
        <div class="linea-catalogo-titulo">
          <span class="linea-muestra-color" style="background:${escapeHTML(l.color)}"></span>
          <strong>Línea ${escapeHTML(l.nombre)}</strong>
          <small>${escapeHTML(l.codigo)}</small>
        </div>
        <div class="linea-estaciones">${l.estaciones.map((e,i) =>
          `<span>${i ? '<b>→</b>' : ''}${escapeHTML(e.nombre)} <small>${escapeHTML(e.zona || "")}</small></span>`
        ).join("")}</div>
      </article>`).join("");
    actualizarEstaciones();
  }

  function actualizarEstaciones() {
    const linea = catalogo.find(l => String(l.id) === $("mp-linea").value);
    $("mp-estacion").innerHTML = '<option value="">Toda la línea</option>' +
      (linea?.estaciones || []).map(e =>
        `<option value="${e.id}">${escapeHTML(e.nombre)} — ${escapeHTML(e.zona || "")}</option>`
      ).join("");
  }

  function actualizarEstacionesComponente() {
    const linea = catalogo.find(l => String(l.id) === $("componente-linea")?.value);
    const select = $("componente-estacion");
    if (!select) return;
    select.innerHTML = '<option value="">Sin estación asociada</option>' +
      (linea?.estaciones || []).map(e =>
        `<option value="${e.id}">${escapeHTML(e.nombre)}</option>`
      ).join("");
  }

  async function cargarComponentes() {
    const res = await fetch("/api/componentes");
    const data = await res.json();
    const componentes = Array.isArray(data) ? data : [];
    $("mp-componente").innerHTML = '<option value="">Sin componente asociado</option>' +
      componentes.map(c => `<option value="${c.id}">${escapeHTML(c.codigo)} — ${escapeHTML(c.nombre)}</option>`).join("");
  }

  function renderCalendario() {
    const contenedor = $("mp-calendario");
    if (!contenedor) return;
    const year = mesCalendario.getFullYear(), month = mesCalendario.getMonth();
    $("mp-mes-titulo").textContent = mesCalendario.toLocaleDateString("es-BO", {month:"long", year:"numeric"});
    const nombres = ["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"];
    const offset = (new Date(year, month, 1).getDay() + 6) % 7;
    const totalDias = new Date(year, month + 1, 0).getDate();
    const celdas = nombres.map(d => `<div class="calendario-dia-nombre">${d}</div>`).join("");
    let dias = "";
    for (let i = 0; i < offset; i++) dias += '<div class="calendario-dia vacio"></div>';
    for (let dia = 1; dia <= totalDias; dia++) {
      const fecha = `${year}-${String(month+1).padStart(2,"0")}-${String(dia).padStart(2,"0")}`;
      const eventos = mantenimientosActuales.filter(r => r.fecha_programada === fecha);
      dias += `<div class="calendario-dia"><span class="calendario-numero">${dia}</span>${eventos.map(r =>
        `<div class="calendario-evento" title="${escapeHTML(r.titulo)}" style="border-left-color:${escapeHTML(r.color)}"><i style="background:${escapeHTML(r.color)}"></i>${escapeHTML(r.linea)} · ${escapeHTML(r.titulo)}</div>`
      ).join("")}</div>`;
    }
    contenedor.innerHTML = celdas + dias;
  }

  async function cargarProgramacion() {
    const contenedor = $("lista-mantenimientos-programados");
    const res = await fetch("/api/mantenimiento/programados");
    const data = await res.json();
    if (!res.ok || !data.exito) throw new Error(data.error || "No se pudo cargar la programación.");
    const registros = data.mantenimientos || [];
    mantenimientosActuales = registros;
    renderCalendario();
    if (!registros.length) {
      contenedor.innerHTML = '<p class="estado-vacio-programacion">Todavía no hay mantenimientos programados.</p>';
      return;
    }
    contenedor.innerHTML = `<div class="tabla-scroll-programacion"><table class="tabla-programacion">
      <thead><tr><th>Línea</th><th>Actividad</th><th>Estación / componente</th><th>Fecha</th><th>Estado</th><th>Actualizar</th></tr></thead>
      <tbody>${registros.map(r => `
        <tr>
          <td><span class="linea-etiqueta"><i style="background:${escapeHTML(r.color)}"></i>${escapeHTML(r.linea)}</span></td>
          <td><strong>${escapeHTML(r.titulo)}</strong><small>${escapeHTML(r.tipo)}</small></td>
          <td>${escapeHTML(r.estacion || "Toda la línea")}<small>${escapeHTML(r.componente || "")}</small></td>
          <td>${escapeHTML(r.fecha_programada)}${r.fecha_fin ? `<small>Hasta ${escapeHTML(r.fecha_fin)}</small>` : ""}</td>
          <td><span class="estado-programacion estado-${r.estado_visual === "Vencido" ? "vencido" : r.estado_visual === "Próximo" ? "proximo" : r.estado_visual === "Finalizado" ? "finalizado" : "programado"}">${escapeHTML(r.estado_visual)}</span></td>
          <td><select class="mp-estado" data-id="${r.id}" aria-label="Actualizar estado de ${escapeHTML(r.titulo)}">
            ${["Programado","En ejecución","Finalizado","Cancelado"].map(e => `<option ${r.estado===e?"selected":""}>${e}</option>`).join("")}
          </select><button type="button" class="mp-actualizar" data-id="${r.id}">Guardar</button></td>
        </tr>`).join("")}</tbody></table></div>`;
    contenedor.querySelectorAll(".mp-actualizar").forEach(btn => {
      btn.addEventListener("click", () => actualizarEstado(btn.dataset.id));
    });
  }

  async function actualizarEstado(id) {
    const estado = document.querySelector(`.mp-estado[data-id="${id}"]`)?.value;
    const res = await fetch(`/api/mantenimiento/programados/${id}`, {
      method:"PATCH", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({estado})
    });
    const data = await res.json();
    if (!res.ok || !data.exito) throw new Error(data.error || "No se pudo actualizar el estado.");
    await cargarProgramacion();
  }

  $("mp-linea")?.addEventListener("change", actualizarEstaciones);
  $("form-mantenimiento-programado")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const mensaje = $("mp-mensaje");
    mensaje.textContent = "Guardando...";
    try {
      const payload = {
        linea_id:$("mp-linea").value,
        estacion_id:$("mp-estacion").value || null,
        componente_id:$("mp-componente").value || null,
        titulo:$("mp-titulo").value.trim(),
        tipo:$("mp-tipo").value,
        fecha_programada:$("mp-fecha").value,
        fecha_fin:$("mp-fecha-fin").value || null,
        observacion:$("mp-observacion").value.trim()
      };
      const res = await fetch("/api/mantenimiento/programados", {
        method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.exito) throw new Error(data.error || "No se pudo guardar.");
      mensaje.textContent = data.mensaje;
      event.target.reset();
      actualizarEstaciones();
      await cargarProgramacion();
    } catch (error) { mensaje.textContent = error.message; }
  });

  document.addEventListener("DOMContentLoaded", async () => {
    if (!$("form-mantenimiento-programado")) return;
    $("mp-mes-anterior")?.addEventListener("click", () => {
      mesCalendario = new Date(mesCalendario.getFullYear(), mesCalendario.getMonth() - 1, 1);
      renderCalendario();
    });
    $("mp-mes-siguiente")?.addEventListener("click", () => {
      mesCalendario = new Date(mesCalendario.getFullYear(), mesCalendario.getMonth() + 1, 1);
      renderCalendario();
    });
    try {
      await cargarCatalogo();
      await cargarComponentes();
      await cargarProgramacion();
    } catch (error) {
      $("mp-mensaje").textContent = error.message;
      $("catalogo-lineas-teleferico").textContent = error.message;
    }
  });
})();
