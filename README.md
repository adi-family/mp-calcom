# Cal.com

Connect ADI agents and assistants to [Cal.com](https://cal.com/docs) through Cal.com's official remote Model Context Protocol (MCP) server, and react automatically to Cal.com booking webhooks. Check availability, inspect event types, list upcoming bookings, and schedule or reschedule meetings.

| kind | name | what it is |
| --- | --- | --- |
| mcp | `calcom` | Cal.com's official Streamable HTTP MCP server (`https://mcp.cal.com/mcp`) |
| trigger | `calcom-webhook` | Webhook trigger (`POST /api/hooks/calcom-webhook`) that verifies `X-Cal-Signature-256` (HMAC-SHA256), emits `calcom.<trigger_event>` ADI events, and optionally launches an agent |

## What it does

- **Bookings** — List upcoming meetings, inspect attendee details, reschedule, or cancel.
- **Availability** — Check open time slots and scheduling rules.
- **Event types** — Inspect and manage your Cal.com booking links and event types.
- **Webhook automation** — Receive Cal.com webhooks (`BOOKING_CREATED`, `BOOKING_RESCHEDULED`, `BOOKING_CANCELLED`, `MEETING_ENDED`, etc.), verify `X-Cal-Signature-256`, emit `calcom.<trigger_event>` platform events, and optionally launch a meeting prep agent.

## Install it

```sh
adi-mono marketplace install adi/calcom
```

This registers:

1. The `calcom` MCP server definition (`https://mcp.cal.com/mcp`, Streamable HTTP transport) in your ADI MCP store.
2. The `calcom-webhook` webhook trigger (installed **disabled** by default).

Attach the MCP server to any ADI agent in **Settings → Agents** or via CLI:

```sh
adi-mono agents save <your-agent> --mcp calcom
```

Verify both elements:

```sh
adi-mono mcp show calcom
adi-mono triggers show calcom-webhook
```

## Configure the webhook trigger

1. **Register on ADI Relay and enable the trigger**:

```sh
adi-mono triggers save calcom-webhook --enabled true \
  --extra relay=public-eu \
  --extra agent=<your-agent>
```

2. **Create a webhook in Cal.com** — In Cal.com (**Settings → Developer → Webhooks → New**), paste your relay URL, select the event triggers (`Booking Created`, `Booking Rescheduled`, `Booking Cancelled`, etc.), and set a **Secret**.

3. **Store the secret in ADI** so `calcom-webhook` verifies `X-Cal-Signature-256`:

```sh
adi-mono secrets set CALCOM_WEBHOOK_SECRET "<your-calcom-webhook-secret>"
```

### Trigger settings (`[extra]`)

| key | default | description |
| --- | --- | --- |
| `webhook_secret_env` | `CALCOM_WEBHOOK_SECRET` | Name of the ADI secret holding your Cal.com webhook signing secret. |
| `agent` | `""` | Optional ADI agent id to launch when a matching webhook arrives. |
| `events` | `booking_created,booking_rescheduled,booking_cancelled` | Comma-separated lowercased `triggerEvent` names that launch `agent` (`*` matches all). |
| `emit_events` | `true` | Emit `calcom.<trigger_event>` events onto the ADI event bus. |

## Authentication (MCP)

- **Transport**: Streamable HTTP (`https://mcp.cal.com/mcp`)
- **Auth**: OAuth 2.1 — sign in with your Cal.com account when prompted.

## Verify

Once connected and authenticated, try asking your agent:

> "Show my upcoming Cal.com bookings and available event types."

## Links

- Official MCP documentation: https://cal.com/docs
- Cal.com Webhooks documentation: https://cal.com/docs/developing/guides/automation/webhooks
