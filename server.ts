import express from "express";
import path from "path";
import fs from "fs";
import multer from "multer";
import cors from "cors";
import { createServer as createViteServer } from "vite";
import { AppData } from "./src/types.js";

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Configure uploads folder
const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use("/uploads", express.static(uploadsDir));

// Configure data directory for persistent JSON database
const dataDir = path.join(process.cwd(), "data");
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}
const dbFilePath = path.join(dataDir, "db.json");

const initialData: AppData = {
  users: [
    {
      id: "u1",
      name: "Técnico Master",
      email: "admin@oficina.com",
      role: "ADMINISTRADOR",
      active: true,
    },
    {
      id: "u2",
      name: "Técnico de Bancada",
      email: "tecnico@oficina.com",
      role: "TÉCNICO",
      active: true,
    },
    {
      id: "u3",
      name: "Atendente Financeiro",
      email: "financeiro@oficina.com",
      role: "FINANCEIRO",
      active: true,
    },
  ],
  clients: [],
  vehicles: [],
  equipments: [],
  ordersOfService: [],
  quotes: [],
  stockItems: [],
  stockMovements: [],
  suppliers: [],
  purchases: [],
  receivables: [],
  payables: [],
  expenses: [],
  investments: [],
  auditLogs: [],
  settings: {
    name: "Metrix Auto",
    logoUrl: "/logo.png",
    cnpjCpf: "00.000.000/0001-00",
    address: "Av. da Eletrônica",
    number: "500",
    neighborhood: "Distrito Industrial",
    city: "São Paulo",
    state: "SP",
    zipCode: "01000-000",
    phone: "(11) 98888-7777",
    whatsapp: "(11) 98888-7777",
    email: "contato@metrixauto.com",
    warrantyTerms:
      "Garantia de 90 dias para peças e serviços prestados a partir da data de entrega, mediante apresentação deste comprovante. A garantia não cobre mau uso ou violação do lacre.",
    defaultNotes: "Orçamento válido por 10 dias. Obrigado pela preferência!",
  },
};

function readDatabase(): AppData {
  try {
    if (!fs.existsSync(dbFilePath)) {
      fs.writeFileSync(dbFilePath, JSON.stringify(initialData, null, 2), "utf-8");
      return initialData;
    }
    const content = fs.readFileSync(dbFilePath, "utf-8");
    return JSON.parse(content) as AppData;
  } catch (err) {
    console.error("Error reading database:", err);
    return initialData;
  }
}

function writeDatabase(data: AppData): boolean {
  try {
    fs.writeFileSync(dbFilePath, JSON.stringify(data, null, 2), "utf-8");
    return true;
  } catch (err) {
    console.error("Error writing database:", err);
    return false;
  }
}

// Multer storage configuration for uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname) || ".jpg";
    cb(null, `img-${uniqueSuffix}${ext}`);
  },
});
const upload = multer({ storage });

// API Routes
app.get("/api/health", (_req, res) => {
  res.json({ status: "online", timestamp: new Date().toISOString() });
});

// Get full app data
app.get("/api/data", (_req, res) => {
  const db = readDatabase();
  res.json(db);
});

// Update full app data
app.post("/api/data", (req, res) => {
  const newData = req.body as AppData;
  if (!newData || typeof newData !== "object") {
    return res.status(400).json({ error: "Dados inválidos" });
  }
  const success = writeDatabase(newData);
  if (success) {
    return res.json({ success: true, timestamp: new Date().toISOString() });
  } else {
    return res.status(500).json({ error: "Erro ao salvar no banco de dados" });
  }
});

// Upload image endpoint
app.post("/api/upload", upload.single("photo"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Nenhum arquivo enviado" });
  }
  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({ url: fileUrl });
});

// Backup export endpoint
app.get("/api/backup/export", (_req, res) => {
  const db = readDatabase();
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Content-Disposition", `attachment; filename=autoeletronica_backup_${Date.now()}.json`);
  res.send(JSON.stringify(db, null, 2));
});

// Backup restore endpoint
app.post("/api/backup/restore", (req, res) => {
  const restoredData = req.body as AppData;
  if (!restoredData || !Array.isArray(restoredData.clients)) {
    return res.status(400).json({ error: "Arquivo de backup inválido" });
  }
  const success = writeDatabase(restoredData);
  if (success) {
    res.json({ success: true, message: "Backup restaurado com sucesso!" });
  } else {
    res.status(500).json({ error: "Erro ao restaurar o backup" });
  }
});

async function startServer() {
  // Vite middleware in development mode
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AutoEletrônica Pro server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
