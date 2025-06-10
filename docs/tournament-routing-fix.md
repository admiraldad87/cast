# Tournament Routing Fix Documentation

## Current Issue
**CRITICAL ROUTING CONFLICT**: The `/api/tournaments/my-tournaments` endpoint is being intercepted by the `/:id` route in `server/routes/tournament-routes.ts`. Despite multiple attempts to fix the route ordering and pattern matching, Express continues to process "my-tournaments" as a tournament ID parameter.

## Current Route Structure
Located in: `server/routes/tournament-routes.ts`

### Route Order (Current):
1. `/my-tournaments` - Get tournaments created by current user (SHOULD work first)
2. `/public` - Get public tournaments
3. `/:id` - Get individual tournament by ID (INTERCEPTING my-tournaments)

## Attempted Solutions
1. **Route Reordering**: Moved `/my-tournaments` before `/:id` route
2. **Regex Pattern**: Used `/:id(\\d+)` to only match numeric IDs
3. **Explicit Rejection**: Added explicit checks for "my-tournaments" in `:id` handler
4. **Mount Path Changes**: Separated tournament creator routes to different path
5. **Multiple Restarts**: Restarted workflow to ensure changes take effect

## Current Location
- **Main Tournament Routes**: `server/routes/tournament-routes.ts` mounted at `/api/tournaments`
- **Tournament Creator Routes**: `server/routes/tournament-creator-routes.ts` mounted at `/api/tournament-creator`
- **My-Tournaments Route**: Located at line 12 in `server/routes/tournament-routes.ts`

## Expected Behavior
- `GET /api/tournaments/my-tournaments` should return tournaments created by authenticated user
- Currently returns: `{"error":"Invalid tournament ID"}`

## Database Schema References
- **Main Table**: `tournaments` (defined in shared/schema.ts)
- **Related Tables**: `tournamentParticipants`, `tournamentPayments`
- **Query Joins**: LEFT JOIN with participants and payments for aggregate data

## Next Steps Required
1. Either implement a completely different routing strategy
2. Or move my-tournaments to a different base path entirely
3. Or fix the Express route processing order issue

## Code References
- Tournament routes: `server/routes/tournament-routes.ts`
- Route mounting: `server/routes.ts` line 9114
- Frontend page: `client/src/pages/my-tournaments.tsx`
- App routing: `client/src/App.tsx` line ~70

## Status: UNRESOLVED
The routing conflict persists after multiple comprehensive attempts to fix it. The my-tournaments endpoint remains inaccessible due to Express route processing behavior.