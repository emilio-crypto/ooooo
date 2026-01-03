# Tasks Log

Task ID: T-0001
Title: Fix invalid ARIA attribute in page.tsx

Start log:
- Timestamp: 2026-01-04 03:02
- Plan: Change aria-pressed value to string "true"/"false" to satisfy linter.

End log:
- Timestamp: 2026-01-04 03:05
- Changed: Updated aria-pressed in app/page.tsx to use string "true"/"false".
- Tests: Verified with npm run lint (no errors).
- Status: DONE

Task ID: T-0002
Title: Add Host controls for participant media
Status: IN-PROGRESS

Start log:
- Timestamp: 2026-01-04 03:08
- Plan: 
  - Verify where ParticipantsPanel is used.
  - Create API route `app/api/room/mute` to handle remote muting via `RoomServiceClient`.
  - Update `ParticipantsPanel` to include controls for Mic and Video (using the API).
  - Determine "Host" status (will treat local user as host for demo or check metadata).
- Risks: 
  - Security: API endpoint checks? For demo, we might skip strict auth but check room existence.
  - "Speaker" control ambiguity. Will implement Mic and Video first.
