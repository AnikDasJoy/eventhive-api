import type { Request, Response } from "express";
import { pool } from "../../config/db.js";
import { sendResponse } from "../../utils/sendResponse.js";

const eventSelect = `
  SELECT e.id, e.title, e.description, e.category, e.date, e.location,
         e.total_seats, e.available_seats, e.ticket_price AS price,
         e.organizer_id, e.created_at, e.updated_at,

  FROM events e
  JOIN users u ON u.id = e.organizer_id
`;

export const createEvent = async (req: Request, res: Response) => {
  const { title, description, category, date, location, total_seats, price } =
    req.body;
  if (
    !title ||
    !description ||
    !category ||
    !date ||
    !location ||
    !Number.isInteger(total_seats) ||
    total_seats < 1 ||
    typeof price !== "number" ||
    price < 0
  ) {
    return sendResponse(
      res,
      400,
      false,
      "Validation failed",
      undefined,
      "Invalid event data",
    );
  }

  const result = await pool.query(
    `INSERT INTO events (organizer_id,title,description,category,date,location,total_seats,available_seats,ticket_price)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$7,$8)
     RETURNING id,title,description,category,date,location,total_seats,available_seats,
               ticket_price AS price,organizer_id,created_at,updated_at`,
    [
      req.user!.id,
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
    ],
  );
  return sendResponse(
    res,
    201,
    true,
    "Event created successfully",
    result.rows[0],
  );
};

export const getEvents = async (req: Request, res: Response) => {
  const search = typeof req.query.search === "string" ? req.query.search : "";
  const category =
    typeof req.query.category === "string" ? req.query.category : "";
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 10));
  const values: unknown[] = [];
  const conditions: string[] = [];

  if (search) {
    values.push(`%${search}%`);
    conditions.push(
      `(e.title ILIKE $${values.length} OR e.description ILIKE $${values.length})`,
    );
  }
  if (category) {
    values.push(category);
    conditions.push(`e.category = $${values.length}`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const count = await pool.query(
    `SELECT COUNT(*)::int AS count FROM events e ${where}`,
    values,
  );
  values.push(limit, (page - 1) * limit);
  const result = await pool.query(
    `${eventSelect} ${where} ORDER BY e.created_at DESC LIMIT $${values.length - 1} OFFSET $${values.length}`,
    values,
  );
  return sendResponse(res, 200, true, "Events retrieved successfully", {
    events: result.rows,
    pagination: { page, limit, total: count.rows[0].count },
  });
};

export const getEvent = async (req: Request, res: Response) => {
  const result = await pool.query(`${eventSelect} WHERE e.id = $1`, [
    req.params.event_id,
  ]);
  if (result.rowCount === 0) {
    return sendResponse(
      res,
      404,
      false,
      "Event not found",
      undefined,
      "Event not found",
    );
  }
  return sendResponse(
    res,
    200,
    true,
    "Event retrieved successfully",
    result.rows[0],
  );
};

export const updateEvent = async (req: Request, res: Response) => {
  const columns: Record<string, string> = {
    title: "title",
    description: "description",
    category: "category",
    date: "date",
    location: "location",
    total_seats: "total_seats",
    price: "ticket_price",
  };
  const updates = Object.keys(columns).filter(
    (key) => req.body[key] !== undefined,
  );
  if (updates.length === 0) {
    return sendResponse(
      res,
      400,
      false,
      "Validation failed",
      undefined,
      "Empty request body",
    );
  }

  const eventResult = await pool.query(
    "SELECT * FROM events WHERE id = $1 FOR UPDATE",
    [req.params.event_id],
  );
  if (eventResult.rowCount === 0) {
    return sendResponse(
      res,
      404,
      false,
      "Event not found",
      undefined,
      "Event not found",
    );
  }
  const event = eventResult.rows[0];
  if (event.organizer_id !== req.user!.id) {
    return sendResponse(
      res,
      403,
      false,
      "Forbidden",
      undefined,
      "Only the organizer can update this event",
    );
  }

  if (req.body.total_seats !== undefined) {
    const total = Number(req.body.total_seats);
    if (!Number.isInteger(total) || total < 0) {
      return sendResponse(
        res,
        400,
        false,
        "Validation failed",
        undefined,
        "Invalid total_seats",
      );
    }
    const confirmed = await pool.query(
      "SELECT COALESCE(SUM(booked_seats),0)::int AS total FROM bookings WHERE event_id=$1 AND status='confirmed'",
      [event.id],
    );
    if (total < confirmed.rows[0].total) {
      return sendResponse(
        res,
        400,
        false,
        "Validation failed",
        undefined,
        "total_seats cannot be lower than already confirmed bookings",
      );
    }
  }

  const newTotal = updates.includes("total_seats")
    ? Number(req.body.total_seats)
    : Number(event.total_seats);
  const confirmed = await pool.query(
    "SELECT COALESCE(SUM(booked_seats),0)::int AS total FROM bookings WHERE event_id=$1 AND status='confirmed'",
    [event.id],
  );
  const values: unknown[] = [];
  const set = updates.map((key) => {
    values.push(req.body[key]);
    return `${columns[key]}=$${values.length}`;
  });
  values.push(newTotal - confirmed.rows[0].total, req.params.event_id);

  const result = await pool.query(
    `UPDATE events SET ${set.join(", ")},available_seats=$${values.length - 1},updated_at=NOW()
     WHERE id=$${values.length}
     RETURNING id,title,description,category,date,location,total_seats,available_seats,
               ticket_price AS price,organizer_id,created_at,updated_at`,
    values,
  );
  return sendResponse(
    res,
    200,
    true,
    "Event updated successfully",
    result.rows[0],
  );
};

export const deleteEvent = async (req: Request, res: Response) => {
  const event = await pool.query("SELECT * FROM events WHERE id=$1", [
    req.params.event_id,
  ]);
  if (event.rowCount === 0) {
    return sendResponse(
      res,
      404,
      false,
      "Event not found",
      undefined,
      "Event not found",
    );
  }
  if (event.rows[0].organizer_id !== req.user!.id) {
    return sendResponse(
      res,
      403,
      false,
      "Forbidden",
      undefined,
      "Only the organizer can delete this event",
    );
  }
  const bookings = await pool.query(
    "SELECT id FROM bookings WHERE event_id=$1 AND status='confirmed' LIMIT 1",
    [req.params.event_id],
  );
  if (bookings.rowCount) {
    return sendResponse(
      res,
      400,
      false,
      "Cannot delete event",
      undefined,
      "Event has confirmed bookings",
    );
  }
  await pool.query("DELETE FROM events WHERE id=$1", [req.params.event_id]);
  return sendResponse(res, 200, true, "Event deleted successfully");
};
