// FORM: VENTA (with searchable cliente)
function fmVenta(id,body){
  var d=id?detalles.find(function(x){return x.id===id;}):null;
  var selC=d&&d.clienteId?cById(d.clienteId):null;
  var selVal=selC?selC.nombre+(selC.nick?" ("+selC.nick+")":""):"";
  var cats=["Ropa Dama","Accesorios","Calzado","Bolsos Carteras","Maquillaje y Salud","Tecnología","Ropa Interior y Lencería","Otro"];
  var cans=["TikTok Live","Instagram Live","Instagram Story","TikTok","WhatsApp","Presencial","Otro"];
  body.innerHTML=
    '<div class="field"><label>Clienta *</label><div class="sdr"><input type="text" id="cv-search" placeholder="Buscar por nombre o @nick…" value="'+esc(selVal)+'" autocomplete="off" oninput="filterDrop(\'cv-search\',\'cv-drop\',\'selectCV\')" onfocus="filterDrop(\'cv-search\',\'cv-drop\',\'selectCV\')"/><input type="hidden" id="cv-id" value="'+(d&&d.clienteId?d.clienteId:"")+'" /><div class="sdrd" id="cv-drop"></div></div></div>'+
    '<div class="frow"><div class="field"><label>Fecha</label><input id="f-fecha" type="date" value="'+(d?d.fecha:today())+'"/></div><div class="field"><label>Canal</label><select id="f-canal">'+cans.map(function(c){return '<option'+((d&&d.canal===c||(!d&&c==="TikTok Live"))?' selected':'')+'>'+c+'</option>';}).join("")+'</select></div></div>'+
    '<div class="field"><label>Código QR</label><div style="display:flex;gap:8px"><input id="f-qr" type="text" value="'+esc(d&&d.codigoQR||"")+'" placeholder="Código QR" style="flex:1"/><button class="btn btn-p btn-sm" onclick="simQR()">🔲 Escanear</button><input type="file" id="qrphotoinput" accept="image/*" capture="environment" style="display:none" onchange="handleQRPhoto(this)"/><button class="btn btn-g btn-sm" onclick="document.getElementById(\'qrphotoinput\').click()" title="Tomar foto del QR">📷</button></div></div>'+
    '<input type="hidden" id="f-prodid" value="'+esc(d&&d.productoId||"")+'"/>'+
    '<div class="field"><label>O selecciona un producto disponible</label><div class="sdr"><input type="text" id="pv-search" placeholder="Buscar producto disponible…" autocomplete="off" oninput="filterProdDrop(this.value)" onfocus="filterProdDrop(this.value)"/><div class="sdrd" id="pv-drop"></div></div></div>'+
    '<div class="field"><label>Producto *</label><input id="f-prod" type="text" value="'+esc(d&&d.producto||"")+'" placeholder="Blusa floral manga larga" oninput="document.getElementById(\'f-prodid\').value=\'\'"/></div>'+
    '<div class="frow"><div class="field"><label>Categoría</label><select id="f-cat">'+cats.map(function(c){return '<option'+((d&&d.categoria===c||(!d&&c==="Ropa Dama"))?' selected':'')+'>'+c+'</option>';}).join("")+'</select></div><div class="field"><label>Talla</label><input id="f-talla" type="text" value="'+esc(d&&d.talla||"")+'" placeholder="S, M, L…"/></div></div>'+
    '<div class="frow"><div class="field"><label>Color</label><input id="f-color" type="text" value="'+esc(d&&d.color||"")+'" placeholder="Blanco…"/></div><div class="field"><label>Cantidad</label><input id="f-cant" type="number" min="1" value="'+(d?d.cantidad:1)+'" oninput="updSubV(\'cant\')"/></div></div>'+
    '<div class="frow"><div class="field"><label>Precio unitario (S/)</label><input id="f-precio" type="number" step="any" value="'+(d && d.precio != null ? d.precio : "")+'" placeholder="85.00" oninput="updSubV(\'precio\')"/></div><div class="field"><label>Subtotal (S/)</label><input id="f-subtotal" type="number" step="any" value="'+(d && d.precio != null ? Number((d.precio*d.cantidad).toFixed(2)) : "")+'" placeholder="0" oninput="updSubV(\'subtotal\')"/></div></div>'+
    '<div class="field"><label>Descripción</label><textarea id="f-vdesc" rows="2" placeholder="Detalles adicionales del producto vendido…">'+esc(d&&d.descripcion||"")+'</textarea></div>'+
    '<div class="field"><label>Nota</label><textarea id="f-vnota" rows="2" placeholder="Observaciones de la venta…">'+esc(d&&d.nota||"")+'</textarea></div>'+
    '<div class="field"><label>Estado de pago</label>'+
'<input type="hidden" id="f-estpago" value="'+((d&&d.estadoPago)||"Pendiente de Pago")+'"/>'+
'<div style="display:flex;gap:8px;flex-wrap:wrap">'+
epBtnHTML("Pendiente de Pago",(d&&d.estadoPago)||"Pendiente de Pago")+
epBtnHTML("Pagado",(d&&d.estadoPago)||"Pendiente de Pago")+
'</div>'+
'</div>'+
    '<div class="field"><label>Estado (orden de venta)</label><select id="f-estov"><option value="Sin_OV"'+((!d||d.estado==="Sin_OV")?' selected':'')+'>Sin_OV — Sin orden asignada</option><option value="Con_OV"'+(d&&d.estado==="Con_OV"?' selected':'')+'>Con_OV — Con orden asignada</option></select><div style="font-size:11px;color:var(--gray);margin-top:4px">⚠️ Cambiar esto manualmente no crea ni elimina una orden real — solo corrige la etiqueta si quedó desincronizada.</div></div>'+
    '<div class="stbox" id="stv" style="display:none"></div>'+
    '<div class="fftr"><button class="btn btn-s" onclick="closeForm()">Cancelar</button><button class="btn btn-p" onclick="saveV('+(id||"null")+')">✓ Guardar</button></div>';
  updSubV();
}
// Cálculo bidireccional Precio Unitario ↔ Subtotal.
// source indica qué campo disparó el cambio, para saber cuál recalcular:
// - "precio" o "cant" -> recalcula Subtotal = Precio × Cantidad
// - "subtotal" -> recalcula Precio = Subtotal ÷ Cantidad (Cantidad se mantiene fija)
function updSubV(source){
  var pEl=document.getElementById("f-precio");
  var cEl=document.getElementById("f-cant");
  var sEl=document.getElementById("f-subtotal");
  if(!pEl||!cEl||!sEl) return;
  var p=Number(pEl.value)||0;
  var c=Number(cEl.value)||0;
  var s=Number(sEl.value)||0;
  if(source==="subtotal"){
    if(c>0) pEl.value=Number((s/c).toFixed(4));
  } else {
    sEl.value=(p&&c)?Number((p*c).toFixed(2)):"";
  }
  var el=document.getElementById("stv");
  if(el){el.style.display="none";}
}
function simQR(){
  openScanner(function(code){
    document.getElementById("f-qr").value=code;
    var prod=productos.find(function(p){return p.codigoQR===code;});
    if(prod){
      document.getElementById("f-prod").value=prod.nombre;
      document.getElementById("f-prodid").value=prod.id;
      document.getElementById("f-cat").value=prod.categoria;
      document.getElementById("f-precio").value=prod.precioVenta;
      updSubV();
      flashScanMsg("✓ "+prod.nombre+" — autocompletado");
    } else {
      document.getElementById("f-prodid").value="";
      flashScanMsg("Código leído: "+code+" (no está en el catálogo)");
    }
  });
}
function filterProdDrop(q){
  var dd=document.getElementById("pv-drop");
  if(!dd) return;
  var qq=(q||"").toLowerCase();
  var disponibles=productos.filter(function(p){return estProd(p.stock)==="Disponible";});
  var list=disponibles.filter(function(p){
    return !qq||p.nombre.toLowerCase().indexOf(qq)>=0||(p.codigoQR||"").toLowerCase().indexOf(qq)>=0||(p.categoria||"").toLowerCase().indexOf(qq)>=0;
  });
  if(!list.length){
    dd.classList.add("open");
    dd.innerHTML='<div style="padding:12px 14px;font-size:13px;color:var(--gray)">Sin productos disponibles</div>';
    return;
  }
  dd.classList.add("open");
  dd.innerHTML=list.map(function(p){
    return '<div class="sdri" onclick="selectProdVenta('+p.id+')">'+
      '<div class="sdrav" style="border-radius:10px;background:'+(p.foto?'url('+encodeURI(p.foto)+') center/cover':'linear-gradient(135deg,#F2C4CE,#E8C9A0)')+'">'+(p.foto?'':catE(p.categoria))+'</div>'+
      '<div style="flex:1;min-width:0">'+
        '<div style="font-size:14px;font-weight:500">'+esc(p.nombre)+'</div>'+
        '<div style="font-size:11px;display:flex;gap:6px;flex-wrap:wrap"><span style="color:var(--success);font-weight:600">● Disponible</span><span style="color:var(--gray)">Stock: '+p.stock+'</span><span style="color:var(--pink);font-weight:600">'+fmt(p.precioVenta)+'</span></div>'+
      '</div>'+
    '</div>';
  }).join("");
}
function selectProdVenta(id){
  var p=pById(id);if(!p) return;
  document.getElementById("f-qr").value=p.codigoQR||"";
  document.getElementById("f-prod").value=p.nombre;
  document.getElementById("f-prodid").value=p.id;
  document.getElementById("f-cat").value=p.categoria;
  document.getElementById("f-precio").value=p.precioVenta;
  var search=document.getElementById("pv-search");
  if(search) search.value=p.nombre;
  var dd=document.getElementById("pv-drop");
  if(dd) dd.classList.remove("open");
  updSubV();
  flashScanMsg("✓ "+p.nombre+" — autocompletado");
}
document.addEventListener("click",function(e){
  var dd=document.getElementById("pv-drop");
  var inp=document.getElementById("pv-search");
  if(dd&&inp&&!dd.contains(e.target)&&e.target!==inp) dd.classList.remove("open");
});
// ==========================================
// GUARDAR UNA VENTA + AJUSTAR STOCK
// ==========================================
// guardarVentaConStock(obj) es la ÚNICA ruta de guardado de ventas: la usan
// tanto el formulario (saveV) como la vista Hoja (hojaGuardar). Así el stock
// se comporta exactamente igual en los dos lugares.
//
// - Si la venta NO cambia el stock (no tiene producto del catálogo, o sigue
//   siendo el mismo producto con la misma cantidad) basta un set() simple.
// - Si SÍ lo cambia (venta nueva con producto, o cambió la cantidad) se usa
//   una transacción de Firestore (runTransaction), igual que antes: la
//   lectura del stock, su ajuste y el registro de la venta ocurren de forma
//   atómica. Si dos dispositivos venden el mismo producto casi a la vez,
//   Firestore procesa uno primero, vuelve a leer el stock real y recién
//   después aplica el segundo (hallazgo D1 del informe técnico).
//
// Devuelve una Promise que se cumple con la venta guardada.
function guardarVentaConStock(obj){
  if(!window.db) return Promise.reject(new Error("No hay conexión con la base de datos."));

  var anterior=window.detalles.find(function(d){return d.id===obj.id;})||null;
  var oldProdId=anterior&&anterior.productoId?anterior.productoId:null;
  var oldCant=anterior?(Number(anterior.cantidad)||0):0;
  var nuevoProdId=obj.productoId||null;
  var nuevaCant=Number(obj.cantidad)||1;
  var detRef=window.db.collection("detalles").doc(String(obj.id));

  var mismoProducto=!!(oldProdId&&nuevoProdId&&String(oldProdId)===String(nuevoProdId));
  var sinEfectoEnStock=(!oldProdId&&!nuevoProdId)||(mismoProducto&&oldCant===nuevaCant);

  var trabajo;
  if(sinEfectoEnStock){
    trabajo=detRef.set(obj,{merge:true}).then(function(){return {};});
  } else {
    trabajo=window.db.runTransaction(function(transaction){
      var oldRef=oldProdId?window.db.collection("productos").doc(String(oldProdId)):null;
      var newRef=nuevoProdId?window.db.collection("productos").doc(String(nuevoProdId)):null;
      var sameProd=mismoProducto;

      // 1) TODAS las lecturas primero: Firestore exige que un runTransaction
      //    haga sus transaction.get() antes de cualquier transaction.set/update.
      var getOld=oldRef?transaction.get(oldRef):Promise.resolve(null);
      var getNew=(newRef&&!sameProd)?transaction.get(newRef):Promise.resolve(null);

      return Promise.all([getOld,getNew]).then(function(snaps){
        var oldSnap=snaps[0], newSnap=snaps[1];
        var stockUpdates={}; // productoId -> {ref, stock, estadoProducto}

        if(sameProd){
          // Misma venta, mismo producto, otra cantidad: se devuelve la
          // cantidad anterior y se descuenta la nueva en un solo paso,
          // sobre el stock más reciente que exista en Firestore ahora mismo.
          if(oldSnap&&oldSnap.exists){
            var d=oldSnap.data();
            var s=Math.max(0,(Number(d.stock)||0)+oldCant-nuevaCant);
            stockUpdates[nuevoProdId]={ref:newRef,stock:s,estadoProducto:window.estProd(s)};
          }
        } else {
          if(oldRef&&oldSnap&&oldSnap.exists){
            var od=oldSnap.data();
            var os=(Number(od.stock)||0)+oldCant;
            stockUpdates[oldProdId]={ref:oldRef,stock:os,estadoProducto:window.estProd(os)};
          }
          if(newRef&&newSnap&&newSnap.exists){
            var nd=newSnap.data();
            var ns=Math.max(0,(Number(nd.stock)||0)-nuevaCant);
            stockUpdates[nuevoProdId]={ref:newRef,stock:ns,estadoProducto:window.estProd(ns)};
          }
        }

        // 2) Recién ahora las escrituras, todas dentro de la misma transacción.
        Object.keys(stockUpdates).forEach(function(pid){
          var u=stockUpdates[pid];
          transaction.update(u.ref,{stock:u.stock,estadoProducto:u.estadoProducto});
        });
        transaction.set(detRef,obj,{merge:true});

        return stockUpdates;
      });
    });
  }

  return trabajo.then(function(stockUpdates){
    // Ya se confirmó en Firestore: recién aquí actualizamos el estado local.
    Object.keys(stockUpdates||{}).forEach(function(pid){
      window.productos=window.productos.map(function(p){
        return String(p.id)===String(pid)?Object.assign({},p,{stock:stockUpdates[pid].stock,estadoProducto:stockUpdates[pid].estadoProducto}):p;
      });
    });
    // "Upsert" por id: si el listener de Firestore (onSnapshot) ya trajo esta
    // venta antes de que llegue este .then, la reemplazamos en vez de duplicarla.
    var existe=window.detalles.some(function(d){return d.id===obj.id;});
    if(existe){
      window.detalles=window.detalles.map(function(d){return d.id===obj.id?Object.assign({},d,obj):d;});
    } else {
      window.detalles.push(obj);
    }
    return obj;
  });
}

// Función principal para GUARDAR LA VENTA desde el formulario
function saveV(id){
  var cid=Number(document.getElementById("cv-id").value);
  var prod=document.getElementById("f-prod").value.trim();

  // Capturamos el precio como texto para permitir "0"
  var precioInput = document.getElementById("f-precio").value.trim();
  var precio = Number(precioInput);

  if(!cid){alert("Selecciona una clienta");return;}
  if(!prod){alert("El producto es requerido");return;}
  if(precioInput === "" || isNaN(precio)){alert("Ingresa un precio válido (puede ser 0)");return;}
  if(!window.db){alert("No hay conexión con la base de datos.");return;}

  var nuevoProdId=Number(document.getElementById("f-prodid").value)||null;
  var nuevaCant=Number(document.getElementById("f-cant").value)||1;
  var obj={
    id:id||window.uid(),
    clienteId:cid,
    fecha:document.getElementById("f-fecha").value,
    codigoQR:document.getElementById("f-qr").value,
    producto:prod,
    productoId:nuevoProdId,
    categoria:document.getElementById("f-cat").value,
    talla:document.getElementById("f-talla").value,
    color:document.getElementById("f-color").value,
    cantidad:nuevaCant,
    precio:precio,
    canal:document.getElementById("f-canal").value,
    estado:document.getElementById("f-estov").value,
    estadoPago:document.getElementById("f-estpago").value,
    descripcion:document.getElementById("f-vdesc").value,
    nota:document.getElementById("f-vnota").value
  };

  // Deshabilitamos el botón mientras se confirma el guardado, para
  // evitar un doble clic que cree dos ventas mientras se espera la red.
  var btn=document.querySelector(".fftr .btn-p");
  if(btn){btn.disabled=true;btn.textContent="Guardando…";}

  guardarVentaConStock(obj).then(function(){
    window.closeForm();
    if(window.renderVentas) window.renderVentas(true);
    if(window.renderProductosCur) window.renderProductosCur();
    if(window.updateNav) window.updateNav();
  }).catch(function(error){
    console.error("Error al guardar venta:", error);
    alert("Ocurrió un problema al guardar: " + error.message);
  }).finally(function(){
    if(btn){btn.disabled=false;btn.textContent="✓ Guardar";}
  });
}
function guardarDetalleEnColeccion(obj){
  if(!db||!obj) return;
  db.collection("detalles").doc(String(obj.id)).set(obj,{merge:true}).catch(function(err){
    console.error("Error guardando venta en Firestore:",err);
    setSyncStatus("error","Error al guardar venta");
  });
}

// ── Filtros de Ventas: los usan la vista Lista, la vista Hoja y el Excel ──
// (búsqueda, Estado Sin_OV/Con_OV, Canal, Estado de pago y rango Desde–Hasta)
function ventasFiltradas(){
  var q=(document.getElementById("src-v")?document.getElementById("src-v").value:"").toLowerCase();
  var fe=document.getElementById("fv-est")?document.getElementById("fv-est").value:"";
  var fc=document.getElementById("fv-can")?document.getElementById("fv-can").value:"";
  var fp=document.getElementById("fv-pago")?document.getElementById("fv-pago").value:"";
  return detalles.filter(function(d){
    var c=cById(d.clienteId);
    return(d.producto.toLowerCase().indexOf(q)>=0||(c&&c.nombre.toLowerCase().indexOf(q)>=0)||(c&&(c.nick||"").toLowerCase().indexOf(q)>=0)||(d.codigoQR||"").toLowerCase().indexOf(q)>=0)&&(!fe||d.estado===fe)&&(!fc||d.canal===fc)&&(!fp||(d.estadoPago||"Pendiente de Pago")===fp)&&(typeof enRango!=="function"||enRango(d.fecha,"v"));
  });
}

// Punto de entrada único: reparte según la vista elegida (Lista u Hoja).
// forzar=true repinta aunque la persona esté escribiendo en una celda.
function renderVentas(forzar){
  actualizarToggleVentas();
  if(vistaVentas==="hoja"){
    // Si llega un cambio de otro dispositivo mientras se escribe en una celda,
    // no repintamos (se perdería el cursor): queda pendiente hasta salir de la celda.
    if(forzar!==true&&hojaEditando()){ hojaRepintarPend=true; return; }
    renderVentasHoja();
    return;
  }
  renderVentasLista();
}

function renderVentasLista(){
  var f=ventasFiltradas();
  f=f.slice().sort(function(a,b){
    var diff=new Date(b.fecha||0)-new Date(a.fecha||0);
    return diff!==0?diff:(b.id-a.id);
  });
  var pg=pagSlice("ventas",f);
  document.getElementById("lst-v").innerHTML=(pg.items.length?pg.items.map(function(d){
    var c=cById(d.clienteId);
    var sc=c&&c.redSocial==="TikTok"?"#010101":"#C13584";
    return '<div class="card" onclick="cardEdit(event,\'venta\','+d.id+')"><div class="crow"><div style="width:38px;height:38px;border-radius:10px;background:rgba(242,196,206,.4);display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0">'+catE(d.categoria)+'</div><div class="ci">'+
      '<div class="cn">'+(c&&c.nick?'<span style="color:'+sc+'">'+esc(c.nick)+'</span>':'<span style="color:var(--gray);font-weight:400">Sin nick</span>')+' <span style="font-size:11px;font-weight:600;color:var(--gray)">· '+fechaCorta(d.fecha)+'</span></div>'+
      '<div class="cm"><span>📞 '+esc(c&&c.telefono||"—")+'</span></div>'+
      '<div class="cm" style="margin-top:4px;font-size:13px;color:var(--dark);font-weight:600">'+esc(d.producto)+'</div>'+
      '<div class="cm">'+(d.talla?'<span>Talla: '+esc(d.talla)+'</span>':"")+(d.color?'<span>'+(d.talla?" | ":"")+'Color: '+esc(d.color)+'</span>':"")+'</div>'+
      '<div class="cm"><span style="background:var(--light);padding:2px 8px;border-radius:10px">'+esc(d.canal)+'</span></div>'+
    '</div><div class="ca" style="flex-shrink:0;max-width:118px"><div class="sub" style="font-size:10px;color:var(--gray)">Cantidad</div><div class="amt" style="margin-bottom:6px">'+d.cantidad+'</div><div class="sub" style="font-size:10px;color:var(--gray)">Subtotal</div><div class="amt">'+fmt(d.precio*d.cantidad)+'</div><div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">'+bdg(d.estado)+epBadgeHTML((d.estadoPago||"Pendiente de Pago"), d.id)+'</div></div><div class="cact"><button class="ib" onclick="openForm(\'venta\','+d.id+')">'+SVGe+'</button><button class="ib ibd" onclick="delV('+d.id+')">'+SVGt+'</button></div></div></div>';
  }).join(""):'<div class="empty"><div style="font-size:32px;margin-bottom:12px">🛍️</div>Sin ventas encontradas</div>')+pagControlHTML("ventas",pg,"renderVentas");
}
function delV(id,msg){confirm2(msg||"¿Eliminar esta venta?").then(function(ok){
  if(!ok) return;
  var d=detalles.find(function(x){return x.id===id;});
  if(d&&d.productoId){
    var p=pById(d.productoId);
    if(p){
      p.stock=(Number(p.stock)||0)+(Number(d.cantidad)||0);
      p.estadoProducto=estProd(p.stock);
      productos=productos.map(function(x){return x.id===p.id?p:x;});
      guardarProductoEnColeccion(p,false);
      renderProductosCur();
    }
  }
  
  detalles=detalles.filter(function(x){return x.id!==id;});
  delete hojaEdits[id]; // si la fila tenía cambios sin guardar en la Hoja, ya no importan
  renderVentas(true);updateNav();
  if(db){db.collection("detalles").doc(String(id)).delete().catch(function(err){console.error("Error eliminando venta:",err);setSyncStatus("error","Error al eliminar venta");});}
});
}

// ════════════════════════════════════════════════════════════════════════
// ESTADO DE PAGO — botones toggle en el formulario + badge clickeable
// ════════════════════════════════════════════════════════════════════════
var EP_COLOR = { "Pendiente de Pago": "#B8860B", "Pagado": "#2E7D32" };
var EP_ICON  = { "Pendiente de Pago": "⏳ ",      "Pagado": "✓ " };

function epBtnHTML(val, estadoActual){
  var c = EP_COLOR[val];
  var active = (estadoActual === val);
  var st = "background:" + (active ? c : "transparent") +
           ";color:" + (active ? "#fff" : c) +
           ";border:1px solid " + c +
           ";border-radius:8px;padding:7px 14px;font-size:13px;font-weight:600;" +
           "cursor:pointer;transition:all .15s;line-height:1.2";
  return '<button type="button" data-estpago="' + val + '" ' +
         'onclick="selectEstadoPagoBtn(\'' + val + '\')" style="' + st + '">' +
         EP_ICON[val] + val + '</button>';
}

function epBadgeHTML(estado, id){
  var c = EP_COLOR[estado] || EP_COLOR["Pendiente de Pago"];
  var bg = (estado === "Pagado") ? "#D4EDDA" : "#FFF3CD";
  return '<span class="ep-badge" data-noedit onclick="event.stopPropagation(); toggleEstadoPago(' + id + ',this)" ' +
         'title="Clic para alternar estado de pago" style="' +
         'background:' + bg + ';color:' + c + ';border-radius:8px;padding:3px 10px;' +
         'font-size:11px;font-weight:600;cursor:pointer;user-select:none;' +
         'transition:all .15s;white-space:nowrap">' + estado + '</span>';
}

function selectEstadoPagoBtn(val){
  var hidden = document.getElementById("f-estpago");
  if (hidden) hidden.value = val;
  var btns = document.querySelectorAll('[data-estpago]');
  for (var i = 0; i < btns.length; i++){
    var b = btns[i];
    var p = b.getAttribute("data-estpago");
    var c = EP_COLOR[p];
    var active = (p === val);
    b.style.background = active ? c : "transparent";
    b.style.color = active ? "#fff" : c;
    b.style.borderColor = c;
  }
}

function toggleEstadoPago(id, el){
  var d = detalles.find(function(x){ return x.id === id; });
  if (!d) return;
  var actual = d.estadoPago || "Pendiente de Pago";
  var nuevo = (actual === "Pagado") ? "Pendiente de Pago" : "Pagado";
  d.estadoPago = nuevo;
  detalles = detalles.map(function(x){
    return x.id === id ? Object.assign({}, x, { estadoPago: nuevo }) : x;
  });
  if (typeof guardarDetalleEnColeccion === "function"){
    guardarDetalleEnColeccion(d);
  }
  if (el){
    el.outerHTML = epBadgeHTML(nuevo, id);
  }
  if (typeof flashScanMsg === "function"){
    flashScanMsg(nuevo === "Pagado"
      ? "✓ Venta marcada como Pagada"
      : "⏳ Venta marcada como Pendiente de Pago");
  }
}

// ════════════════════════════════════════════════════════════════════════
// VISTA HOJA (tipo hoja de cálculo) — solo en la pantalla Ventas
// ────────────────────────────────────────────────────────────────────────
// - Usa los MISMOS filtros que la Lista (ventasFiltradas) y el mismo rango Desde–Hasta.
// - Se edita directamente en la celda; los cambios quedan "pendientes" (fila
//   resaltada) hasta pulsar [Guardar cambios]. Nada se escribe antes.
// - Se puede ordenar tocando el encabezado de cada columna.
// - [Abrir] abre el formulario completo de esa venta.
// - Guardar usa guardarVentaConStock(), la misma lógica de stock del formulario.
// ════════════════════════════════════════════════════════════════════════
var CANALES_VENTA=["TikTok Live","Instagram Live","Instagram Story","TikTok","WhatsApp","Presencial","Otro"];
var PAGOS_VENTA=["Pendiente de Pago","Pagado"];

// Vista elegida (se recuerda en este dispositivo)
var vistaVentas="lista";
try{ if(localStorage.getItem("jd_vista_ventas")==="hoja") vistaVentas="hoja"; }catch(e){}

var hojaEdits={};              // id de venta -> {campo: valor} (cambios sin guardar)
var hojaSort={k:"fecha",dir:-1};
var hojaGuardando=false;
var hojaRepintarPend=false;
var hojaFilasCache=[];         // filas filtradas (todas las páginas), para los totales
pagGet("ventas_hoja").size=50; // la Hoja arranca con 50 filas por página

var HOJA_COLS=[
  {k:"fecha",h:"Fecha",w:136,primeroDesc:true},
  {k:"nick",h:"Nick",w:120},
  {k:"nombre",h:"Nombre",w:150},
  {k:"celular",h:"Celular",w:110},
  {k:"producto",h:"Producto",w:230},
  {k:"talla",h:"Talla",w:74},
  {k:"color",h:"Color",w:104},
  {k:"cantidad",h:"Cant.",w:76,primeroDesc:true},
  {k:"precio",h:"Precio",w:96,primeroDesc:true},
  {k:"subtotal",h:"Subtotal",w:106,primeroDesc:true},
  {k:"canal",h:"Canal",w:140},
  {k:"estado",h:"Estado",w:96},
  {k:"estadoPago",h:"Pago",w:152}
];

function hojaDet(id){
  id=Number(id);
  return window.detalles.find(function(d){return d.id===id;});
}
function hojaRedondear(n){ return Math.round(n*100)/100; }

// Valor ORIGINAL (el guardado) de un campo editable
function hojaOriginal(d,k){
  if(k==="cantidad") return Number(d.cantidad)||0;
  if(k==="precio") return Number(d.precio)||0;
  if(k==="estadoPago") return d.estadoPago||"Pendiente de Pago";
  return d[k]==null?"":d[k];
}
// Valor EFECTIVO de un campo editable (con el cambio pendiente, si lo hay)
function hojaCampo(d,k){
  var ed=hojaEdits[d.id];
  if(ed&&ed[k]!==undefined) return ed[k];
  return hojaOriginal(d,k);
}
// Valor de cualquier columna (para ordenar y para los totales)
function hojaValor(d,k){
  var c;
  if(k==="nick"){ c=cById(d.clienteId); return (c&&c.nick)||""; }
  if(k==="nombre"){ c=cById(d.clienteId); return (c&&c.nombre)||""; }
  if(k==="celular"){ c=cById(d.clienteId); return (c&&c.telefono)||""; }
  if(k==="estado") return d.estado||"";
  if(k==="cantidad") return Number(hojaCampo(d,"cantidad"))||0;
  if(k==="precio") return Number(hojaCampo(d,"precio"))||0;
  if(k==="subtotal") return hojaRedondear((Number(hojaCampo(d,"precio"))||0)*(Number(hojaCampo(d,"cantidad"))||0));
  return hojaCampo(d,k);
}

// ¿El texto/valor de un campo es válido? Devuelve el mensaje de error o "".
function hojaErrorCampo(k,val){
  if(k==="fecha") return /^\d{4}-\d{2}-\d{2}$/.test(String(val))?"":"Fecha inválida";
  if(k==="producto") return String(val).trim()?"":"Producto vacío";
  if(k==="cantidad"){ var c=Number(val); return (String(val)!==""&&isFinite(c)&&c>0)?"":"Cantidad debe ser mayor a 0"; }
  if(k==="precio"){ var p=Number(val); return (String(val)!==""&&isFinite(p)&&p>=0)?"":"Precio inválido"; }
  return "";
}
function hojaValidar(d){
  var errs=[];
  ["fecha","producto","cantidad","precio"].forEach(function(k){
    var e=hojaErrorCampo(k,hojaCampo(d,k));
    if(e) errs.push(e);
  });
  return errs;
}

// ── Orden ──────────────────────────────────────────────────────────────
function hojaFilasOrdenadas(rows){
  var k=hojaSort.k, dir=hojaSort.dir;
  return rows.slice().sort(function(a,b){
    var va=hojaValor(a,k), vb=hojaValor(b,k), r;
    if(typeof va==="number"&&typeof vb==="number") r=va-vb;
    else r=String(va).localeCompare(String(vb),"es",{sensitivity:"base",numeric:true});
    if(r!==0) return r*dir;
    return b.id-a.id; // desempate: la más reciente arriba
  });
}
function hojaOrdenar(k){
  if(hojaSort.k===k){
    hojaSort.dir=-hojaSort.dir;
  } else {
    var col=HOJA_COLS.filter(function(c){return c.k===k;})[0];
    hojaSort={k:k,dir:(col&&col.primeroDesc)?-1:1};
  }
  pagSetPage("ventas_hoja",1);
  renderVentas(true);
}

// ── Pintado ────────────────────────────────────────────────────────────
function hojaEditando(){
  var a=document.activeElement;
  return !!(a&&a.closest&&a.closest("#lst-v .hj")&&/^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName));
}
// Al salir de una celda: si había un repintado en espera, se hace ahora.
function hojaFocusOut(){
  setTimeout(function(){
    if(hojaRepintarPend&&!hojaEditando()){
      hojaRepintarPend=false;
      if(vistaVentas==="hoja") renderVentas();
    }
  },0);
}
// Un solo listener a nivel documento (el atributo inline onfocusout no lo
// soportan todos los navegadores; el evento "focusout" sí burbujea en todos).
document.addEventListener("focusout",function(e){
  var t=e.target;
  if(t&&t.closest&&t.closest("#lst-v .hj")) hojaFocusOut();
});

function hojaCeldaInput(d,k,tipo,attrs){
  var ed=hojaEdits[d.id];
  var cambiado=!!(ed&&ed[k]!==undefined);
  var val=hojaCampo(d,k);
  var err=hojaErrorCampo(k,val);
  return '<input class="hj-in'+(cambiado?' chg':'')+(err?' bad':'')+'" data-c="'+k+'" type="'+tipo+'" value="'+esc(String(val))+'" '+(attrs||"")+
    ' oninput="hojaCambio('+d.id+',\''+k+'\',this)" onchange="hojaCambio('+d.id+',\''+k+'\',this)" onkeydown="hojaKey(event,this)"/>';
}
function hojaCeldaSelect(d,k,opciones){
  var ed=hojaEdits[d.id];
  var cambiado=!!(ed&&ed[k]!==undefined);
  var cur=String(hojaCampo(d,k)||"");
  var lista=opciones.slice();
  if(cur&&lista.indexOf(cur)<0) lista.unshift(cur);
  if(!cur) lista.unshift("");
  return '<select class="hj-in'+(cambiado?' chg':'')+'" data-c="'+k+'" onchange="hojaCambio('+d.id+',\''+k+'\',this)" onkeydown="hojaKey(event,this)">'+
    lista.map(function(o){return '<option value="'+esc(o)+'"'+(o===cur?' selected':'')+'>'+esc(o)+'</option>';}).join("")+'</select>';
}

function hojaFilaHTML(d){
  var c=cById(d.clienteId);
  var sc=c&&c.redSocial==="TikTok"?"#010101":"#C13584";
  var sucio=!!hojaEdits[d.id];
  return '<tr data-id="'+d.id+'"'+(sucio?' class="dirty"':'')+'>'+
    '<td class="sticky1"><div class="hj-acc"><button type="button" class="hj-open" onclick="hojaAbrir('+d.id+')" title="Abrir el formulario de esta venta">Abrir</button><button type="button" class="hj-del" onclick="hojaEliminar('+d.id+')" title="Eliminar esta venta" aria-label="Eliminar esta venta">'+SVGt+'</button></div></td>'+
    '<td>'+hojaCeldaInput(d,"fecha","date")+'</td>'+
    '<td class="ro" style="color:'+sc+';font-weight:600">'+esc((c&&c.nick)||"—")+'</td>'+
    '<td class="ro">'+esc((c&&c.nombre)||"—")+'</td>'+
    '<td class="ro">'+esc((c&&c.telefono)||"—")+'</td>'+
    '<td>'+hojaCeldaInput(d,"producto","text")+'</td>'+
    '<td>'+hojaCeldaInput(d,"talla","text")+'</td>'+
    '<td>'+hojaCeldaInput(d,"color","text")+'</td>'+
    '<td>'+hojaCeldaInput(d,"cantidad","number",'min="1" step="1" inputmode="numeric"')+'</td>'+
    '<td>'+hojaCeldaInput(d,"precio","number",'min="0" step="any" inputmode="decimal"')+'</td>'+
    '<td><input class="hj-in" data-c="subtotal" type="number" min="0" step="any" inputmode="decimal" value="'+hojaValor(d,"subtotal")+'" oninput="hojaCambio('+d.id+',\'subtotal\',this)" onchange="hojaCambio('+d.id+',\'subtotal\',this)" onkeydown="hojaKey(event,this)"/></td>'+
    '<td>'+hojaCeldaSelect(d,"canal",CANALES_VENTA)+'</td>'+
    '<td class="ro">'+bdg(d.estado)+'</td>'+
    '<td>'+hojaCeldaSelect(d,"estadoPago",PAGOS_VENTA)+'</td>'+
  '</tr>';
}

function renderVentasHoja(){
  var cont=document.getElementById("lst-v");
  if(!cont) return;
  hojaRepintarPend=false;
  // Cambios pendientes de ventas que ya no existen (borradas desde otro dispositivo)
  Object.keys(hojaEdits).forEach(function(id){ if(!hojaDet(id)) delete hojaEdits[id]; });

  var viejo=cont.querySelector(".hj-wrap");
  var sx=viejo?viejo.scrollLeft:0, sy=viejo?viejo.scrollTop:0;

  var rows=hojaFilasOrdenadas(ventasFiltradas());
  hojaFilasCache=rows;
  var pg=pagSlice("ventas_hoja",rows);

  var cabecera='<th class="sticky1" style="min-width:118px;cursor:default"></th>'+HOJA_COLS.map(function(c){
    var act=hojaSort.k===c.k;
    var flecha=act?(hojaSort.dir===1?" ▲":" ▼"):"";
    return '<th'+(act?' class="on" aria-sort="'+(hojaSort.dir===1?"ascending":"descending")+'"':'')+' style="min-width:'+c.w+'px" onclick="hojaOrdenar(\''+c.k+'\')" title="Ordenar por '+c.h+'">'+c.h+flecha+'</th>';
  }).join("");

  var barra='<div class="hj-bar">'+
    '<button type="button" class="btn btn-p btn-sm" id="hj-save" onclick="hojaGuardar()" disabled>💾 Guardar cambios</button>'+
    '<button type="button" class="btn btn-s btn-sm" id="hj-discard" onclick="hojaDescartar()" disabled>↩ Descartar</button>'+
    '<span class="hj-info" id="hj-info"></span>'+
  '</div>';

  var cuerpo;
  if(!pg.items.length){
    cuerpo='<div class="empty"><div style="font-size:32px;margin-bottom:12px">🛍️</div>Sin ventas encontradas</div>';
  } else {
    cuerpo='<div class="hj-wrap"><table class="hj"><thead><tr>'+cabecera+'</tr></thead><tbody>'+
      pg.items.map(hojaFilaHTML).join("")+'</tbody></table></div>'+
      '<div class="hj-tot" id="hj-tot"></div>'+
      '<div class="hj-hint">Toca una celda para editarla · Enter baja a la fila siguiente · Esc deshace esa celda · Toca el encabezado para ordenar · Desliza de lado para ver más columnas. El stock se ajusta al guardar si cambias la cantidad.</div>';
  }
  cont.innerHTML=barra+cuerpo+pagControlHTML("ventas_hoja",pg,"renderVentasHoja");

  var wrap=cont.querySelector(".hj-wrap");
  if(wrap){ wrap.scrollLeft=sx; wrap.scrollTop=sy; }
  hojaActualizarBarra();
  hojaActualizarTotales();
}

function hojaActualizarBarra(){
  var n=Object.keys(hojaEdits).length;
  var b=document.getElementById("hj-save"), x=document.getElementById("hj-discard"), i=document.getElementById("hj-info");
  if(b){
    b.disabled=(n===0||hojaGuardando);
    b.textContent=hojaGuardando?"Guardando…":"💾 Guardar cambios"+(n?" ("+n+")":"");
  }
  if(x) x.disabled=(n===0||hojaGuardando);
  if(i){
    i.textContent=n?(n+" fila"+(n===1?"":"s")+" con cambios sin guardar"):"Sin cambios pendientes";
    i.className="hj-info"+(n?" warn":"");
  }
}
function hojaActualizarTotales(){
  var el=document.getElementById("hj-tot");
  if(!el) return;
  var cant=0,sub=0;
  hojaFilasCache.forEach(function(d){ cant+=hojaValor(d,"cantidad"); sub+=hojaValor(d,"subtotal"); });
  el.innerHTML='<span><b>'+hojaFilasCache.length+'</b> ventas</span><span><b>'+cant+'</b> uds.</span><span>Total <b>'+fmt(sub)+'</b></span>';
}

// ── Edición en la celda ────────────────────────────────────────────────
// Guarda (o quita) el cambio pendiente de un campo. Devuelve true si difiere del original.
function hojaGuardarEdit(d,k,val){
  var orig=hojaOriginal(d,k);
  var igual;
  if(k==="cantidad"||k==="precio") igual=(String(val)!==""&&Number(val)===Number(orig));
  else igual=(String(val)===String(orig));
  var ed=hojaEdits[d.id];
  if(igual){
    if(ed){ delete ed[k]; if(!Object.keys(ed).length) delete hojaEdits[d.id]; }
  } else {
    if(!ed) ed=hojaEdits[d.id]={};
    ed[k]=val;
  }
  return !igual;
}

// Sincroniza todas las celdas de una fila con los valores efectivos
// (subtotal ↔ precio ↔ cantidad), marcas de "cambiado" y errores.
function hojaRefrescarFila(tr,d,omitir){
  var ed=hojaEdits[d.id];
  tr.classList.toggle("dirty",!!ed);
  var els=tr.querySelectorAll("[data-c]");
  var errCant=hojaErrorCampo("cantidad",hojaCampo(d,"cantidad"));
  var errPrecio=hojaErrorCampo("precio",hojaCampo(d,"precio"));
  var subOrig=hojaRedondear(hojaOriginal(d,"precio")*hojaOriginal(d,"cantidad"));
  for(var i=0;i<els.length;i++){
    var el=els[i], k=el.getAttribute("data-c"), cambiado, err;
    if(k==="subtotal"){
      cambiado=(hojaValor(d,"subtotal")!==subOrig);
      err=(errCant||errPrecio)?"x":"";
      if(el!==omitir) el.value=hojaValor(d,"subtotal");
    } else {
      cambiado=!!(ed&&ed[k]!==undefined);
      err=hojaErrorCampo(k,hojaCampo(d,k));
      if(el!==omitir){
        var v=String(hojaCampo(d,k));
        if(el.value!==v) el.value=v;
      }
    }
    el.classList.toggle("chg",cambiado);
    el.classList.toggle("bad",!!err);
  }
}

function hojaCambio(id,k,el){
  var d=hojaDet(id);
  if(!d) return;
  var tr=el.closest("tr");
  var val=el.value;
  if(k==="subtotal"){
    // Igual que en el formulario: editar el Subtotal recalcula el Precio (Subtotal ÷ Cantidad)
    var cant=Number(hojaCampo(d,"cantidad"))||0;
    var sub=Number(val);
    if(val!==""&&isFinite(sub)&&cant>0){
      hojaGuardarEdit(d,"precio",String(Number((sub/cant).toFixed(4))));
    }
  } else {
    hojaGuardarEdit(d,k,val);
  }
  if(tr) hojaRefrescarFila(tr,d,el);
  hojaActualizarBarra();
  hojaActualizarTotales();
}

// Teclado: Enter baja a la fila siguiente (Shift+Enter sube), Esc deshace la celda.
function hojaKey(ev,el){
  var tr=el.closest("tr");
  var k=el.getAttribute("data-c");
  if(ev.key==="Escape"){
    ev.preventDefault();
    var d=hojaDet(tr.getAttribute("data-id"));
    if(!d) return;
    var ed=hojaEdits[d.id];
    if(ed){
      if(k==="subtotal") delete ed.precio; else delete ed[k];
      if(!Object.keys(ed).length) delete hojaEdits[d.id];
    }
    el.value=(k==="subtotal")?hojaValor(d,"subtotal"):hojaCampo(d,k);
    hojaRefrescarFila(tr,d,null);
    hojaActualizarBarra();
    hojaActualizarTotales();
    return;
  }
  if(ev.key==="Enter"&&el.tagName==="INPUT"){
    ev.preventDefault();
    var sib=ev.shiftKey?tr.previousElementSibling:tr.nextElementSibling;
    var tgt=sib?sib.querySelector('[data-c="'+k+'"]'):null;
    if(tgt){
      tgt.focus();
      if(tgt.type==="text"||tgt.type==="number"){ try{ tgt.select(); }catch(e){} }
    } else {
      el.blur();
    }
  }
}

// ── Botones ────────────────────────────────────────────────────────────
// Arma la venta final = original + cambios pendientes
function hojaObjeto(d){
  var ed=hojaEdits[d.id]||{};
  var o=Object.assign({},d);
  if(ed.fecha!==undefined) o.fecha=ed.fecha;
  if(ed.producto!==undefined) o.producto=String(ed.producto).trim();
  if(ed.talla!==undefined) o.talla=ed.talla;
  if(ed.color!==undefined) o.color=ed.color;
  if(ed.cantidad!==undefined) o.cantidad=Number(ed.cantidad);
  if(ed.precio!==undefined) o.precio=Number(ed.precio);
  if(ed.canal!==undefined) o.canal=ed.canal;
  if(ed.estadoPago!==undefined) o.estadoPago=ed.estadoPago;
  return o;
}

function hojaGuardar(){
  if(hojaGuardando) return;
  var ids=Object.keys(hojaEdits).map(Number);
  if(!ids.length){ flashScanMsg("No hay cambios por guardar"); return; }
  if(!window.db){ alert("No hay conexión con la base de datos."); return; }
  if(navigator.onLine===false){
    alert("Sin conexión a internet: los cambios NO se guardaron. Reconecta e inténtalo de nuevo (siguen en pantalla).");
    return;
  }
  // Se valida TODO antes de escribir algo: o se guarda todo lo válido o nada.
  var errores=[];
  ids.forEach(function(id){
    var d=hojaDet(id);
    if(!d) return;
    var errs=hojaValidar(d);
    if(errs.length) errores.push("• "+(d.producto||"(sin producto)")+" ("+fechaCorta(d.fecha)+"): "+errs.join(", "));
  });
  if(errores.length){
    alert("Corrige estas filas antes de guardar:\n"+errores.slice(0,6).join("\n")+(errores.length>6?"\n…y "+(errores.length-6)+" más":""));
    return;
  }

  hojaGuardando=true;
  hojaActualizarBarra();
  var ok=0, fallos=[], cola=ids.slice();
  // Una por una (no en paralelo) para que las transacciones de stock no choquen entre sí
  function siguiente(){
    if(!cola.length) return Promise.resolve();
    var id=cola.shift();
    var d=hojaDet(id);
    if(!d){ delete hojaEdits[id]; return siguiente(); }
    return Promise.resolve().then(function(){
      return guardarVentaConStock(hojaObjeto(d));
    }).then(function(){
      delete hojaEdits[id];
      ok++;
    }).catch(function(err){
      console.error("Error al guardar venta desde la Hoja:",err);
      fallos.push("• "+(d.producto||id)+": "+(err&&err.message?err.message:err));
    }).then(siguiente);
  }
  siguiente().catch(function(e){ console.error(e); }).then(function(){
    hojaGuardando=false;
    renderVentas(true);
    if(window.renderProductosCur) window.renderProductosCur();
    if(window.updateNav) window.updateNav();
    if(ok) flashScanMsg("✓ "+ok+" venta"+(ok===1?"":"s")+" guardada"+(ok===1?"":"s"));
    if(fallos.length) alert("No se pudieron guardar "+fallos.length+" fila(s); siguen en pantalla con sus cambios:\n"+fallos.slice(0,6).join("\n"));
  });
}

function hojaDescartar(){
  var n=Object.keys(hojaEdits).length;
  if(!n) return;
  confirm2("¿Descartar los cambios sin guardar de "+n+" fila"+(n===1?"":"s")+"?").then(function(ok){
    if(!ok) return;
    hojaEdits={};
    renderVentas(true);
  });
}

function hojaAbrir(id){
  if(!hojaEdits[id]){ window.openForm("venta",id); return; }
  confirm2("Esta fila tiene cambios sin guardar. Si abres el formulario se descartarán. ¿Abrir de todos modos?").then(function(ok){
    if(!ok) return;
    delete hojaEdits[id];
    renderVentas(true);
    window.openForm("venta",id);
  });
}

// Eliminar desde la Hoja: usa exactamente la misma rutina que la Lista (delV):
// devuelve el stock al producto del catálogo y borra la venta en Firestore.
function hojaEliminar(id){
  if(hojaGuardando){ alert("Espera un momento: se están guardando cambios."); return; }
  var d=hojaDet(id);
  if(!d) return;
  var c=cById(d.clienteId);
  var msg='¿Eliminar la venta de "'+d.producto+'"'+(c?' ('+c.nombre+')':'')+'?';
  if(d.productoId&&pById(d.productoId)){
    var u=Number(d.cantidad)||0;
    msg+=' Se devolverán '+u+' unidad'+(u===1?'':'es')+' al stock.';
  }
  if(hojaEdits[d.id]) msg+=' Los cambios sin guardar de esta fila se perderán.';
  delV(d.id,msg);
}

// ── Interruptor Lista / Hoja ───────────────────────────────────────────
function actualizarToggleVentas(){
  var a=document.getElementById("vt-lista"), b=document.getElementById("vt-hoja");
  if(a){ a.classList.toggle("on",vistaVentas==="lista"); a.setAttribute("aria-pressed",vistaVentas==="lista"?"true":"false"); }
  if(b){ b.classList.toggle("on",vistaVentas==="hoja"); b.setAttribute("aria-pressed",vistaVentas==="hoja"?"true":"false"); }
}
function setVistaVentas(v){
  v=(v==="hoja")?"hoja":"lista";
  if(v===vistaVentas) return;
  var n=Object.keys(hojaEdits).length;
  function cambiar(){
    if(v==="lista") hojaEdits={};
    vistaVentas=v;
    try{ localStorage.setItem("jd_vista_ventas",v); }catch(e){}
    renderVentas(true);
  }
  if(v==="lista"&&n>0){
    confirm2("Tienes "+n+" fila"+(n===1?"":"s")+" con cambios sin guardar en la Hoja. Si cambias a Lista se descartarán. ¿Continuar?").then(function(ok){ if(ok) cambiar(); });
    return;
  }
  cambiar();
}

// Aviso del navegador si se intenta cerrar o recargar con cambios sin guardar
window.addEventListener("beforeunload",function(e){
  if(Object.keys(hojaEdits).length){ e.preventDefault(); e.returnValue=""; }
});


// ── Exposiciones globales (las originales + Estado de pago + vista Hoja) ──
window.fmVenta = fmVenta;
window.updSubV = updSubV;
window.simQR = simQR;
window.filterProdDrop = filterProdDrop;
window.selectProdVenta = selectProdVenta;
window.saveV = saveV;
window.guardarDetalleEnColeccion = guardarDetalleEnColeccion;
window.renderVentas = renderVentas;
window.delV = delV;
window.epBtnHTML = epBtnHTML;
window.epBadgeHTML = epBadgeHTML;
window.selectEstadoPagoBtn = selectEstadoPagoBtn;
window.toggleEstadoPago = toggleEstadoPago;
window.renderVentasLista = renderVentasLista;
window.renderVentasHoja = renderVentasHoja;
window.ventasFiltradas = ventasFiltradas;
window.guardarVentaConStock = guardarVentaConStock;
window.setVistaVentas = setVistaVentas;
window.hojaCambio = hojaCambio;
window.hojaOrdenar = hojaOrdenar;
window.hojaGuardar = hojaGuardar;
window.hojaDescartar = hojaDescartar;
window.hojaAbrir = hojaAbrir;
window.hojaEliminar = hojaEliminar;
window.hojaKey = hojaKey;
window.hojaFocusOut = hojaFocusOut;
