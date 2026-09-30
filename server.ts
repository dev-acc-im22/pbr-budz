import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cron from "node-cron";
import { publishingEngine } from "./server/publishingEngine";
import { getPublisher } from "./server/publishers/index";
import { handleGeminiAction } from "./server/geminiServer";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Default queue posting slots
  let queueSlots = [
    { id: "slot_morning", time: "09:00", label: "Morning Peak", days: [1, 2, 3, 4, 5] },
    { id: "slot_midday", time: "13:30", label: "Midday Buzz", days: [1, 2, 3, 4, 5] },
    { id: "slot_evening", time: "18:00", label: "Evening Catchup", days: [0, 1, 2, 3, 4, 5, 6] },
  ];

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Gemini AI Generation API (Server-side proxy)
  app.post("/api/gemini/execute", async (req, res) => {
    try {
      const { action, payload = {} } = req.body;
      if (!action) {
        return res.status(400).json({ success: false, error: "Action is required" });
      }
      const data = await handleGeminiAction(action, payload);
      res.json({ success: true, data });
    } catch (error: unknown) {
      console.error("Error in /api/gemini/execute:", error);
      const err = error as Error;
      res.status(500).json({ success: false, error: err.message || "Failed to execute Gemini action" });
    }
  });

  // Publishing Engine API
  app.get("/api/publish/status", (req, res) => {
    res.json(publishingEngine.getStatus());
  });

  app.post("/api/publish/now", async (req, res) => {
    try {
      const post = req.body;
      if (!post || !post.content) {
        return res.status(400).json({ success: false, error: "Post content is required" });
      }
      const result = await publishingEngine.dispatchPostNow(post);
      res.json(result);
    } catch (error: unknown) {
      console.error("Error in /api/publish/now:", error);
      const err = error as Error;
      res.status(500).json({ success: false, error: err.message || "Internal server error" });
    }
  });

  app.post("/api/publish/run-scheduled", async (req, res) => {
    try {
      const result = await publishingEngine.processScheduledQueue();
      res.json({ success: true, ...result });
    } catch (error: unknown) {
      console.error("Error in /api/publish/run-scheduled:", error);
      const err = error as Error;
      res.status(500).json({ success: false, error: err.message || "Internal server error" });
    }
  });

  app.get("/api/publish/credentials", (req, res) => {
    const platform = (req.query.platform as string) || "linkedin";
    res.json(publishingEngine.getCredentials(platform));
  });

  app.post("/api/publish/credentials", (req, res) => {
    try {
      const { platform = "linkedin", accessToken, authorUrn, isSandboxMode } = req.body;
      const updated = publishingEngine.setCredentials(platform, {
        accessToken,
        authorUrn,
        isSandboxMode,
      });
      res.json({ success: true, credentials: updated });
    } catch (error: unknown) {
      const err = error as Error;
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post("/api/publish/test-connection", async (req, res) => {
    try {
      const { platform = "linkedin", accessToken, authorUrn, isSandboxMode } = req.body;
      const publisher = getPublisher(platform);
      const creds = accessToken || authorUrn !== undefined ? { accessToken, authorUrn, isSandboxMode } : undefined;
      const result = await publisher.verifyCredentials(creds);
      res.json(result);
    } catch (error: unknown) {
      const err = error as Error;
      res.status(500).json({ valid: false, message: err.message });
    }
  });

  // Queue Slots Management
  app.get("/api/publish/queue-slots", (req, res) => {
    res.json({ slots: queueSlots });
  });

  app.post("/api/publish/queue-slots", (req, res) => {
    try {
      const { slots } = req.body;
      if (Array.isArray(slots)) {
        queueSlots = slots;
      }
      res.json({ success: true, slots: queueSlots });
    } catch (error: unknown) {
      const err = error as Error;
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Calculate next open queue slot
  app.get("/api/publish/next-slot", (req, res) => {
    try {
      const now = new Date();
      const currentDay = now.getDay();
      const currentHours = now.getHours();
      const currentMinutes = now.getMinutes();

      // Find first slot today that is in the future
      let nextDate: Date | null = null;
      for (const slot of queueSlots) {
        if (slot.days.includes(currentDay)) {
          const [sH, sM] = slot.time.split(":").map(Number);
          if (sH > currentHours || (sH === currentHours && sM > currentMinutes + 5)) {
            nextDate = new Date(now);
            nextDate.setHours(sH, sM, 0, 0);
            break;
          }
        }
      }

      // If no slot left today, find first slot in upcoming days
      if (!nextDate) {
        for (let d = 1; d <= 7; d++) {
          const checkDate = new Date(now);
          checkDate.setDate(now.getDate() + d);
          const targetDay = checkDate.getDay();
          const availableSlot = queueSlots.find((s) => s.days.includes(targetDay));
          if (availableSlot) {
            const [sH, sM] = availableSlot.time.split(":").map(Number);
            checkDate.setHours(sH, sM, 0, 0);
            nextDate = checkDate;
            break;
          }
        }
      }

      res.json({
        nextSlotTime: nextDate ? nextDate.toISOString() : new Date(Date.now() + 3600000).toISOString(),
        formatted: nextDate ? nextDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "In 1 hour",
      });
    } catch (error: unknown) {
      const err = error as Error;
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post("/api/publish/sync-posts", (req, res) => {
    try {
      const { posts = [] } = req.body;
      const result = publishingEngine.syncPosts(posts);
      res.json({ success: true, ...result });
    } catch (error: unknown) {
      const err = error as Error;
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Background Scheduler: runs every minute
  cron.schedule("* * * * *", async () => {
    console.log("[Scheduler] Evaluating pending social media posts...");
    try {
      const outcome = await publishingEngine.processScheduledQueue();
      if (outcome.processed > 0) {
        console.log(`[Scheduler] Processed ${outcome.processed} posts (${outcome.success} success, ${outcome.failed} failed)`);
      }
    } catch (error) {
      console.error("[Scheduler] Error running scheduled tasks:", error);
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
