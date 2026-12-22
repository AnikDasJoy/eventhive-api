import express, { type Application } from "express";
import cors from "cors";
import { authRoute } from "./modules/auth/auth.route.js";
import { eventRoute } from "./modules/events/events.route.js";
import { bookingRoute } from "./modules/bookings/bookings.route.js";
import { globalErrorHandler } from "./middleware/globalErrorHandler.js";

//API routes
const app: Application = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoute);

app.get("/", (_req, res) =>
  res.status(200).json({
    success: true,
    message: "Event & Ticket Booking Platform API",
  }),
);

app.use(globalErrorHandler);
export default app;
