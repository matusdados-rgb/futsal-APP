import express, { Request, Response } from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { db } from "./src/db/index.ts";
import { users, transactions } from "./src/db/schema.ts";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Basic API endpoints
  app.get("/api/health", (req: Request, res: Response) => {
    res.json({ status: "ok" });
  });

  app.get("/api/users", async (req: Request, res: Response) => {
    try {
      const allUsers = await db.select().from(users);
      res.json(allUsers);
    } catch (error: any) {
      console.error("Failed to fetch users:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/users", async (req: Request, res: Response) => {
    try {
      const newUser = req.body;
      const inserted = await db.insert(users).values(newUser).returning();
      res.json(inserted[0]);
    } catch (error: any) {
      console.error("Failed to insert user:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/users/:id", async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      const updatedUser = req.body;
      const { eq } = await import('drizzle-orm');
      const updated = await db.update(users).set(updatedUser).where(eq(users.id, id)).returning();
      res.json(updated[0] || null);
    } catch (error: any) {
      console.error("Failed to update user:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/users/:id", async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      const { eq } = await import('drizzle-orm');
      await db.delete(users).where(eq(users.id, id));
      res.json({ success: true });
    } catch (error: any) {
      console.error("Failed to delete user:", error);
      res.status(500).json({ error: error.message });
    }
  });


  app.get("/api/transactions", async (req: Request, res: Response) => {
    try {
      const { eq } = await import('drizzle-orm');
      const allTransactions = await db.select().from(transactions);
      res.json(allTransactions);
    } catch (error: any) {
      console.error("Failed to fetch transactions:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/transactions", async (req: Request, res: Response) => {
    try {
      const newTx = req.body;
      const inserted = await db.insert(transactions).values(newTx).returning();
      res.json(inserted[0]);
    } catch (error: any) {
      console.error("Failed to insert transaction:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/transactions/:id", async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      const updatedTx = req.body;
      const { eq } = await import('drizzle-orm');
      const updated = await db.update(transactions).set(updatedTx).where(eq(transactions.id, id)).returning();
      res.json(updated[0] || null);
    } catch (error: any) {
      console.error("Failed to update transaction:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/transactions/:id", async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      const { eq } = await import('drizzle-orm');
      await db.delete(transactions).where(eq(transactions.id, id));
      res.json({ success: true });
    } catch (error: any) {
      console.error("Failed to delete transaction:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/ocr-invoice", async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: "GEMINI_API_KEY is not configured" });
      }
      
      const { imageBase64 } = req.body;
      if (!imageBase64) {
        return res.status(400).json({ error: "Missing imageBase64 in request body" });
      }

      const { GoogleGenAI } = await import("@google/genai");
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            role: "user",
            parts: [
              { text: "Extract the invoice number (número de fatura/recibo) and the total value with VAT (valor total com IVA/impostos) from this image. Return a JSON object with 'invoiceNumber' (string) and 'totalValue' (string, format: '123.45'). If not found, return empty strings." },
              { inlineData: { data: imageBase64, mimeType: "image/jpeg" } }
            ]
          }
        ],
        config: {
            responseMimeType: "application/json",
        }
      });

      const text = response.text;
      let result = { invoiceNumber: "", totalValue: "" };
      try {
        result = JSON.parse(text);
      } catch (e) {
         console.error("Failed to parse Gemini JSON", text);
      }
      res.json(result);
    } catch (error: any) {
      console.error("Failed to perform OCR:", error);
      res.status(500).json({ error: error.message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
