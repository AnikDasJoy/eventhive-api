import type { Request, Response } from "express";
import { pool } from "../../config/db.js";
import { sendResponse } from "../../utils/sendResponse.js";

//implement transactional ticket booking
export const bookTicket = async (req: Request, res: Response) => {
  const { event_id, tickets_booked } = req.body;
  if (
    !Number.isInteger(event_id) ||
    !Number.isInteger(tickets_booked) ||
    tickets_booked < 1
  ) {
    return sendResponse(
      res,
      400,
      false,
      "Validation failed",
      undefined,
      "Invalid booking data",
    );
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const event = await client.query(
      "SELECT * FROM events WHERE id=$1 FOR UPDATE",
      [event_id],
    );
    if (event.rowCount === 0) {
      await client.query("ROLLBACK");
      return sendResponse(
        res,
        404,
        false,
        "Event not found",
        undefined,
        "Event not found",
      );
    }

    const record = event.rows[0];
    if (record.organizer_id === req.user!.id) {
      await client.query("ROLLBACK");
      return sendResponse(
        res,
        403,
        false,
        "Forbidden",
        undefined,
        "Organizer cannot book their own event",
      );
    }
    if (new Date(record.date).getTime() <= Date.now()) {
      await client.query("ROLLBACK");
      return sendResponse(
        res,
        400,
        false,
        "Event has already passed",
        undefined,
        "Cannot book a past event",
      );
    }
    if (record.available_seats < tickets_booked) {
      await client.query("ROLLBACK");
      return sendResponse(
        res,
        400,
        false,
        "Not enough available seats",
        undefined,
        "Insufficient seats",
      );
    }

    // add booking retrieval and cancellation
    const totalPrice = Number(record.ticket_price) * tickets_booked;
    const booking = await client.query(
      `INSERT INTO bookings (user_id,event_id,booked_seats,ticket_price,status)
       VALUES ($1,$2,$3,$4,'confirmed')
       RETURNING id,event_id,user_id AS attendee_id,booked_seats AS tickets_booked,
                 ticket_price AS total_price,status,created_at,updated_at`,
      [req.user!.id, event_id, tickets_booked, totalPrice],
    );
    await client.query(
      "UPDATE events SET available_seats=available_seats-$1, updated_at=NOW() WHERE id=$2",
      [tickets_booked, event_id],
    );
    await client.query("COMMIT");
    return sendResponse(
      res,
      201,
      true,
      "Tickets booked successfully",
      booking.rows[0],
    );
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const getMyBookings = async (req: Request, res: Response) => {
  const result = await pool.query(
    `SELECT b.id,b.event_id,b.user_id AS attendee_id,b.booked_seats AS tickets_booked,
            b.ticket_price AS total_price,b.status,b.created_at,b.updated_at,
            e.title AS event_title,
     FROM bookings b JOIN events e ON e.id=b.event_id
     WHERE b.user_id=$1 ORDER BY b.created_at DESC`,
    [req.user!.id],
  );
  return sendResponse(
    res,
    200,
    true,
    "Bookings retrieved successfully",
    result.rows,
  );
};

export const cancelBooking = async (req: Request, res: Response) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const booking = await client.query(
      "SELECT * FROM bookings WHERE id=$1 FOR UPDATE",
      [req.params.booking_id],
    );
    if (booking.rowCount === 0) {
      await client.query("ROLLBACK");
      return sendResponse(
        res,
        404,
        false,
        "Booking not found",
        undefined,
        "Booking not found",
      );
    }

    const record = booking.rows[0];
    if (record.user_id !== req.user!.id) {
      await client.query("ROLLBACK");
      return sendResponse(
        res,
        403,
        false,
        "Forbidden",
        undefined,
        "Only the attendee can cancel this booking",
      );
    }
    if (record.status === "cancelled") {
      await client.query("ROLLBACK");
      return sendResponse(
        res,
        400,
        false,
        "Booking already cancelled",
        undefined,
        "Booking already cancelled",
      );
    }

    await client.query(
      "UPDATE bookings SET status='cancelled', updated_at=NOW() WHERE id=$1",
      [record.id],
    );
    await client.query(
      "UPDATE events SET available_seats=available_seats+$1, updated_at=NOW() WHERE id=$2",
      [record.booked_seats, record.event_id],
    );
    const updated = await client.query(
      `SELECT id,event_id,user_id AS attendee_id,booked_seats AS tickets_booked,
              ticket_price AS total_price,status,created_at,updated_at
       FROM bookings WHERE id=$1`,
      [record.id],
    );
    await client.query("COMMIT");
    return sendResponse(
      res,
      200,
      true,
      "Booking cancelled successfully",
      updated.rows[0],
    );
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
