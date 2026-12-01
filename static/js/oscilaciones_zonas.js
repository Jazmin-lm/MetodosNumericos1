(() => {
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
  let lineas = [];

  async function cargarLineas() {
    const res = await fetch("/api/teleferico/catalogo");
    const data = await res.json();
    if (!res.ok || !data.exito) throw new Error(data.error || "No se pudo cargar el catálogo.");
    lineas = data.lineas || [];
    $("oz-linea").innerHTML = '<option value="">Sin línea asociada</option>' +
      lineas.map(l => `<option value="${l.id}">${esc(l.nombre)}</option>`).join("");
  }

  function actualizarEstaciones() {
    const linea = lineas.find(l => String(l.id) === $("oz-linea").value);
    $("oz-estacion").innerHTML = '<option value="">Sin estación asociada</option>' +
      (linea?.estaciones || []).map(e => `<option value="${e.id}" data-zona="${esc(e.zona || "")}">${esc(e.nombre)}</option>`).join("");
    const selected = $("oz-estacion").selectedOptions[0];
    if (selected?.dataset.zona && !$("oz-zona").value.trim()) $("oz-zona").value = selected.dataset.zona;
  }

  async function cargarDatos() {
    const res = await fetch("/api/oscilaciones/zonas");
    const data = await res.json();
    if (!res.ok || !data.exito) throw new Error(data.error || "No se pudieron consultar las mediciones.");
    const registros = data.registros || [];
    const resumen = data.resumen || [];
    $("oz-total").textContent = registros.length;
    if (resumen.length) {
      const porUnidad = {};
      resumen.forEach(item => (porUnidad[item.unidad] ||= []).push(item));
      $("oz-zona-mayor").textContent = Object.entries(porUnidad).map(([unidad, items]) =>
        `${items[0].zona} (${unidad})`
      ).join(" · ");
      $("oz-zona-mayor-valor").textContent = "Zona con mayor promedio dentro de cada unidad; no se comparan unidades distintas entre sí.";
      $("oz-grafico").innerHTML = Object.entries(porUnidad).map(([unidad, items]) => {
        const maximo = Math.max(...items.map(x => Number(x.promedio)), 0);
        return `<section class="zona-unidad-grupo"><h4>Unidad: ${esc(unidad)}</h4>${items.map(x => `
          <div class="zona-barra-item">
            <div class="zona-barra-cabecera"><strong>${esc(x.zona)}</strong><span>${Number(x.promedio).toPrecision(5)} ${esc(x.unidad)} · ${x.cantidad} registro(s)</span></div>
            <div class="zona-barra-fondo"><div class="zona-barra-valor" style="width:${maximo ? Math.max(2, Number(x.promedio)/maximo*100) : 0}%"></div></div>
          </div>`).join("")}</section>`;
      }).join("");
    } else {
      $("oz-zona-mayor").textContent = "Sin registros";
      $("oz-zona-mayor-valor").textContent = "Registra mediciones para comparar.";
      $("oz-grafico").innerHTML = '<p class="muted">Todavía no hay mediciones registradas.</p>';
    }
    $("oz-tabla").innerHTML = registros.length ? `<div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Zona</th><th>Línea / estación</th><th>Valor</th><th>Observación</th></tr></thead><tbody>${
      registros.slice(0,100).map(r => `<tr><td>${esc(new Date(r.fecha).toLocaleString("es-BO"))}</td><td>${esc(r.zona)}</td><td>${r.linea ? `<span class="zona-linea-punto" style="background:${esc(r.color)}"></span>${esc(r.linea)}` : "—"}${r.estacion ? `<small>${esc(r.estacion)}</small>` : ""}</td><td>${Number(r.valor).toPrecision(5)} ${esc(r.unidad)}</td><td>${esc(r.observacion || "—")}</td></tr>`).join("")
    }</tbody></table></div>` : '<p class="muted">Sin registros.</p>';
  }

  document.addEventListener("DOMContentLoaded", async () => {
    if (!$("form-oscilacion-zona")) return;
    try { await cargarLineas(); await cargarDatos(); }
    catch (error) { $("oz-mensaje").textContent = error.message; }
    $("oz-linea").addEventListener("change", actualizarEstaciones);
    $("oz-estacion").addEventListener("change", () => {
      const option = $("oz-estacion").selectedOptions[0];
      if (option?.dataset.zona) $("oz-zona").value = option.dataset.zona;
    });
    $("form-oscilacion-zona").addEventListener("submit", async event => {
      event.preventDefault();
      const button = $("oz-guardar"), message = $("oz-mensaje");
      button.disabled = true; message.textContent = "Guardando medición...";
      try {
        const payload = {
          zona:$("oz-zona").value.trim(), linea_id:$("oz-linea").value || null,
          estacion_id:$("oz-estacion").value || null, valor:$("oz-valor").value,
          unidad:$("oz-unidad").value, observacion:$("oz-observacion").value.trim()
        };
        const res = await fetch("/api/oscilaciones/zonas", {
          method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok || !data.exito) throw new Error(data.error || "No se pudo registrar.");
        message.textContent = data.mensaje;
        $("oz-valor").value = ""; $("oz-observacion").value = "";
        await cargarDatos();
      } catch (error) { message.textContent = error.message; }
      finally { button.disabled = false; }
    });
  });
})();
