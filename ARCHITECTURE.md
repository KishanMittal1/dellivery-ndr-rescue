# Dellivery NDR Rescue — Architecture

## 1. System Overview

Dellivery NDR Rescue is a Next.js-based operations platform designed to help delivery teams manage Non-Delivery Reports (NDRs), review customer conversations, and initiate shipment recovery workflows through a TMS Sandbox API.

The current implementation is a working prototype. It uses a rule-based conversation simulator and does not connect to live WhatsApp or a live LLM.

## 2. High-Level Architecture

```text
Operations Team
      |
      v
Next.js Frontend
      |
      +-------------------+
      |                   |
      v                   v
Operations APIs       Conversation APIs
      |                   |
      v                   v
TMS Sandbox API       Synthetic Demo Data
      |
      v
Shipment Data
      |
      +--> NDR Feed
      +--> Shipment Details
      +--> Timeline
      +--> Recovery Actions
```

## 3. Technology Stack

- Frontend: Next.js, React, TypeScript
- Backend: Next.js Route Handlers
- Integration: REST API
- External system: TMS Sandbox API
- Evaluation: Node.js evaluation script
- Deployment: Vercel
- Source control: GitHub

## 4. Main Application Modules

### Operations Dashboard
Displays TMS NDR totals, current-page reason breakdown, and shipment records.

### Conversations Workspace
Displays 300 synthetic demo conversation records across English, Hinglish, Hindi, and Tamil. Conversation details use synthetic messages.

### Rescue Assistant
Uses deterministic, rule-based responses for delivery-related customer scenarios, including reattempt requests, address issues, prepaid requests, opt-outs, and human handover.

### TMS Live Feed
Fetches paginated NDR records from the TMS Sandbox API.

### Shipment Details
Displays shipment information and available recovery workflows.

### Rescue Timeline
Displays shipment activity and recovery workflow status.

## 5. TMS Integration

The backend communicates with the TMS Sandbox API using server-side environment variables.

Implemented integration capabilities include:

- Paginated NDR retrieval.
- Shipment detail retrieval.
- Retry handling for temporary server errors and rate limits.
- Request timeouts.
- Idempotency keys on supported write operations.
- Pincode serviceability validation before address updates.
- Reattempt date, slot, and consent validation.
- Prepaid conversion.
- RTO workflow with consent validation.
- STOP opt-out workflow.

TMS credentials are not intended to be exposed to the browser.

## 6. Conversation Processing

The current conversation engine uses deterministic rules and scenario matching.

Supported outcomes include:

- Reattempt pending.
- Address update pending.
- Payment choice pending.
- Customer choice pending.
- RTO handover.
- Opt-out.
- Polite close.
- Off-topic redirection.
- No-promise handling.

The evaluation script compares predicted actions against 300 labeled sample conversations.

Evaluation result: 300/300 exact action agreement (100%) on the supplied labeled dataset. This is a rule-based dataset evaluation, not production AI accuracy.

## 7. Safety and Privacy

- Original customer conversation data is excluded from the public repository.
- Synthetic conversation records are used in the public demo.
- Shipment APIs avoid returning customer phone numbers and addresses.
- Conversation details use synthetic messages in the deployed demo.
- STOP requests trigger local messaging suppression and attempt TMS opt-out synchronization.
- Recovery actions include consent checks.
- The system does not promise refunds, discounts, or free delivery.

Production deployment requires verified customer consent, durable opt-out storage, authentication, and stronger authorization controls.

## 8. Data and Storage

Current data sources:

- TMS Sandbox API for shipment and NDR data.
- Synthetic in-code records for public conversation demonstrations.
- Local JSON storage for opt-out prototype functionality.
- JSON evaluation report under `reports/`.

Local JSON storage is not durable across serverless instances and is not suitable for production use.

## 9. Deployment

The application is deployed on Vercel and connected to the GitHub main branch.

Production environment variables:

- `TMS_BASE_URL`
- `TMS_API_KEY`

These values must be configured securely in Vercel. Never commit real credentials to GitHub.

## 10. Known Limitations and Future Improvements

- WhatsApp Business API integration.
- Live LLM-based multilingual conversation processing.
- Persistent database for conversations and opt-outs.
- Production authentication and role-based access control.
- Verified inbound customer consent.
- Durable job queue and scheduled NDR polling.
- Production monitoring, alerting, and operational metrics.
- Evaluation using real pilot outcomes.

## 11. Project Status

This project is a working NDR operations prototype with TMS Sandbox read integration, selected recovery workflows, synthetic multilingual conversation demonstrations, safety checks, and a 300-record rule-based evaluation harness.

It is not yet a production-ready WhatsApp automation platform.
