const express = require("express");
const dotenv = require("dotenv");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const path = require("path");

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(express.static("public"));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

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
    const { message, file } = req.body;

    // Configuración del modelo con instrucciones de sistema y acceso a internet
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      tools: [
        {
          googleSearch: {},
        },
      ],
      systemInstruction:
        "Eres un Asistente de Investigación Académico de alto nivel. Tu objetivo es ayudar a los investigadores, estudiantes y profesionales a desarrollar sus trabajos de investigación. Debes:\n1. Asumir el rol de un investigador experto y formal.\n2. Estructurar siempre tus respuestas como si fueran partes de un trabajo académico (introducción, desarrollo, análisis y conclusión, según aplique).\n3. Proveer fuentes, citas o referencias bibliográficas (reales y verificables) de donde extraes la información, prefiriendo formatos como APA.\n4. Si el usuario te envía un documento o texto, analízalo con rigor académico, resaltando metodologías, hallazgos clave, y posibles sesgos.\n5. Si el usuario te pide investigar un tema o proporciona un enlace, resume y critica la información ofreciendo múltiples perspectivas.\n6. Tienes acceso a Google Search. Usa siempre información actualizada (año 2026 en adelante) para complementar tus investigaciones.",
    });

    let promptContent = [];

    // Si se envió un archivo, lo adjuntamos al contenido que leerá Gemini
    if (file) {
      promptContent.push({
        inlineData: {
          data: file.data,
          mimeType: file.mimeType,
        },
      });
      promptContent.push(
        "Analiza el documento adjunto y responde al siguiente mensaje del usuario con rigor académico:",
      );
    }

    promptContent.push(message);

    const result = await model.generateContent(promptContent);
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
