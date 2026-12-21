import express from "express";
import cors from "cors";
import { authRoute } from "./modules/auth/auth.route";
import { eventRoute } from "./modules/events/events.route";
import { bookingRoute } from "./modules/bookings/bookings.route";
import { globalErrorHandler } from "./middleware/globalErrorHandler";
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoute);
app.get("/", (_req, res) => res.status(200).json({
    success: true,
    message: "Event & Ticket Booking Platform API",
}));
app.use(globalErrorHandler);
export default app;
