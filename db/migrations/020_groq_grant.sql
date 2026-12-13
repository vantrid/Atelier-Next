-- Existing approvals have no binding. They must not authorize real network requests.
ALTER TABLE ai_groq_control ADD COLUMN grant_key_digest text CHECK(length(grant_key_digest)=64);
