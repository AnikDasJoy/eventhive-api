import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { pool } from "../../config/db.js";
import { sendResponse } from "../../utils/sendResponse.js";

export const register = async (req: Request, res: Response) => {
  const { name, email, password } = req.body;
  const role = req.body.role ?? "attendee";
  if (!name || !email || !password || !["attendee", "organizer"].includes(role)) {
    return sendResponse(res, 400, false, "Validation failed", undefined, "Invalid request body");
  }

  const existing = await pool.query("SELECT id FROM users WHERE email = $1", [email]);
  if (existing.rowCount) {
    return sendResponse(res, 409, false, "Email already registered", undefined, "Email already exists");
  }

  const hashed = await bcrypt.hash(password, 10);
  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1,$2,$3,$4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashed, role],
  );
  return sendResponse(res, 201, true, "User registered successfully", result.rows[0]);
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return sendResponse(res, 400, false, "Validation failed", undefined, "Email and password are required");
  }

  const result = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return sendResponse(res, 401, false, "Invalid email or password", undefined, "Invalid credentials");
  }

  const token = jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    env.jwt_secret,
    { expiresIn: "7d" },
  );
  return sendResponse(res, 200, true, "Login successful", {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
};
