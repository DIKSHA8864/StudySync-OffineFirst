import { Router } from "express";
import axios from "axios";

const router = Router();

let events: any[] = [];
let processedIds = new Set<string>();

router.post("/", async (req, res) => {
    const incomingEvents = req.body.events;

    for (const event of incomingEvents) {

        // Idempotency check
        if (!processedIds.has(event.eventId)) {

            processedIds.add(event.eventId);

            events.push(event);

            // SESSION_SUCCESS → trigger n8n
            if (event.type === "SESSION_SUCCESS") {

                try {

                    await axios.post(
                        "http://localhost:5678/webhook/focus-success",
                        {
                            sessionId: event.eventId,
                            duration: event.payload.duration,
                            message:
                                "Focus session completed successfully"
                        }
                    );

                    console.log(
                        "n8n notification sent:",
                        event.eventId
                    );

                } catch (error) {

                    console.log(
                        "n8n webhook failed"
                    );
                }
            }
        }
    }

    res.json({
        success: true,
        serverEvents: events
    });
});

export default router;