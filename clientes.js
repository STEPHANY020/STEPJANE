
const CLAVE_CATALOGO = "sy_catalogo";
const CLAVE_CODIGO = "sy_codigo_admin";
const CLAVE_ADMINISTRADORES = "sy_administradores";

let catalogo = [];
let administradorActual = null;

// CARGAR CATÁLOGO
async function cargarCatalogoAdmin() {
    const guardado = localStorage.getItem(CLAVE_CATALOGO);

    if (guardado) {
        catalogo = JSON.parse(guardado);
    } else {
        const respuesta = await fetch("../assets/productos/catalogo.json");
        catalogo = await respuesta.json();
        localStorage.setItem(CLAVE_CATALOGO, JSON.stringify(catalogo));
    }
}

// VALIDAR ACCESO
function iniciarSesionAdmin(event) {
    event.preventDefault();

    if (sessionStorage.getItem("sy_acceso_admin") !== "permitido") {
        alert("Debes ingresar primero desde la pantalla de bienvenida.");
        window.location.href = "../cliente/index.html";
        return;
    }

    const nombre = document.getElementById("nombreAdmin").value.trim();
    const correo = document.getElementById("correoAdmin").value.trim().toLowerCase();

    let administradores = JSON.parse(
        localStorage.getItem(CLAVE_ADMINISTRADORES) || "[]"
    );

    const existe = administradores.some(a => a.correo === correo);

    if (!existe && administradores.length >= 2) {
        alert("Ya se registraron los dos administradores permitidos.");
        return;
    }

    if (!existe) {
        administradores.push({
            nombre,
            correo
        });

        localStorage.setItem(
            CLAVE_ADMINISTRADORES,
            JSON.stringify(administradores)
        );
    }

    administradorActual = {
        nombre,
        correo
    };

    sessionStorage.setItem(
        "sy_sesion_admin",
        JSON.stringify(administradorActual)
    );

    sessionStorage.removeItem("sy_acceso_admin");

    mostrarPanel();
}

// MOSTRAR PANEL
function mostrarPanel() {
    document.getElementById("loginAdmin").classList.add("oculto");
    document.getElementById("panelAdmin").classList.remove("oculto");

    mostrarCatalogoAdmin();
}

// CERRAR SESIÓN
function cerrarSesionAdmin() {
    sessionStorage.removeItem("sy_sesion_admin");
    sessionStorage.removeItem("sy_acceso_admin");

    window.location.href = "../cliente/index.html";
}

// GUARDAR CATÁLOGO
function guardarCatalogo() {
    localStorage.setItem(
        CLAVE_CATALOGO,
        JSON.stringify(catalogo)
    );

    mostrarCatalogoAdmin();
}

// MOSTRAR PRODUCTOS EN ADMINISTRACIÓN
function mostrarCatalogoAdmin() {
    const tabla = document.getElementById("tablaProductos");

    if (!tabla) return;

    const busqueda = (
        document.getElementById("buscarAdmin")?.value || ""
    ).toLowerCase();

    const filtrados = catalogo.filter(p =>
        p.nombre.toLowerCase().includes(busqueda)
    );

    tabla.innerHTML = `
        <table style="width:100%; background:white; border-collapse:collapse;">
            <thead>
                <tr>
                    <th>Producto</th>
                    <th>Precio</th>
                    <th>Categoría</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                </tr>
            </thead>

            <tbody>
                ${filtrados.map(p => `
                    <tr>
                        <td>${p.nombre}</td>
                        <td>$${Number(p.precio).toFixed(2)}</td>
                        <td>${p.categoria}</td>
                        <td>
                            ${Number(p.stock) === 0 ? "Agotado" : "Disponible"}
                        </td>
                        <td>
                            <button onclick="editarProducto(${p.id})">
                                Editar
                            </button>

                            <button onclick="cambiarStock(${p.id})">
                                ${Number(p.stock) === 0 ? "Activar" : "Agotar"}
                            </button>

                            <button onclick="eliminarProducto(${p.id})">
                                Borrar
                            </button>
                        </td>
                    </tr>
                `).join("")}
            </tbody>
        </table>
    `;

    document.getElementById("totalProductos").textContent =
        catalogo.length;

    document.getElementById("disponibles").textContent =
        catalogo.filter(p => Number(p.stock) !== 0).length;

    document.getElementById("agotados").textContent =
        catalogo.filter(p => Number(p.stock) === 0).length;
}

// AGREGAR PRODUCTO
function nuevoProducto() {
    document.getElementById("formProducto").reset();

    document.getElementById("productoId").value = "";

    document.getElementById("tituloFormulario").textContent =
        "Agregar nuevo producto";

    document.getElementById("modalProducto").classList.remove("oculto");
}

// EDITAR PRODUCTO
function editarProducto(id) {
    const producto = catalogo.find(p => p.id === id);

    if (!producto) return;

    document.getElementById("productoId").value = producto.id;
    document.getElementById("nombreProducto").value = producto.nombre;
    document.getElementById("precioProducto").value = producto.precio;
    document.getElementById("categoriaProducto").value = producto.categoria;
    document.getElementById("beneficioProducto").value =
        producto.beneficio || "";

    document.getElementById("stockProducto").value =
        producto.stock ?? 1;

    document.getElementById("tituloFormulario").textContent =
        "Editar producto";

    document.getElementById("modalProducto").classList.remove("oculto");
}

// GUARDAR PRODUCTO
async function guardarProducto(event) {
    event.preventDefault();

    const id = document.getElementById("productoId").value;

    const nombre = document.getElementById("nombreProducto").value.trim();
    const precio = Number(document.getElementById("precioProducto").value);
    const categoria = document.getElementById("categoriaProducto").value;
    const beneficio = document.getElementById("beneficioProducto").value;
    const stock = Number(document.getElementById("stockProducto").value);

    if (!nombre || precio < 0 || !Number.isFinite(precio)) {
        alert("Revisa el nombre y el precio del producto.");
        return;
    }

    const archivo = document.getElementById("imagenProducto").files[0];

    let imagen = "";

    if (id) {
        const anterior = catalogo.find(p => p.id === Number(id));
        imagen = anterior?.imagen || "";
    }

    // CONVERTIR IMAGEN A BASE64
    if (archivo) {
        if (archivo.size > 2 * 1024 * 1024) {
            alert("La imagen debe pesar menos de 2 MB.");
            return;
        }

        imagen = await new Promise((resolve, reject) => {
            const lector = new FileReader();

            lector.onload = () => resolve(lector.result);
            lector.onerror = reject;

            lector.readAsDataURL(archivo);
        });
    }

    const producto = {
        id: id
            ? Number(id)
            : Math.max(0, ...catalogo.map(p => p.id)) + 1,

        nombre,
        precio,
        categoria,
        beneficio,
        imagen,
        stock
    };

    if (id) {
        catalogo = catalogo.map(p =>
            p.id === Number(id) ? producto : p
        );
    } else {
        catalogo.push(producto);
    }

    guardarCatalogo();
    cerrarProducto();

    alert("Producto guardado correctamente ♡");
}

// CERRAR FORMULARIO
function cerrarProducto() {
    document.getElementById("modalProducto").classList.add("oculto");
}

// CAMBIAR DISPONIBILIDAD
function cambiarStock(id) {
    catalogo = catalogo.map(p => {
        if (p.id === id) {
            return {
                ...p,
                stock: Number(p.stock) === 0 ? 1 : 0
            };
        }

        return p;
    });

    guardarCatalogo();
}

// ELIMINAR PRODUCTO
function eliminarProducto(id) {
    if (!confirm("¿Seguro que deseas eliminar este producto?")) {
        return;
    }

    catalogo = catalogo.filter(p => p.id !== id);

    guardarCatalogo();
}

// ABRIR CAMBIO DE CÓDIGO
function abrirCambioCodigo() {
    document.getElementById("modalCodigo").classList.remove("oculto");
}

function cerrarCambioCodigo() {
    document.getElementById("modalCodigo").classList.add("oculto");
}

// CAMBIAR CÓDIGO PRIVADO
function cambiarCodigo(event) {
    event.preventDefault();

    const actual = document.getElementById("codigoActual").value;
    const nuevo = document.getElementById("nuevoCodigo").value;
    const confirmar = document.getElementById("confirmarCodigo").value;

    const codigoGuardado =
        localStorage.getItem(CLAVE_CODIGO) || "12365";

    if (actual !== codigoGuardado) {
        alert("El código actual es incorrecto.");
        return;
    }

    if (nuevo.length < 5) {
        alert("El nuevo código debe tener al menos 5 caracteres.");
        return;
    }

    if (nuevo !== confirmar) {
        alert("Los nuevos códigos no coinciden.");
        return;
    }

    localStorage.setItem(CLAVE_CODIGO, nuevo);

    event.target.reset();
    cerrarCambioCodigo();

    alert("¡Tu código privado ha sido actualizado!");
}

// EXPORTAR CATÁLOGO
function exportarCatalogo() {
    const archivo = new Blob(
        [JSON.stringify(catalogo, null, 2)],
        { type: "application/json" }
    );

    const enlace = document.createElement("a");

    enlace.href = URL.createObjectURL(archivo);
    enlace.download = "catalogo-step-yane.json";

    enlace.click();

    URL.revokeObjectURL(enlace.href);
}

// INICIAR PANEL
async function iniciarAdmin() {
    await cargarCatalogoAdmin();

    const sesion = sessionStorage.getItem("sy_sesion_admin");

    if (sesion) {
        administradorActual = JSON.parse(sesion);
        mostrarPanel();
        return;
    }

    if (sessionStorage.getItem("sy_acceso_admin") !== "permitido") {
        window.location.href = "../cliente/index.html";
    }
}

iniciarAdmin();
