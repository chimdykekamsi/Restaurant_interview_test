# Restaurant Table Reservation API

A backend REST API for managing restaurant tables and reservations with strong guarantees around availability, time overlaps, and transactional consistency.

This project focuses on **correct business logic, concurrency safety, and clean architecture**, rather than UI or authentication concerns.

---

## 📌 Overview

This service allows restaurants to:

* Create restaurants with operating hours
* Manage tables and capacities
* Check table availability for a given time range
* Make table reservations with strict overlap prevention
* Handle waitlisting when tables are unavailable
* Process payments via a mocked Paystack flow
* Cancel reservations and reverse payments
* Trigger asynchronous side effects via an Outbox pattern

The system is designed to **prevent double bookings**, even under concurrent requests.

---

## 🛠 Tech Stack

* **Node.js** + **Express**
* **TypeScript**
* **PostgreSQL** (via Prisma ORM)
* **Redis** (short-lived caching for availability reads)
* **Prisma** for schema & transactions
* **Outbox Pattern** for async side effects
* **Mock Paystack integration**
* **Docker & Docker Compose**

---

## 🧱 Core Domain Models

* **Restaurant**
* **Table**
* **Reservation**
* **Transaction**
* **Waitlist**
* **Outbox**

---

## 🔑 Key Design Decisions

### 1. Time-range based reservations

Reservations are modeled as **time ranges** (`startTime`, `endTime`), not single timestamps.

Overlap detection uses the rule:

```

newStart < existingEnd
AND
newEnd > existingStart

````

This ensures accurate conflict detection.

---

### 2. Explicit table selection

Reservations are made against a **specific table (`tableId`)**, not auto-assigned.

If the table is unavailable for the requested time:

* The user is **added to a waitlist**
* No alternative table is silently assigned

---

### 3. Transactional consistency

All critical operations (reservation creation, payment creation, cancellation) are executed inside **database transactions**.

Redis is used **only as a read-through cache** and is never treated as a source of truth.

---

### 4. Outbox pattern for side effects

Non-critical operations (notifications, logging, payment confirmations) are handled asynchronously using a database-backed outbox.

This prevents side-effect failures from affecting core business logic.

---

## 🔄 Core Flows

### 🏪 Create Restaurant

* Validates input
* Persists restaurant
* Emits `RESTAURANT_CREATE` outbox event

---

### 🪑 Create Table

* Table belongs to a restaurant
* Table number is unique per restaurant
* No side effects triggered

---

### 🔍 Check Availability

* Filters tables by:

  * Restaurant
  * Capacity
  * No overlapping reservations
* Results cached in Redis for **60 seconds**
* Database remains the source of truth

---

### 📅 Make Reservation (Transactional)

1. Validate restaurant exists
2. Validate operating hours
3. Validate table belongs to restaurant
4. Validate table capacity
5. Check overlapping reservations **inside transaction**
6. If conflict:

   * Create waitlist entry
   * Emit `WAITLIST_CREATED` event
7. Else:

   * Create reservation (`PENDING`)
   * Create payment transaction
   * Generate mock Paystack reference
   * Emit `RESERVATION_CREATED` event

This flow **prevents double booking**, even under concurrency.

---

### 💳 Payment Confirmation (Mock Paystack Webhook)

* Webhook confirms payment using reference
* Transaction marked as `COMPLETED`
* Reservation updated to `CONFIRMED`
* Emits `PAYMENT_CONFIRMED` event

---

### ❌ Cancel Reservation

1. Mark reservation as `CANCELLED`
2. Emit `RESERVATION_CANCELLED` event
3. Notify waitlist asynchronously via outbox
4. Trigger mock fund reversal if payment was completed

---

### ⏳ Waitlist

* Created when a requested table is unavailable
* No automatic reassignment
* Users are notified (mocked) when tables become available

---

## 🔄 Outbox Processing

* Implemented using `FOR UPDATE SKIP LOCKED`
* Supports:

  * Safe concurrent workers
  * Retry on failure
  * At-least-once processing
* Runs on a fixed interval
* Side effects are logged/mocked for this exercise

---

## ⚠️ Limitations (Intentional)

To keep the scope focused, the following were intentionally omitted:

* Authentication & authorization
* Timezone handling (all times treated as UTC)
* Real payment provider integration
* Automatic waitlist reassignment
* Advanced retry backoff for outbox
* Role-based access control

These would be addressed in a production system.

---

## 🧪 Testing

Critical paths are prioritized for testing:

* Prevent overlapping reservations
* Reject capacity violations
* Reject reservations outside operating hours
* Waitlist behavior when table is unavailable

Tests are written using **Jest + Supertest** and run outside Docker.

---

## 🚀 Quick Start

### 1. Clone Repository & Switch to Master Branch

```bash
git clone https://github.com/chimdykekamsi/Restaurant_interview_test.git
cd Restaurant_interview_test
git checkout master
````

---

### 2. Create Environment File

Create a `.env` file in the project root:

```env
NODE_ENV=development
PORT=3000

DATABASE_URL=postgresql://postgres:postgres@postgres:5432/restaurant_db
REDIS_URL=redis://redis:6379
```

---

### 3. Start Application With Docker

```bash
docker compose up --build
```

This will start:

* API server
* PostgreSQL
* Redis

Prisma migrations are applied automatically on startup.

---

### 4. Start Outbox Worker (Separate Terminal)

```bash
npm run outbox
```

The outbox worker handles asynchronous side effects safely.

---

### 5. Run Tests (Outside Docker)

```bash
npm install
npm run test
```

---

## 🔮 Improvements for Production

* Exponential backoff & dead-letter handling for outbox
* Idempotent webhook handling
* Automatic waitlist reassignment
* Proper timezone support
* Authentication & permissions
* Dedicated background workers instead of interval polling