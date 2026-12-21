import app from "./app";
import { env } from "./config/env";
import { initDB } from "./config/db";
initDB()
    .then(() => {
    app.listen(env.port, () => {
        console.log(`Server running on http://localhost:${env.port}`);
    });
})
    .catch((error) => {
    console.error("Database initialization failed:", error);
    process.exit(1);
});
