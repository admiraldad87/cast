import { Router } from "express";
const router = Router();

router.get("/", async (req, res) => {
  try {
    res.json({ message: "Hello from test001 API" });
  } catch (error) {
    console.error("Error in test001 API:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});
export default router;
