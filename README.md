Alcovia Offline-First Study App

This project is a full-stack implementation of two core features for the Alcovia learning platform:

Focus Sessions (offline-first productivity timer with rewards)
Syllabus Progress Tracking (tasks → chapters → subjects progress)
Multi-device sync with conflict handling
Event-based backend with idempotent processing
n8n automation for session success notifications

The main goal of this project is to ensure that the app works correctly even in unstable or offline conditions, and that multiple devices always converge to the same state without duplication of rewards or notifications.
What this project covers
1. Focus Sessions

Students can start a timed focus session (25–120 minutes).

A session can end in two ways:

Success → completes full duration
Fail → user gives up or leaves the app

On success:

Streak increases
Coins are awarded
Focus minutes are added to daily total

On failure:

No rewards are given
Failure reason is recorded (give_up or app_switch)

Everything works offline and syncs later when the device reconnects.

2. Syllabus Progress

Students track progress through:

Subject → Chapters → Tasks

Each task has a status:

Not Started
In Progress
Done

Progress is calculated automatically:

Chapter progress = completed tasks / total tasks
Subject progress = aggregated chapter progress

All updates work offline and sync across devices.

3. Multi-device Sync

The same account can be used on multiple devices.

Each device:

Stores actions locally first
Syncs changes when online

The system ensures:

No lost updates
No duplicate rewards
Same final state on all devices after sync
4. Automation (n8n)

When a focus session is successfully completed and confirmed by the server:

Backend triggers an n8n webhook
Workflow sends a notification (WhatsApp or mock endpoint)

Each session triggers the notification only once, even if events are replayed or synced from multiple devices.

Core idea of the system

Instead of syncing raw state, the app syncs events.

Each action (task update, session completion, etc.) is stored as an event with a unique ID.
The backend processes these events safely so that:

Replays are ignored
Duplicates are not processed
State is always derived consistently

Architecture
Client (Device A / Device B)
        |
        |  Local event queue (offline-first)
        v
   Sync Layer (client)
        |
        |  batched events
        v
Backend (Express API)
        |
        |  idempotent event processor
        v
Canonical Server State
        |
        |----------------------|
        |                      |
   Reward Engine        Task Processor
        |                      |
        v                      v
   Streak + Coins       Syllabus Progress
        |
        v
   n8n Webhook (for focus success events)
        |
        v
Notification Layer 

Client-side architecture

Each client (mobile/web) is completely independent and works even without internet.

Key components:
1. Storage Layer
Stores all actions locally before syncing
Persists:
unsynced events
last sync state
current UI state snapshot (for fast rendering)

This ensures the app continues working even if the network is unavailable for a long time.

2. Event System

Every user action generates an event:

Examples:

FOCUS_SESSION_STARTED
FOCUS_SESSION_SUCCESS
FOCUS_SESSION_FAILED
TASK_UPDATED

Each event includes:

eventId (UUID → ensures uniqueness)
deviceId
studentId
timestamp
payload

Events are immutable and never modified once created.

3. Sync Layer

When the device comes online:

Events are sent in batches to the server
Server acknowledges processed events
Only unprocessed events are retried

This prevents duplicate processing even if the same batch is sent multiple times.

Backend architecture (Express)

The backend acts as a deterministic event processor, not a state mutator.

1. Event Ingestion API

Receives batched events from multiple devices.

For each event:

Checks if eventId already exists
If yes → ignore (idempotency guarantee)
If no → process event
2. Event Processor

Depending on event type:

Focus Session Events
Validate session rules
Determine success/failure
Update:
streak
coins
daily focus total

Each sessionId is processed only once.

Task Events
Update task status
Increment version
Apply deterministic conflict resolution (version-based + tie-breaker)
3. Canonical State Store

The backend maintains the final truth:

student streak
coin balance
task progress
session history

This state is always derived from processed events.

Conflict Resolution Strategy

Since multiple devices can update the same data offline, conflicts are expected.

For tasks:
Each update increases a version
Higher version always wins
If version is equal → deviceId is used as tie-breaker

This ensures:

deterministic resolution
no dependency on device clock
same outcome across all devices
Idempotency Design

Idempotency is enforced at multiple layers:

1. Event level
eventId ensures duplicate events are ignored
2. Session level
sessionId ensures rewards are applied only once
3. Automation level (n8n)
same sessionId is used to prevent duplicate notifications
n8n Integration

When a focus session is successfully processed:

Backend emits webhook event to n8n
n8n workflow checks if session already handled
If not:
sends WhatsApp/mock notification
marks session as processed

This guarantees exactly-once notification delivery, even under retries or replayed syncs.

How to run?
1. Start the Backend Server

Open a terminal and run:

cd server
npx ts-node src/app.ts

Expected output:

Server running on port 5000
2. Start n8n

Open a second terminal and run:

npx n8n

Open:

http://localhost:5678

Ensure the workflow is active.

3. Start the Frontend

Open a third terminal and run:

cd client
npm start

Open:

http://localhost:8081
4. Test the Application
Focus Sessions
Navigate to Focus Screen.
Select a duration.
Start a session.
Complete or fail the session.
Verify events are stored locally.
Syllabus Progress
Navigate to Syllabus Screen.
Mark tasks as completed.
Verify progress updates instantly.
Offline Sync
Open Dev Panel.
Switch to Offline Mode.
Create focus sessions and task updates.
Switch back Online.
Click Sync Events.
Verify events sync successfully.
n8n Automation
Complete a focus session.
Sync events.
Verify a webhook execution appears in n8n.
Confirm notifications are triggered exactly once per session.
Demo Setup

Run the following simultaneously:

Backend Server → http://localhost:5000
Frontend App → http://localhost:8081
n8n Workflow → http://localhost:5678