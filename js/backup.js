// backup.js — Respaldo completo de la base de datos (Firestore) · Sistema Jessday Style
// Archivo AISLADO: no modifica ni depende del interior de otros .js.
(function(){
  "use strict";

  // ⚙️ Ajusta aquí si algún nombre de colección en tu Firestore es distinto.
  // col  = nombre REAL de la colección en Firestore
  // glob = nombre de la variable global en memoria (para la verificación cruzada)
  var COLECCIONES = [
    { col:"detalles",    glob:"detalles",    label:"Ventas (detalles)" },
    { col:"compras",     glob:"compras",     label:"Compras" },
    { col:"gastos",      glob:"gastos",      label:"Costos Ind. + Gastos" },
    { col:"productos",   glob:"productos",   label:"Catálogo / Productos" },
    { col:"clientes",    glob:"clientes",    label:"Clientas" },
    { col:"proveedores", glob:"proveedores", label:"Proveedores" },
    { col:"ordenes",     glob:"ordenes",     label:"Órdenes" },
    { col:"envios",      glob:"envios",      label:"Envíos" }
  ];

  function pad(n){ return (n<10?"0":"")+n; }
  function stamp(){
    var d=new Date();
    return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())+"_"+
           pad(d.getHours())+"-"+pad(d.getMinutes())+"-"+pad(d.getSeconds());
  }

  function mapearDoc(doc){
    var o={ id: doc.id };
    var data=doc.data();
    for(var k in data){
      if(Object.prototype.hasOwnProperty.call(data,k)){ o[k]=data[k]; }
    }
    return o;
  }

  // Lectura paginada por cursor (evita el truncamiento silencioso de 10k docs).
  function leerColeccionCompleta(nombre){
    var ref=window.db.collection(nombre);
    var FP=(typeof firebase!=="undefined" && firebase.firestore && firebase.firestore.FieldPath)
           ? firebase.firestore.FieldPath : null;
    var all=[];
    if(!FP){
      // Fallback sin FieldPath: una sola lectura (suficiente para volúmenes < 10k).
      return ref.limit(10000).get().then(function(snap){
        snap.forEach(function(doc){ all.push(mapearDoc(doc)); });
        return all;
      });
    }
    var lastDoc=null;
    function step(){
      var q=ref.orderBy(FP.documentId()).limit(1000);
      if(lastDoc){ q=q.startAfter(lastDoc); }
      return q.get().then(function(snap){
        snap.forEach(function(doc){ all.push(mapearDoc(doc)); });
        if(snap.size<1000){ return all; }
        lastDoc=snap.docs[snap.docs.length-1];
        return step();
      });
    }
    return step();
  }

  function generarBackup(onProgreso){
    if(!window.db){
      return Promise.reject(new Error("window.db no está inicializado (sin conexión a Firestore)."));
    }
    var meta={
      sistema:"Jessday Style ERP/CRM",
      tipo:"respaldo-completo-de-base-de-datos",
      alcance:"Documentos de Firestore. NO incluye archivos de Firebase Storage (solo sus URLs).",
      fechaISO:new Date().toISOString(),
      fechaLocal:new Date().toLocaleString(),
      proyecto:(window.db.app && window.db.app.options && window.db.app.options.projectId) || "desconocido",
      integro:true,
      colecciones:{},
      advertencias:[],
      errores:[]
    };
    var payload={ _meta:meta };
    var i=0;
    function siguiente(){
      if(i>=COLECCIONES.length){ return Promise.resolve(payload); }
      var item=COLECCIONES[i];
      if(onProgreso){ onProgreso(i+1, COLECCIONES.length, item.label); }
      return leerColeccionCompleta(item.col).then(function(docs){
        payload[item.col]=docs;
        meta.colecciones[item.col]=docs.length;
        var mem=window[item.glob];
        if(Object.prototype.toString.call(mem)==="[object Array]" && mem.length!==docs.length){
          meta.advertencias.push(
            item.label+": Firestore reporta "+docs.length+" doc(s), la app en memoria "+mem.length+
            ". Puede ser datos aún no sincronizados o un nombre de colección distinto. Verifica en Firebase Console."
          );
        }
        i++;
        return siguiente();
      }).catch(function(err){
        meta.integro=false;
        meta.errores.push(item.label+" ("+item.col+"): "+(err && err.message ? err.message : String(err)));
        payload[item.col]=[];
        meta.colecciones[item.col]=0;
        i++;
        return siguiente();
      });
    }
    return siguiente();
  }

  function descargarBlob(texto, nombre, mime){
    var blob=new Blob([texto], { type: mime || "application/json;charset=utf-8" });
    var url=URL.createObjectURL(blob);
    var a=document.createElement("a");
    a.href=url; a.download=nombre;
    document.body.appendChild(a); a.click();
    setTimeout(function(){ document.body.removeChild(a); URL.revokeObjectURL(url); }, 1000);
  }

  function descargarBackupDB(){
    var btn=document.getElementById("btn-backup-db");
    function setTxt(t){ if(btn){ btn.textContent=t; } }
    if(!window.db){
      alert("No hay conexión con la base de datos. Espera a que el estado diga 'En línea · Sincronizado' e inténtalo de nuevo.");
      return;
    }
    if(btn){ btn.disabled=true; }
    setTxt("⏳ Generando… 0/"+COLECCIONES.length);
    generarBackup(function(cur,total,label){ setTxt("⏳ "+cur+"/"+total+" · "+label); })
      .then(function(payload){
        var json=JSON.stringify(payload, null, 2);
        var nombre="Jessday_Backup_"+stamp()+".json";
        descargarBlob(json, nombre);
        var m=payload._meta, totalDocs=0;
        COLECCIONES.forEach(function(c){ totalDocs += (payload[c.col]||[]).length; });
        var msg="✅ Respaldo "+(m.integro?"COMPLETO":"PARCIAL (revisa errores)")+".\n\n"+
                "Archivo: "+nombre+"\nDocumentos totales: "+totalDocs+"\n\n"+
                COLECCIONES.map(function(c){ return "• "+c.label+": "+(m.colecciones[c.col]||0); }).join("\n");
        if(m.errores.length){ msg+="\n\n⚠️ COLECCIONES CON ERROR:\n"+m.errores.join("\n"); }
        if(m.advertencias.length){ msg+="\n\nℹ️ Advertencias:\n"+m.advertencias.join("\n"); }
        msg+="\n\nNota: las imágenes de Firebase Storage no se incluyen (solo sus URLs).";
        alert(msg);
      })
      .catch(function(err){
        alert("❌ No se pudo generar el respaldo: "+(err && err.message ? err.message : String(err)));
      })
      .finally(function(){
        if(btn){ btn.disabled=false; setTxt("💾 Respaldo BD"); }
      });
  }

  // Inyecta el botón bajo "Actualizar todo" (ancla por texto, robusta al emoji/icono).
  function montarBotonBackup(){
    if(document.getElementById("btn-backup-db")){ return true; }
    var botones=document.querySelectorAll("button"), ancla=null;
    for(var i=0;i<botones.length;i++){
      var t=(botones[i].textContent||"").replace(/\s+/g," ").trim();
      if(t.indexOf("Actualizar todo")>=0){ ancla=botones[i]; break; }
    }
    var btn=document.createElement("button");
    btn.id="btn-backup-db"; btn.type="button";
    btn.title="Descargar un respaldo (.json) de todos los documentos de la base de datos";
    btn.textContent="💾 Respaldo BD";
    btn.style.cssText=
      "width:100%;margin-top:8px;display:flex;align-items:center;justify-content:center;gap:6px;"+
      "background:var(--cream,#FBF6EF);color:var(--dark,#2C2C2C);border:1px solid var(--line,#E5DED6);"+
      "border-radius:10px;padding:9px 12px;font-size:13px;font-weight:600;cursor:pointer;"+
      "font-family:inherit;transition:all .15s";
    btn.onclick=descargarBackupDB;
    btn.onmouseenter=function(){ btn.style.borderColor="#B8860B"; btn.style.color="#B8860B"; };
    btn.onmouseleave=function(){ btn.style.borderColor="var(--line,#E5DED6)"; btn.style.color="var(--dark,#2C2C2C)"; };
    if(ancla && ancla.parentNode){
      ancla.parentNode.insertBefore(btn, ancla.nextSibling);
    } else {
      var side=document.querySelector("aside")||document.querySelector("nav")||document.body;
      side.appendChild(btn);
    }
    return true;
  }

  // Reintento: el sidebar se pinta tras el login, así que esperamos a que exista el ancla.
  var intentos=0;
  var timer=setInterval(function(){
    intentos++;
    if(montarBotonBackup() || intentos>50){ clearInterval(timer); } // ~15s a 300ms
  }, 300);
  function boot(){ montarBotonBackup(); }
  if(document.readyState!=="loading"){ boot(); } else { document.addEventListener("DOMContentLoaded", boot); }

  window.descargarBackupDB=descargarBackupDB;
  window.montarBotonBackup=montarBotonBackup;
})();