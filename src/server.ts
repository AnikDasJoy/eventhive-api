import app from "./app.js";
import { env } from "./config/env.js";
import { initDB } from "./config/db.js";

initDB()
  .then(() => {
    app.listen(env.port, () => {
      console.log(`Server running on http://localhost:${env.port}`);
    });
  })
  .catch((error: unknown) => {
    console.error("Database initialization failed:", error);
    process.exit(1);
  });
