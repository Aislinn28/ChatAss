// 1. Establecer la conexión de Socket.IO con el servidor
var socket = io.connect('http://localhost:4000');

// 2. Obtener referencias a los elementos del DOM
var persona = document.getElementById('persona'),
    appChat = document.getElementById('app-chat'),
    panelBienvenida = document.getElementById('panel-bienvenida'),
    usuario = document.getElementById('usuario'),
    mensaje = document.getElementById('output'),
    botonEnviar = document.getElementById('enviar'),
    escribiendoMensaje = document.getElementById('escribiendo-mensaje'),
    ventanaMensajes = document.getElementById('ventana-mensajes');

// ========== SISTEMA DE NOTIFICACIONES ==========

// Función para crear sonido de notificación estilo iPhone (Tri-tone)
function reproducirSonidoNotificacion() {
    try {
        var audioContext = new (window.AudioContext || window.webkitAudioContext)();
        var currentTime = audioContext.currentTime;
        
        // Función helper para crear cada nota
        function crearNota(frecuencia, inicio, duracion, volumen) {
            var oscillator = audioContext.createOscillator();
            var gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = frecuencia;
            oscillator.type = 'sine';
            
            // Envelope ADSR rápido para sonido tipo xilófono
            gainNode.gain.setValueAtTime(0, currentTime + inicio);
            gainNode.gain.linearRampToValueAtTime(volumen, currentTime + inicio + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.01, currentTime + inicio + duracion);
            
            oscillator.start(currentTime + inicio);
            oscillator.stop(currentTime + inicio + duracion);
        }
        
        // Melodía característica de iPhone (3 notas ascendentes)
        // Notas: C6, E6, G6 (Do-Mi-Sol en octava alta)
        crearNota(1046.50, 0, 0.15, 0.4);    // C6 (Do)
        crearNota(1318.51, 0.08, 0.15, 0.4); // E6 (Mi)
        crearNota(1567.98, 0.16, 0.25, 0.4); // G6 (Sol) - más largo
        
    } catch(error) {
        console.log('No se pudo reproducir el sonido:', error);
    }
}

// Función para solicitar permiso de notificaciones
function solicitarPermisoNotificaciones() {
    if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission();
    }
}

// Función para mostrar notificación del navegador
function mostrarNotificacion(nombreUsuario, mensajeTexto) {
    // Verificar si el usuario ya ingresó al chat
    if (panelBienvenida.style.display === "none") {
        // Reproducir sonido de notificación
        reproducirSonidoNotificacion();

        // Mostrar notificación del navegador (si tiene permiso)
        if ("Notification" in window && Notification.permission === "granted") {
            var notificacion = new Notification('💬 Nuevo mensaje de ' + nombreUsuario, {
                body: mensajeTexto,
                icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="%23667eea"/><text x="50" y="65" font-size="50" text-anchor="middle" fill="white">💬</text></svg>',
                tag: 'chat-message',
                requireInteraction: false
            });

            // Auto-cerrar después de 3 segundos
            setTimeout(function() {
                notificacion.close();
            }, 3000);
        }

        // Notificación visual en la página (si la pestaña no está activa)
        if (document.hidden) {
            var tituloOriginal = document.title;
            document.title = '💬 Nuevo mensaje!';
            
            setTimeout(function() {
                document.title = tituloOriginal;
            }, 3000);
        }
    }
}

// 3. Función para ingresar al chat
function ingresarAlChat(){
    if(persona.value.trim()){
        panelBienvenida.style.display = "none";
        appChat.style.display = "flex";
        
        var nombreDeUsuario = persona.value.trim();
        usuario.value = nombreDeUsuario;
        usuario.readOnly = true;
        
        mensaje.focus();
        
        // Solicitar permiso para notificaciones al ingresar
        solicitarPermisoNotificaciones();
    } else {
        alert('Por favor, ingresa tu nombre');
    }
}

// 4. Función para enviar mensaje
function enviarMensaje(){
    if(mensaje.value.trim()){
        socket.emit('chat', {
            mensaje: mensaje.value.trim(),
            usuario: usuario.value
        });
        mensaje.value = '';
    }
}

// 5. Evento click en botón Enviar
botonEnviar.addEventListener('click', function(){
    enviarMensaje();
});

// 6. Permitir enviar con Enter
mensaje.addEventListener('keypress', function(e){
    if(e.key === 'Enter'){
        enviarMensaje();
    }
});

// 7. Evento de escritura
mensaje.addEventListener('keyup', function(){
    socket.emit('typing', {
        nombre: usuario.value,
        texto: mensaje.value
    });
});

// ========== EVENTOS RECIBIDOS DEL SERVIDOR ==========

// 8. RECIBIR MENSAJES - CON NOTIFICACIONES
socket.on('chat', function(data){
    console.log('Mensaje recibido:', data);
    
    // Limpiar indicador de "escribiendo"
    escribiendoMensaje.innerHTML = '';
    
    // Agregar el mensaje a la ventana
    ventanaMensajes.innerHTML += '<p><strong>' + data.usuario + ':</strong> ' + data.mensaje + '</p>';
    
    // Auto-scroll al final
    ventanaMensajes.scrollTop = ventanaMensajes.scrollHeight;
    
    // MOSTRAR NOTIFICACIÓN CON SONIDO (solo si no es tu propio mensaje)
    if(data.usuario !== usuario.value){
        mostrarNotificacion(data.usuario, data.mensaje);
    }
});

// 9. Recibir notificación de "escribiendo"
socket.on('typing', function(data){
    if(data.texto && data.texto.trim()){
        escribiendoMensaje.innerHTML = '<p><em>' + data.nombre + '</em> está escribiendo un mensaje...</p>';
    } else {
        escribiendoMensaje.innerHTML = '';
    }
});

// 10. Eventos de conexión
socket.on('connect', function(){
    console.log('✅ Conectado al servidor con ID:', socket.id);
});

socket.on('disconnect', function(){
    ventanaMensajes.innerHTML += '<p style="color: #e53e3e; font-style: italic;">⚠️ Desconectado del servidor</p>';
});