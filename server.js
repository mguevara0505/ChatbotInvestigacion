const express = require("express");
const dotenv = require("dotenv");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const path = require("path");

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(express.static("public"));
app.use(express.json());

// Inicializar el SDK de Gemini
let genAI;
if (process.env.GEMINI_API_KEY) {
  genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
}

app.post("/api/chat", async (req, res) => {
  if (!genAI) {
    return res
      .status(500)
      .json({ error: "Falta configurar la GEMINI_API_KEY en el archivo .env" });
  }

  try {
    const { message } = req.body;
    // Usamos el modelo 'gemini-2.5-flash'
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent(message);
    const response = await result.response;
    const text = response.text();
    res.json({ reply: text });
  } catch (error) {
    console.error("Error in Gemini API call:", error);
    res.status(500).json({ error: "Hubo un error al comunicarse con la IA." });
  }
});

// Ruta por defecto
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(port, () => {
  console.log(`Servidor iniciado y escuchando en http://localhost:${port}`);
  if (!process.env.GEMINI_API_KEY) {
    console.log(
      "⚠️ ADVERTENCIA: No se ha configurado GEMINI_API_KEY en el archivo .env",
    );
  }
});
