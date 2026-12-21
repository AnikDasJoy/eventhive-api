import { Router } from "express";
import { login, register } from "./auth.controller";
export const authRoute = Router();
authRoute.post("/signup", register);
authRoute.post("/login", login);
