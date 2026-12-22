import { Router } from "express";
import { auth } from "../../middleware/auth.js";
import {
  bookTicket,
  cancelBooking,
  getMyBookings,
} from "./bookings.controller.js";

export const bookingRoute = Router();
bookingRoute.post("/", auth(), bookTicket);
bookingRoute.get("/", auth(), getMyBookings);
bookingRoute.patch("/:booking_id/cancel", auth(), cancelBooking);
