
const CORREO_TIENDA = "stephanyortizcantos68@gmail.com";

const CLAVE_CATALOGO = "sy_catalogo";
const CLAVE_CARRITO = "sy_carrito";
const CLAVE_COMBO = "sy_combo";

let productos = [];
let carrito = [];
let comboSeleccionado = null;
let categoriaActiva = "Todos";

// FORMATO DE PRECIOS
function dinero(valor) {
    return "$" + Number(valor).toFixed(2);
}

// ACCESO DE CLIENTES
function entrarCliente() {
    document.getElementById("bienvenida").classList.add("oculto");

    let correo = localStorage.getItem("sy_correo_cliente");

    if (!correo) {
        correo = prompt("Ingresa tu correo electrónico para registrarte:");

        if (correo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
            localStorage.setItem("sy_correo_cliente", correo);
        }
    }
}

// ACCESO ADMINISTRADOR
function mostrarAccesoAdmin() {
    document.getElementById("accesoAdmin").classList.remove("oculto");
}

function validarAdmin() {
    const codigo = document.getElementById("codigoAdmin").value;
    const codigoCorrecto = localStorage.getItem("sy_codigo_admin") || "12365";

    if (codigo === codigoCorrecto) {
        sessionStorage.setItem("sy_acceso_admin", "permitido");
        window.location.href = "../administrador/admin.html";
    } else {
        document.getElementById("errorCodigo").textContent =
            "El código no es correcto. Inténtalo nuevamente.";
    }
}

// CARGAR CATÁLOGO
async function cargarProductos() {
    const guardados = localStorage.getItem(CLAVE_CATALOGO);

    if (guardados) {
        productos = JSON.parse(guardados);
    } else {
        const respuesta = await fetch("../assets/productos/catalogo.json");
        productos = await respuesta.json();
        localStorage.setItem(CLAVE_CATALOGO, JSON.stringify(productos));
    }

    carrito = JSON.parse(localStorage.getItem(CLAVE_CARRITO) || "[]");
    comboSeleccionado = JSON.parse(localStorage.getItem(CLAVE_COMBO) || "null");

    mostrarCategorias();
    mostrarProductos();
    actualizarCarrito();
}

// CATEGORÍAS
function mostrarCategorias() {
    const categorias = [
        "Todos",
        ...new Set(productos.map(p => p.categoria))
    ];

    document.getElementById("categorias").innerHTML =
        categorias.map(categoria => `
            <button onclick="filtrarCategoria('${categoria}')">
                ${categoria}
            </button>
        `).join("");
}

function filtrarCategoria(categoria) {
    categoriaActiva = categoria;
    mostrarProductos();
}

// BENEFICIOS
function obtenerBeneficio(producto) {
    return producto.beneficio ||
        "Un detalle especial para complementar tu belleza.";
}

// MOSTRAR PRODUCTOS
function mostrarProductos() {
    const contenedor = document.getElementById("listaProductos");

    if (!contenedor) return;

    const busqueda = (
        document.getElementById("buscarProducto")?.value || ""
    ).toLowerCase();

    const filtrados = productos.filter(producto => {
        const coincideCategoria =
            categoriaActiva === "Todos" ||
            producto.categoria === categoriaActiva;

        const coincideNombre =
            producto.nombre.toLowerCase().includes(busqueda);

        return coincideCategoria && coincideNombre;
    });

    contenedor.innerHTML = filtrados.map(producto => {

        const agotado = Number(producto.stock) === 0;

        return `
            <article class="producto">

                ${agotado
                    ? '<span class="etiqueta-agotado">Agotado</span>'
                    : ''
                }

                ${
                    producto.imagen
                    ? `<img src="${producto.imagen}" alt="${producto.nombre}">`
                    : '<div class="collage-item">💄</div>'
                }

                <div class="producto-info">

                    <small>${producto.categoria}</small>

                    <h3>${producto.nombre}</h3>

                    <p>${obtenerBeneficio(producto)}</p>

                    <div class="precio">
                        ${dinero(producto.precio)}
                    </div>

                    <p class="codigo-producto">
                        CÓDIGO SY-${String(producto.id).padStart(3, "0")}
                    </p>

                    <button onclick="verProducto(${producto.id})">
                        Ver más
                    </button>

                    <button
                        onclick="agregarCarrito(${producto.id})"
                        ${agotado ? "disabled" : ""}
                    >
                        🛒 Añadir
                    </button>

                </div>
            </article>
        `;

    }).join("") || "<p>No encontramos productos.</p>";
}

// VER MÁS
function verProducto(id) {
    const producto = productos.find(p => p.id === id);

    alert(
        "PRODUCTO: " + producto.nombre +
        "\nCategoría: " + producto.categoria +
        "\nBeneficios: " + obtenerBeneficio(producto) +
        "\nPrecio: " + dinero(producto.precio) +
        "\nCódigo: SY-" + String(producto.id).padStart(3, "0")
    );
}

// SELECCIONAR COMBO
function seleccionarCombo(nombre, maximo, precio) {
    comboSeleccionado = {
        nombre,
        maximo,
        precio
    };

    carrito = [];

    guardarCarrito();

    localStorage.setItem(
        CLAVE_COMBO,
        JSON.stringify(comboSeleccionado)
    );

    document.getElementById("mensajeCombo").textContent =
        nombre === "Personal"
        ? "Has seleccionado tu lista personal. ¡Elige todos los productos que quieras!"
        : `Combo ${nombre} seleccionado. Puedes elegir hasta ${maximo} productos.`;

    actualizarCarrito();
}

// AGREGAR PRODUCTO
function agregarCarrito(id) {
    const producto = productos.find(p => p.id === id);

    if (!producto || Number(producto.stock) === 0) {
        alert("Este producto está agotado.");
        return;
    }

    if (!comboSeleccionado) {
        alert("Primero selecciona un combo o una lista personal.");
        return;
    }

    const cantidadActual = carrito.reduce(
        (total, item) => total + item.cantidad,
        0
    );

    if (cantidadActual >= comboSeleccionado.maximo) {
        alert(
            "¡Tu combo ya llegó a su límite! " +
            "Puedes cambiar a Personal para elegir más productos."
        );
        return;
    }

    const existente = carrito.find(item => item.id === id);

    if (existente) {
        existente.cantidad++;
    } else {
        carrito.push({
            id: producto.id,
            cantidad: 1
        });
    }

    guardarCarrito();
}

// CAMBIAR CANTIDAD
function cambiarCantidad(id, cambio) {
    const item = carrito.find(p => p.id === id);

    if (!item) return;

    if (cambio > 0) {
        const cantidadActual = carrito.reduce(
            (total, p) => total + p.cantidad,
            0
        );

        if (!comboSeleccionado ||
            cantidadActual >= comboSeleccionado.maximo) {
            alert("Has alcanzado el límite de tu combo.");
            return;
        }
    }

    item.cantidad += cambio;

    if (item.cantidad <= 0) {
        carrito = carrito.filter(p => p.id !== id);
    }

    guardarCarrito();
}

// GUARDAR CARRITO
function guardarCarrito() {
    localStorage.setItem(
        CLAVE_CARRITO,
        JSON.stringify(carrito)
    );

    actualizarCarrito();
}

// ACTUALIZAR CARRITO
function actualizarCarrito() {
    const contenedor = document.getElementById("productosCarrito");

    if (!contenedor) return;

    let total = 0;
    let cantidadTotal = 0;

    contenedor.innerHTML = "";

    if (carrito.length === 0) {
        contenedor.innerHTML =
            "<p>Tu lista está esperando por ti ✨</p>";
    }

    carrito.forEach(item => {
        const producto = productos.find(p => p.id === item.id);

        if (!producto) return;

        const subtotal = producto.precio * item.cantidad;

        total += subtotal;
        cantidadTotal += item.cantidad;

        contenedor.innerHTML += `
            <div class="item-carrito">

                <div>
                    <strong>${producto.nombre}</strong>
                    <p>${dinero(producto.precio)}</p>

                    <div class="cantidad">
                        <button onclick="cambiarCantidad(${item.id},-1)">−</button>

                        ${item.cantidad}

                        <button onclick="cambiarCantidad(${item.id},1)">+</button>
                    </div>
                </div>

                <strong>${dinero(subtotal)}</strong>

            </div>
        `;
    });

    const precioFinal =
        comboSeleccionado &&
        comboSeleccionado.nombre !== "Personal"
        ? comboSeleccionado.precio
        : total;

    document.getElementById("totalCarrito").textContent =
        dinero(precioFinal);

    document.getElementById("contadorCarrito").textContent =
        cantidadTotal;

    if (comboSeleccionado) {
        document.getElementById("mensajeCombo").textContent =
            `Lista ${comboSeleccionado.nombre}: ${cantidadTotal} productos seleccionados.`;
    }
}

// VACIAR CARRITO
function vaciarCarrito() {
    carrito = [];
    guardarCarrito();
}

// IR AL CARRITO
function irCarrito() {
    document.getElementById("carrito").scrollIntoView({
        behavior: "smooth"
    });
}

// ABRIR PEDIDO
function abrirPedido() {
    if (carrito.length === 0) {
        alert("Primero añade productos a tu lista.");
        return;
    }

    document.getElementById("modalPedido").classList.remove("oculto");
}

// CERRAR PEDIDO
function cerrarPedido() {
    document.getElementById("modalPedido").classList.add("oculto");
}

// ENVIAR PEDIDO POR CORREO
function enviarPedido(event) {
    event.preventDefault();

    if (!carrito.length) {
        alert("Tu carrito está vacío.");
        return;
    }

    const formulario = new FormData(event.target);

    let detalle = "";

    carrito.forEach(item => {
        const producto = productos.find(p => p.id === item.id);

        detalle +=
            producto.nombre +
            " | Precio: " + dinero(producto.precio) +
            " | Cantidad: " + item.cantidad +
            " | Subtotal: " +
            dinero(producto.precio * item.cantidad) +
            "\n";
    });

    const subtotal = carrito.reduce((total, item) => {
        const producto = productos.find(p => p.id === item.id);

        return total + producto.precio * item.cantidad;
    }, 0);

    const total =
        comboSeleccionado &&
        comboSeleccionado.nombre !== "Personal"
        ? comboSeleccionado.precio
        : subtotal;

    const asunto = encodeURIComponent(
        "Nuevo pedido STEP YANE BEAUTY"
    );

    const cuerpo = encodeURIComponent(`
FACTURA DE PEDIDO - STEP YANE BEAUTY

CLIENTE:
Nombre: ${formulario.get("nombre")}
Correo: ${formulario.get("correo")}
Teléfono: ${formulario.get("telefono")}

ENTREGA:
Sector: ${formulario.get("sector")}
Dirección: ${formulario.get("direccion")}

PAGO:
${formulario.get("pago")}

LISTA:
${comboSeleccionado?.nombre || "Personal"}

PRODUCTOS:
${detalle}

TOTAL: ${dinero(total)}

OBSERVACIONES:
${formulario.get("observaciones") || "Ninguna"}

Gracias por comprar en STEP YANE BEAUTY.
`);

    window.location.href =
        `mailto:${CORREO_TIENDA}?subject=${asunto}&body=${cuerpo}`;
}

// INICIAR
cargarProductos();
