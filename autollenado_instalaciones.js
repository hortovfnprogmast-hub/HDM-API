// ====== AUTOLLENADO PDF INSTALACIONES ======
(function(){
    const raw = sessionStorage.getItem('DatosCuestionarioHDM');
    if (!raw) return;
    let data;
    try { data = JSON.parse(raw); } catch(e) { return; }
    if (!data || data.tipo !== 'instalaciones') return;

    // Secciones de fotos (mismo orden que el cuestionario)
    const PHOTO_SECTIONS = [
        { prefix: 'filt', count: 9 },
        { prefix: 'bomb', count: 3 },
        { prefix: 'calent', count: 3 },
        { prefix: 'inicial', count: 9 },
        { prefix: 'final', count: 9 },
        { prefix: 'linea', count: 3 },
        { prefix: 'arr', count: 12 }
    ];
    const photoOrder = [];
    PHOTO_SECTIONS.forEach(s => { for (let i = 0; i < s.count; i++) photoOrder.push(s.prefix + '_' + i); });

    // ===== FOLIO + FOTO UBICACIÓN (más ancha y alineada a la franja azul) =====
    if (data.folio) { document.querySelectorAll('.pdf-folio-value').forEach(el => { el.textContent = data.folio; }); }

    if (data.foto_ubicacion) {
        document.querySelectorAll('.page').forEach(page => {
            if (page.querySelector('.foto-ubicacion-overlay')) return;
            const img = document.createElement('img');
            img.src = data.foto_ubicacion;
            img.className = 'foto-ubicacion-overlay';
            img.style.cssText = 'position:absolute;top:8mm;right:15mm;width:34mm;height:27mm;object-fit:cover;border:1.5px solid #043185;z-index:10;';
            page.appendChild(img);
        });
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

        // Quitar el folio del título (va al final de la columna izquierda)
        if (title) {
            const folioSpan = title.querySelector('.pdf-folio-value');
            if (folioSpan && folioSpan.parentElement) folioSpan.parentElement.remove();
        }

        rl.innerHTML = '';
        // Fila 1: nombre del sitio (sin etiqueta, sin recuadro azul, azul, tamaño del folio)
        const r1 = document.createElement('div');
        r1.style.cssText = 'margin-bottom:2px;';
        r1.innerHTML = '<strong style="font-size:11px;color:#043185;letter-spacing:0.5px;">' + (data.nombre_sitio || '—') + '</strong>';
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

    // ===== TABLAS: ANÁLISIS Y EQUIPOS =====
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
        // Tabla de análisis (header: "MAX. PERMISIBLES")
        if (headerText.includes('PERMISIBLES') || headerText.includes('CLORO')) {
            const params = ['cloro','ph','dureza','tds','alcalinidad','cloruros','otros'];
            const cruda = findRow(table, 'AGUA CRUDA');
            const filtrada = findRow(table, 'AGUA FILTRADA');
            const osmotica = findRow(table, 'AGUA OSM');
            if (cruda) params.forEach((p, i) => fillCell(cruda, i+1, data.analisis_agua?.agua_cruda?.[p]));
            if (filtrada) params.forEach((p, i) => fillCell(filtrada, i+1, data.analisis_agua?.agua_filtrada?.[p]));
            if (osmotica) params.forEach((p, i) => fillCell(osmotica, i+1, data.analisis_agua?.agua_osmotica?.[p]));
        }
        // Tablas de equipos (header: "EQUIPO" + "MODELO")
        else if (headerText.includes('EQUIPO') || headerText.includes('MODELO')) {
            const equipos = [...(data.equipo_filtracion||[]), ...(data.equipo_bombeo||[]), ...(data.equipo_calentador||[])];
            equipos.forEach(eq => {
                if (!eq || !eq.equipo) return;
                const cells = findRow(table, eq.equipo);
                if (cells) {
                    fillCell(cells, 1, eq.modelo);
                    fillCell(cells, 2, eq.tipo);
                    fillCell(cells, 3, eq.serie);
                    fillCell(cells, 4, eq.notas);
                }
            });
        }
    });

    // ===== FOTOS: llenar photo-boxes en orden =====
    const photoGrids = document.querySelectorAll('.photo-grid');
    let photoIdx = 0;
    photoGrids.forEach(grid => {
        const boxes = grid.querySelectorAll('.photo-box');
        boxes.forEach(box => {
            if (photoIdx >= photoOrder.length) return;
            const fotoKey = photoOrder[photoIdx];
            const fotoData = data.fotos?.[fotoKey];
            if (fotoData) {
                const empty = box.querySelector('.photo-empty');
                if (empty) empty.innerHTML = '<img src="' + fotoData + '" style="width:100%;height:100%;object-fit:cover;">';
                else box.innerHTML = '<img src="' + fotoData + '" style="width:100%;height:100%;object-fit:cover;">';
            }
            photoIdx++;
        });
    });

    // ===== OBSERVACIONES (página 4) =====
    if (data.observaciones) {
        document.querySelectorAll('.page').forEach(page => {
            page.querySelectorAll('div').forEach(div => {
                if (div.textContent.includes('OBSERVACIONES') && div.style.height === '60px') {
                    div.innerHTML = '<div style="font-size:8px;line-height:1.4;padding:2px;">' + data.observaciones + '</div>';
                }
            });
        });
    }

    // ===== FOOTER: RECIBE (con foto), COMENTARIO, ESTATUS (rellena el recuadro), FIRMA =====
    // Igualar alturas: que FIRMA quede a la misma altura que COMENTARIO DE SALIDA
    document.querySelectorAll('.footer-grid .box-container').forEach(bc => { bc.style.minHeight = '0'; });
    document.querySelectorAll('.footer-grid .box-body').forEach(bb => { bb.style.minHeight = '0'; bb.style.overflow = 'hidden'; });

    document.querySelectorAll('.box-container').forEach(container => {
        const header = container.querySelector('.box-header');
        const body = container.querySelector('.box-body');
        if (!header || !body) return;
        const ht = header.textContent.toUpperCase();
        if (ht.includes('EMPLEADO QUIEN RECIBE')) {
            // Foto en recuadro blanco (60px) + NOMBRE/CARGO/CELULAR
            const fotoHtml = data.recibe?.foto
                ? '<div style="width:60px;border-right:1px solid black;background:#fff;display:flex;align-items:center;justify-content:center;flex:none;"><img src="' + data.recibe.foto + '" style="width:100%;height:100%;object-fit:cover;"></div>'
                : '<div style="width:60px;border-right:1px solid black;background:#fff;flex:none;"></div>';
            const textoHtml =
                '<div style="flex:1;padding:3px;font-size:8px;line-height:1.6;">' +
                '<div><input type="radio" checked> NOMBRE: <strong>' + (data.recibe?.nombre || '—') + '</strong></div>' +
                '<div><input type="radio" checked> CARGO: <strong>' + (data.recibe?.cargo || '—') + '</strong></div>' +
                '<div><input type="radio" checked> CELULAR: <strong>' + (data.recibe?.celular || '—') + '</strong></div>' +
                '</div>';
            body.innerHTML = '<div style="display:flex;align-items:stretch;width:100%;height:100%;">' + fotoHtml + textoHtml + '</div>';
            body.style.padding = '0';
            body.style.display = 'flex';
        } else if (ht.includes('COMENTARIO DE SALIDA') && data.comentario_salida) {
            body.innerHTML = '<div style="font-size:8px;line-height:1.3;">' + data.comentario_salida + '</div>';
        } else if (ht.includes('ESTATUS')) {
            const ok = data.estatus === 'aceptado';
            const est = ok ? 'ACEPTADO' : 'NO ACEPTADO';
            const col = ok ? '#10b981' : '#dc2626';
            const bg = ok ? '#d1fae5' : '#fee2e2';
            // Rellenar todo el recuadro, texto centrado
            body.innerHTML = '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-weight:bold;color:' + col + ';background:' + bg + ';font-size:11px;box-sizing:border-box;">' + est + '</div>';
            body.style.padding = '0';
            body.style.display = 'flex';
        } else if (ht.includes('FIRMA') && data.firma) {
            body.innerHTML = '<img src="' + data.firma + '" style="max-width:90%;max-height:90%;object-fit:contain;">';
            body.style.display = 'flex'; body.style.alignItems = 'center'; body.style.justifyContent = 'center';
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
