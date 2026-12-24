# EventHive API

EventHive is a scalable Node.js, Express, TypeScript, and PostgreSQL backend for managing community events and ticket reservations.

**Live deployment:** https://eventhive-api-blush.vercel.app/

## Technology

- Node.js
- Express
- TypeScript
- PostgreSQL
- JSON Web Token (JWT)
- bcryptjs
- Vercel

## Database Tables

- users
- events
- bookings

## .env.example

PORT=5000
DATABASE_URL=postgresql://postgres:password@localhost:5432/event_booking
JWT_SECRET=replace_strong_secret
NODE_ENV=development

## Start the server

npm run dev
The API will run locally at `http://localhost:5000`.

## Build for production

npm run build
npm start

## Base URLs

- Local: `http://localhost:5000`
- Deployment: `https://eventhive-api-blush.vercel.app`

## API Endpoints

## 1. User Registration

**Endpoint:** `POST /api/v1/auth/signup`
**Access:** Public

## 2. User Login

**Endpoint:** `POST /api/v1/auth/login`
**Access:** Public

## 3. Create Event

**Endpoint:** `POST /api/v1/events`
**Access:** Organizer
**Header:**

## 4. Get All Events

**Endpoint:** `GET /api/v1/events`
**Access:** Public

## 5. Get Event by ID

**Endpoint:** `GET /api/v1/events/:event_id`
**Access:** Public
**Success response:** `200 OK`

## 6. Update Event

**Endpoint:** `PATCH /api/v1/events/:event_id`
**Access:** Protected; only the organizer who created the event
**Header:**
**Success response:** `200 OK`

## 7. Delete Event

**Endpoint:** `DELETE /api/v1/events/:event_id`
**Access:** Protected; only the organizer who created the event
**Header:**
**Rules:** An event cannot be deleted while it has confirmed bookings.

## 8. Book Event Tickets

**Endpoint:** `POST /api/v1/bookings`
**Access:** Protected; authenticated attendee or organizer. An organizer cannot book their own event.
**Header:**

## 9. Get My Bookings

**Endpoint:** `GET /api/v1/bookings`
**Access:** Protected; authenticated user
**Header:**
**Success response:** `200 OK`

## 10. Cancel Booking

**Endpoint:** `PATCH /api/v1/bookings/:booking_id/cancel`
**Access:** Protected; the attendee who owns the booking
**Header:**

## Production Deployment

The deployed API is available at:
https://eventhive-api-blush.vercel.app/

### interview video link:

### 1. JWT Authentication Flow: https://drive.google.com/file/d/1LSUU_O4v7x4-9QYutMOCZNfUVMLimowz/view?usp=sharing

### 2. Role-Based Authorization: https://drive.google.com/file/d/1aZ9uqPXu4zswRMS3WczfZXcKU77D1TSg/view?usp=sharing
