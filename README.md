# Cal.com MCP

Connect ADI agents and assistants to [Cal.com](https://cal.com/docs) through Cal.com's official remote Model Context Protocol (MCP) server. Check availability, inspect event types, list upcoming bookings, and schedule or reschedule meetings.

| kind | name | what it is |
| --- | --- | --- |
| mcp | `calcom` | Cal.com's official Streamable HTTP MCP server (`https://mcp.cal.com/mcp`) |

## What it does

- **Bookings** — List upcoming meetings, inspect attendee details, reschedule, or cancel.
- **Availability** — Check open time slots and scheduling rules.
- **Event types** — Inspect and manage your Cal.com booking links and event types.

## Install it

```sh
adi-mono marketplace install adi/calcom
```

This registers the `calcom` MCP server definition (`https://mcp.cal.com/mcp`, Streamable HTTP transport) in your ADI MCP store.

Attach it to any ADI agent in **Settings → Agents** or via CLI:

```sh
adi-mono agents save <your-agent> --mcp calcom
```

Verify the server definition:

```sh
adi-mono mcp show calcom
```

## Authentication

- **Transport**: Streamable HTTP (`https://mcp.cal.com/mcp`)
- **Auth**: OAuth 2.1 — sign in with your Cal.com account when prompted.

## Verify

Once connected and authenticated, try asking your agent:

> "Show my upcoming Cal.com bookings and available event types."

## Links

- Official MCP documentation: https://cal.com/docs
