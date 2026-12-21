import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { pool } from "../config/db";
export const auth = (...roles) => async (req, res, next) => {
    try {
        const header = req.headers.authorization;
        if (!header?.startsWith("Bearer ")) {
            return res.status(401).json({ success: false, message: "Unauthorized", error: "Missing or invalid token" });
        }
        const decoded = jwt.verify(header.slice(7), env.jwt_secret);
        const result = await pool.query("SELECT id, name, email, role FROM users WHERE id = $1", [decoded.id]);
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: "User not found", error: "User not found" });
        }
        const user = result.rows[0];
        if (roles.length && !roles.includes(user.role)) {
            return res.status(403).json({ success: false, message: "Forbidden", error: "Insufficient role" });
        }
        req.user = user;
        next();
    }
    catch {
        return res.status(401).json({ success: false, message: "Unauthorized", error: "Invalid or expired token" });
    }
};
