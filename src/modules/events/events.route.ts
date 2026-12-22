import { Router } from "express";
import { auth } from "../../middleware/auth.js";
import {
  createEvent,
  deleteEvent,
  getEvent,
  getEvents,
  updateEvent,
} from "./events.controller.js";

export const eventRoute = Router();
eventRoute.post("/", auth("organizer"), createEvent);
eventRoute.get("/", getEvents);
eventRoute.get("/:event_id", getEvent);
eventRoute.patch("/:event_id", auth("organizer"), updateEvent);
eventRoute.delete("/:event_id", auth("organizer"), deleteEvent);
