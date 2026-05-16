document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("chat-form");
  const input = document.getElementById("message-input");
  const messagesContainer = document.getElementById("chat-messages");
  const fileInput = document.getElementById("file-input");
  const fileNameDisplay = document.getElementById("file-name-display");

  let selectedFile = null;

  fileInput.addEventListener("change", (e) => {
    if (e.target.files.length > 0) {
      selectedFile = e.target.files[0];
      fileNameDisplay.textContent = `Documento adjunto: ${selectedFile.name}`;
      fileNameDisplay.style.display = "block";
      // Opcionalmente podemos hacer que el mensaje no sea obligatorio si hay un archivo
      input.removeAttribute("required");
    } else {
      selectedFile = null;
      fileNameDisplay.style.display = "none";
      input.setAttribute("required", "true");
    }
  });

  // Crea el indicador de "escribiendo..."
  const typingIndicator = document.createElement("div");
  typingIndicator.className = "typing-indicator";
  typingIndicator.innerHTML = `
        <div class="dot"></div>
        <div class="dot"></div>
        <div class="dot"></div>
    `;

  // Auto-scroll hacia abajo
  const scrollToBottom = () => {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  };

  const addMessage = (text, sender, isHtml = false) => {
    const messageDiv = document.createElement("div");
    messageDiv.className = `message ${sender}`;

    const contentDiv = document.createElement("div");
    contentDiv.className = "message-content";

    if (isHtml) {
      contentDiv.innerHTML = text;
    } else {
      contentDiv.textContent = text;
    }

    messageDiv.appendChild(contentDiv);

    // Insertamos el mensaje antes del indicador de escritura (si está)
    if (messagesContainer.contains(typingIndicator)) {
      messagesContainer.insertBefore(messageDiv, typingIndicator);
    } else {
      messagesContainer.appendChild(messageDiv);
    }

    scrollToBottom();
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const message = input.value.trim();
    if (!message && !selectedFile) return;

    // Convertir el archivo a base64 si hay uno seleccionado
    let filePayload = null;
    if (selectedFile) {
      try {
        const base64Data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result.split(",")[1]);
          reader.onerror = (error) => reject(error);
          reader.readAsDataURL(selectedFile);
        });

        filePayload = {
          data: base64Data,
          mimeType: selectedFile.type,
        };
      } catch (err) {
        console.error("Error leyendo el archivo:", err);
      }
    }

    // Limpiar el input y añadir el mensaje del usuario en la UI
    input.value = "";
    let userDisplayMsg = message;
    if (selectedFile) {
      userDisplayMsg += `<br><em>[📎 Archivo adjunto: ${selectedFile.name}]</em>`;
      // Resetear archivo
      fileInput.value = "";
      selectedFile = null;
      fileNameDisplay.style.display = "none";
      input.setAttribute("required", "true");
    }

    addMessage(userDisplayMsg, "user", true);

    // Mostrar indicador de "escribiendo..."
    messagesContainer.appendChild(typingIndicator);
    typingIndicator.classList.add("active");
    scrollToBottom();

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: message || "Analiza el documento adjunto.",
          file: filePayload,
        }),
      });

      const data = await response.json();

      // Ocultar indicador
      typingIndicator.classList.remove("active");
      if (messagesContainer.contains(typingIndicator)) {
        messagesContainer.removeChild(typingIndicator);
      }

      if (response.ok) {
        // Parsear Markdown a HTML
        const htmlText = marked.parse(data.reply);
        addMessage(htmlText, "bot", true);
      } else {
        addMessage(data.error || "Lo siento, ocurrió un error.", "bot");
      }
    } catch (error) {
      console.error("Error:", error);
      typingIndicator.classList.remove("active");
      if (messagesContainer.contains(typingIndicator)) {
        messagesContainer.removeChild(typingIndicator);
      }
      addMessage(
        "No se pudo conectar con el servidor, revisa tu conexión.",
        "bot",
      );
    }
  });
});
