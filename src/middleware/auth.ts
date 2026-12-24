import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { env } from "../config/env.js";
import { pool } from "../config/db.js";

type Role = "attendee" | "organizer";

//add role-based authentication middleware
export const auth =
  (...roles: Role[]) =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const header = req.headers.authorization;
      if (!header?.startsWith("Bearer ")) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized",
          error: "Missing or invalid token",
        });
      }

      const decoded = jwt.verify(header.slice(7), env.jwt_secret) as JwtPayload;
      const result = await pool.query(
        "SELECT id, name, email, role FROM users WHERE id = $1",
        [decoded.id],
      );
      if (result.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "User not found",
          error: "User not found",
        });
      }

      const user = result.rows[0];
      if (roles.length && !roles.includes(user.role)) {
        return res.status(403).json({
          success: false,
          message: "Forbidden",
          error: "caller is not an organizer",
        });
      }

      req.user = user;
      next();
    } catch {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
        error: "Invalid or expired token",
      });
    }
  };
