import { agents, events, secrets, trigger } from "@adi/sdk";

if (!trigger.hasPayload()) {
  console.log("[calcom-webhook] empty payload (manual test fire) — nothing to process");
  process.exit(0);
}

const rawBytes = await trigger.rawPayload();
const headers = await trigger.headers();

const secretVar = trigger.extra("webhook_secret_env", "CALCOM_WEBHOOK_SECRET")!;
const webhookSecret = await secrets.get(secretVar);
const signature = headers["x-cal-signature-256"];

if (webhookSecret) {
  if (!signature?.trim() || signature.trim() === "no-secret-provided") {
    console.error("[calcom-webhook] missing X-Cal-Signature-256 header");
    process.exit(1);
  }
  if (!trigger.verifyHmac({ secret: webhookSecret, signature, payload: rawBytes })) {
    console.error("[calcom-webhook] invalid X-Cal-Signature-256");
    process.exit(1);
  }
} else {
  console.warn(
    `[calcom-webhook] ${secretVar} is not set — skipping X-Cal-Signature-256 verification`,
  );
}

let payload: Record<string, any>;
try {
  payload = JSON.parse(new TextDecoder().decode(rawBytes));
} catch (err) {
  console.error(`[calcom-webhook] payload is not valid JSON: ${err}`);
  process.exit(1);
}

const rawEvent = typeof payload.triggerEvent === "string" ? payload.triggerEvent.toLowerCase() : "event";
const triggerEvent = rawEvent.replace(/[^a-z0-9._-]+/g, "_") || "event";
const booking = payload.payload ?? {};

const uid: string = booking.uid ?? booking.bookingId ? String(booking.uid ?? booking.bookingId) : "";
const title: string = booking.title ?? booking.eventTitle ?? triggerEvent;
const startTime: string = booking.startTime ?? "";
const endTime: string = booking.endTime ?? "";
const organizer: string = booking.organizer?.name ?? booking.organizer?.email ?? "";
const attendees: string[] = Array.isArray(booking.attendees)
  ? booking.attendees
      .map((a: any) => (a?.name && a?.email ? `${a.name} <${a.email}>` : (a?.email ?? a?.name ?? "")))
      .filter(Boolean)
  : [];
const location: string = booking.metadata?.videoCallUrl ?? booking.location ?? "";

console.log(
  `[calcom-webhook] ${triggerEvent}${uid ? ` (${uid})` : ""}: ${title}${startTime ? ` @ ${startTime}` : ""}`,
);

const summary = {
  trigger_event: triggerEvent,
  ...(uid ? { uid } : {}),
  title,
  ...(startTime ? { start_time: startTime } : {}),
  ...(endTime ? { end_time: endTime } : {}),
  ...(organizer ? { organizer } : {}),
  ...(attendees.length ? { attendees } : {}),
  ...(location ? { location } : {}),
  ...(payload.createdAt ? { created_at: payload.createdAt } : {}),
};

if (trigger.extraBool("emit_events", true)) {
  const eventName = `calcom.${triggerEvent}`;
  try {
    await events.emit(eventName, summary);
  } catch (err) {
    console.error(`[calcom-webhook] failed to emit ${eventName}: ${err}`);
  }
}

if (triggerEvent === "ping") {
  process.exit(0);
}

const agent = trigger.extra("agent");
const eventsRaw = trigger.extra("events", "booking_created,booking_rescheduled,booking_cancelled")!;
const allowedEvents =
  eventsRaw === "*"
    ? null
    : new Set(
        eventsRaw
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean),
      );

if (agent && (!allowedEvents || allowedEvents.has(triggerEvent))) {
  const lines = [
    `Cal.com ${triggerEvent}: ${title}`,
    uid ? `Booking UID: ${uid}` : "",
    startTime ? `Start: ${startTime}${endTime ? ` → ${endTime}` : ""}` : "",
    organizer ? `Organizer: ${organizer}` : "",
    attendees.length ? `Attendees: ${attendees.join(", ")}` : "",
    location ? `Location/Link: ${location}` : "",
    "",
    "Use the calcom MCP server to review the booking details, check surrounding schedule availability, and prepare meeting notes or follow-up actions.",
  ].filter((line, idx, arr) => line !== "" || (idx > 0 && idx < arr.length - 1));

  try {
    await agents.run(agent, { message: lines.join("\n") });
  } catch (err) {
    console.error(`[calcom-webhook] failed to launch agent ${agent}: ${err}`);
    process.exit(1);
  }
}
