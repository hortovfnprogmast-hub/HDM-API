// ====== AUTOLLENADO PDF REPORTE DE VISITAS ======
(function(){
    const raw = sessionStorage.getItem('DatosCuestionarioHDM');
    if (!raw) return;
    let data;
    try { data = JSON.parse(raw); } catch(e) { return; }
    if (!data || data.tipo !== 'reporte_visitas') return;

    const FOTO_LABELS = ['AGUA CRUDA','AGUA SUAVE','AGUA OSMOTICA','SUBE TINACO','BAJA TINACO','AGUA CALIENTE','LLENADO (CISTERNA)','SUCCIÓN (CISTERNA)','OTROS'];

    // ===== FOLIO =====
    if (data.folio) { document.querySelectorAll('.pdf-folio-value').forEach(el => { el.textContent = data.folio; }); }

    // ===== FOTO UBICACIÓN =====
    if (data.foto_ubicacion) {
        const page = document.querySelector('.page');
        if (page && !page.querySelector('.foto-ubicacion-overlay')) {
            const img = document.createElement('img');
            img.src = data.foto_ubicacion;
            img.className = 'foto-ubicacion-overlay';
            img.style.cssText = 'position:absolute;top:8mm;right:15mm;width:34mm;height:27mm;object-fit:cover;border:1.5px solid #043185;z-index:10;';
            page.appendChild(img);
        }
    }

    // ===== ENCABEZADO IZQUIERDO + TÍTULO CENTRADO + FOTO AL TAMAÑO DE CIUDAD/EDO =====
    // Reconstruye la columna izquierda (.radios-left) SIN recuadro azul:
    //  Fila 1: nombre del sitio (sin etiqueta, azul, tamaño del folio)
    //  Filas 2-6: Calle y número, Colonia, C.P., Alcaldía/Mpio, Ciudad/Edo (valores azules)
    //  Fila 7: FOLIO (al final, azul)
    // Centra el título al ancho de la hoja. La foto de ubicación se agranda para que
    // su borde inferior llegue a la altura de la respuesta de Ciudad/Edo.
    document.querySelectorAll('.page').forEach(page => {
        const rl = page.querySelector('.radios-left');
        const title = page.querySelector('.main-title');
        if (!rl) return;
        if (rl.dataset.rebuilt) return;
        rl.dataset.rebuilt = '1';
        rl.innerHTML = '';
        // Fila 1: nombre del sitio (sin etiqueta, sin recuadro azul, azul, tamaño del folio)
        const r1 = document.createElement('div');
        r1.style.cssText = 'margin-bottom:2px;';
        r1.innerHTML = '<strong style="font-size:11px;color:#043185;letter-spacing:0.5px;">' + (data.nombre_sitio || data.proyecto || '—') + '</strong>';
        rl.appendChild(r1);
        // Filas 2-6: dirección estructurada (valores en azul)
        [['Calle y número', data.calle_numero || data.direccion],
         ['Colonia', data.colonia],
         ['C.P.', data.cp],
         ['Alcaldía/Mpio', data.alcaldia],
         ['Ciudad/Edo', data.ciudad]].forEach(function(pair) {
            const d = document.createElement('div');
            d.innerHTML = '<input type="radio" checked> ' + pair[0] + ': <strong style="color:#043185;">' + (pair[1] || '—') + '</strong>';
            rl.appendChild(d);
        });
        // Fila 7: folio (al final, azul)
        const rF = document.createElement('div');
        rF.innerHTML = '<input type="radio" checked> FOLIO: <strong style="color:#043185;">' + (data.folio || '—') + '</strong>';
        rl.appendChild(rF);
        // Centrar el título al ancho de la hoja, sin importar los elementos laterales
        if (title) {
            title.style.position = 'absolute';
            title.style.top = '10mm';
            title.style.left = '0';
            title.style.right = '0';
            title.style.width = '100%';
            title.style.textAlign = 'center';
            title.style.zIndex = '5';
        }
        // Foto de ubicación: borde inferior a la altura del renglón Ciudad/Edo
        const fotoUbi = page.querySelector('.foto-ubicacion-overlay');
        if (fotoUbi) {
            const ciudadDiv = Array.from(rl.querySelectorAll('div')).find(function(d) { return d.textContent.includes('Ciudad/Edo'); });
            if (ciudadDiv) {
                const pageRect = page.getBoundingClientRect();
                const ciudadBottom = ciudadDiv.getBoundingClientRect().bottom - pageRect.top;
                const photoTopPx = 8 * 3.7795; // 8mm → px (96dpi)
                let h = ciudadBottom - photoTopPx;
                if (h < 20) h = 20;
                fotoUbi.style.height = h + 'px';
            }
        }
    });

    // ===== EMPLEADO PROVEEDOR =====
    document.querySelectorAll('.provider-fields').forEach(pf => {
        const divs = pf.querySelectorAll('div');
        if (divs[0]) divs[0].innerHTML = '<input type="radio" checked> NOMBRE: <strong>' + (data.proveedor?.nombre || '—') + '</strong>';
        if (divs[1]) divs[1].innerHTML = '<input type="radio" checked> CARGO: <strong>' + (data.proveedor?.cargo || '—') + '</strong>';
        if (divs[2]) divs[2].innerHTML = '<input type="radio" checked> CELULAR: <strong>' + (data.proveedor?.celular || '—') + '</strong>';
    });

    // ===== FOTO PROVEEDOR (recuadro blanco junto a "EMPLEADO DEL PROVEEDOR") =====
    if (data.proveedor?.foto) {
        document.querySelectorAll('.provider-box').forEach(pb => {
            if (pb.querySelector('.foto-proveedor-overlay')) return;
            const blank = pb.querySelector('.provider-left-blank');
            if (!blank) return;
            const img = document.createElement('img');
            img.src = data.proveedor.foto;
            img.className = 'foto-proveedor-overlay';
            img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
            blank.innerHTML = '';
            blank.appendChild(img);
        });
    }

    // ===== MIDDLE COLS: FECHA, UBICACIÓN, PERMISOS =====
    document.querySelectorAll('.box-container').forEach(container => {
        const header = container.querySelector('.box-header');
        const body = container.querySelector('.box-body');
        if (!header || !body) return;
        const ht = header.textContent.toUpperCase();

        if (ht.includes('FECHA DE ENTREGA')) {
            body.innerHTML = '<div><input type="radio" checked> FECHA: <strong>' + (data.fecha_entrega || '—') + '</strong></div>';
        } else if (ht.includes('UBICACIÓN DE ACCESO') || ht.includes('UBICACI')) {
            body.innerHTML =
                '<div><input type="radio" checked> CORDENADAS: <strong>' + (data.coordenadas || '—') + '</strong></div>' +
                '<div><input type="radio" checked> HORARIO ENTRADA: <strong>' + (data.horario_entrada || '—') + '</strong></div>' +
                '<div><input type="radio" checked> HORARIO DE SALIDA: <strong>' + (data.horario_salida || '—') + '</strong></div>' +
                '<div><input type="radio" checked> JORNADA: <strong>' + (data.jornada || '—') + '</strong></div>';
        } else if (ht.includes('PERMISOS') && data.permisos) {
            body.innerHTML = '<div style="font-size:8px;line-height:1.4;font-weight:normal;">' + data.permisos + '</div>';
        }
    });

    // ===== TABLAS =====
    function findRow(table, searchText) {
        for (const row of table.querySelectorAll('tr')) {
            const cells = row.querySelectorAll('td');
            if (cells.length > 0 && cells[0].textContent.toUpperCase().includes(searchText.toUpperCase())) return cells;
        }
        return null;
    }
    function fillCell(cells, idx, value) {
        if (!value || value === '—' || !cells || !cells[idx]) return;
        cells[idx].textContent = value;
        cells[idx].style.textAlign = 'center';
        cells[idx].style.fontWeight = '600';
    }

    const tables = document.querySelectorAll('table');
    tables.forEach(table => {
        const headerText = table.querySelector('th')?.textContent.toUpperCase() || '';
        // Análisis físico-químico
        if (headerText.includes('PERMISIBLES') || headerText.includes('CLORO')) {
            const params = ['cloro','ph','dureza','tds','alcalinidad','cloruros','otros'];
            const cruda = findRow(table, 'AGUA CRUDA');
            const filtrada = findRow(table, 'AGUA FILTRADA');
            const osmotica = findRow(table, 'AGUA OSM');
            if (cruda) params.forEach((p, i) => fillCell(cruda, i+1, data.analisis_agua?.agua_cruda?.[p]));
            if (filtrada) params.forEach((p, i) => fillCell(filtrada, i+1, data.analisis_agua?.agua_filtrada?.[p]));
            if (osmotica) params.forEach((p, i) => fillCell(osmotica, i+1, data.analisis_agua?.agua_osmotica?.[p]));
        }
        // Puntas de agua
        else if (headerText.includes('TIPO') || headerText.includes('Ø')) {
            if (data.puntas_agua) {
                Object.values(data.puntas_agua).forEach(p => {
                    if (!p || !p.tipo) return;
                    const cells = findRow(table, p.tipo);
                    if (cells) {
                        fillCell(cells, 1, p.diametro);
                        fillCell(cells, 2, p.altura);
                        fillCell(cells, 3, p.notas);
                    }
                });
            }
        }
    });

    // ===== FOTOS 3×3 (grid-item) =====
    const gridItems = document.querySelectorAll('.grid-item');
    gridItems.forEach((item, i) => {
        if (i >= FOTO_LABELS.length) return;
        const fotoData = data.fotos?.['foto_' + i];
        if (fotoData) {
            const content = item.querySelector('.grid-item-content');
            if (content) content.innerHTML = '<img src="' + fotoData + '" style="width:100%;height:100%;object-fit:cover;">';
        }
    });

    // ===== BOTONES: Regresar (verde, abajo-izquierda) + Descargar PDF (rojo, abajo-derecha) =====
    if (!document.getElementById('hdm-botones-style')) {
        const st = document.createElement('style');
        st.id = 'hdm-botones-style';
        st.textContent = '@media print { #btn-regresar-app, #btn-descargar-pdf { display:none !important; } }';
        document.head.appendChild(st);
    }
    if (!document.getElementById('btn-regresar-app')) {
        const btn = document.createElement('button');
        btn.id = 'btn-regresar-app';
        btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right:6px;"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>Regresar a la aplicación';
        btn.style.cssText = 'position:fixed;bottom:18px;left:18px;z-index:99999;background:#10b981;color:#fff;border:none;border-radius:10px;padding:12px 20px;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,0.3);display:flex;align-items:center;';
        btn.onclick = function() { try { window.close(); } catch(e) {} if (!window.closed) { try { window.history.back(); } catch(e2) {} } };
        document.body.appendChild(btn);
    }
    if (!document.getElementById('btn-descargar-pdf')) {
        const btn2 = document.createElement('button');
        btn2.id = 'btn-descargar-pdf';
        btn2.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right:6px;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>Descargar PDF';
        btn2.style.cssText = 'position:fixed;bottom:18px;right:18px;z-index:99999;background:#dc2626;color:#fff;border:none;border-radius:10px;padding:12px 20px;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,0.3);display:flex;align-items:center;';
        btn2.onclick = function() { window.print(); };
        document.body.appendChild(btn2);
    }
})();
