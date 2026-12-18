-- List endpoints filter events by status and region together (catalog + CMS).
CREATE INDEX "events_status_region_idx" ON "events" ("status", "region");