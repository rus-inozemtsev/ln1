-- Rows from the SQLite import hold arrays as JSON text ('["a"]'), later ones as Postgres literals ('{a}').
CREATE FUNCTION pg_temp.to_text_array(v text) RETURNS text[] LANGUAGE plpgsql AS $$
BEGIN
  IF v IS NULL THEN RETURN NULL; END IF;
  IF left(v, 1) = '[' THEN RETURN ARRAY(SELECT jsonb_array_elements_text(v::jsonb)); END IF;
  RETURN v::text[];
EXCEPTION WHEN others THEN
  RETURN string_to_array(v, ' ');
END $$;--> statement-breakpoint
CREATE FUNCTION pg_temp.to_jsonb(v text) RETURNS jsonb LANGUAGE plpgsql AS $$
BEGIN
  RETURN v::jsonb;
EXCEPTION WHEN others THEN
  RETURN NULL;
END $$;--> statement-breakpoint
ALTER TABLE "oauth_access_token" ALTER COLUMN "resources" SET DATA TYPE text[] USING pg_temp.to_text_array("resources");--> statement-breakpoint
ALTER TABLE "oauth_access_token" ALTER COLUMN "requested_user_info_claims" SET DATA TYPE text[] USING pg_temp.to_text_array("requested_user_info_claims");--> statement-breakpoint
ALTER TABLE "oauth_access_token" ALTER COLUMN "confirmation" SET DATA TYPE jsonb USING pg_temp.to_jsonb("confirmation");--> statement-breakpoint
ALTER TABLE "oauth_access_token" ALTER COLUMN "scopes" SET DATA TYPE text[] USING pg_temp.to_text_array("scopes");--> statement-breakpoint
ALTER TABLE "oauth_client_resource" ALTER COLUMN "metadata" SET DATA TYPE jsonb USING pg_temp.to_jsonb("metadata");--> statement-breakpoint
ALTER TABLE "oauth_client" ALTER COLUMN "scopes" SET DATA TYPE text[] USING pg_temp.to_text_array("scopes");--> statement-breakpoint
ALTER TABLE "oauth_client" ALTER COLUMN "client_credentials_scopes" SET DATA TYPE text[] USING pg_temp.to_text_array("client_credentials_scopes");--> statement-breakpoint
ALTER TABLE "oauth_client" ALTER COLUMN "contacts" SET DATA TYPE text[] USING pg_temp.to_text_array("contacts");--> statement-breakpoint
ALTER TABLE "oauth_client" ALTER COLUMN "redirect_uris" SET DATA TYPE text[] USING pg_temp.to_text_array("redirect_uris");--> statement-breakpoint
ALTER TABLE "oauth_client" ALTER COLUMN "post_logout_redirect_uris" SET DATA TYPE text[] USING pg_temp.to_text_array("post_logout_redirect_uris");--> statement-breakpoint
ALTER TABLE "oauth_client" ALTER COLUMN "grant_types" SET DATA TYPE text[] USING pg_temp.to_text_array("grant_types");--> statement-breakpoint
ALTER TABLE "oauth_client" ALTER COLUMN "response_types" SET DATA TYPE text[] USING pg_temp.to_text_array("response_types");--> statement-breakpoint
ALTER TABLE "oauth_client" ALTER COLUMN "metadata" SET DATA TYPE jsonb USING pg_temp.to_jsonb("metadata");--> statement-breakpoint
ALTER TABLE "oauth_consent" ALTER COLUMN "resources" SET DATA TYPE text[] USING pg_temp.to_text_array("resources");--> statement-breakpoint
ALTER TABLE "oauth_consent" ALTER COLUMN "requested_user_info_claims" SET DATA TYPE text[] USING pg_temp.to_text_array("requested_user_info_claims");--> statement-breakpoint
ALTER TABLE "oauth_consent" ALTER COLUMN "scopes" SET DATA TYPE text[] USING pg_temp.to_text_array("scopes");--> statement-breakpoint
ALTER TABLE "oauth_refresh_token" ALTER COLUMN "resources" SET DATA TYPE text[] USING pg_temp.to_text_array("resources");--> statement-breakpoint
ALTER TABLE "oauth_refresh_token" ALTER COLUMN "requested_user_info_claims" SET DATA TYPE text[] USING pg_temp.to_text_array("requested_user_info_claims");--> statement-breakpoint
ALTER TABLE "oauth_refresh_token" ALTER COLUMN "confirmation" SET DATA TYPE jsonb USING pg_temp.to_jsonb("confirmation");--> statement-breakpoint
ALTER TABLE "oauth_refresh_token" ALTER COLUMN "scopes" SET DATA TYPE text[] USING pg_temp.to_text_array("scopes");--> statement-breakpoint
ALTER TABLE "oauth_resource" ALTER COLUMN "allowed_scopes" SET DATA TYPE text[] USING pg_temp.to_text_array("allowed_scopes");--> statement-breakpoint
ALTER TABLE "oauth_resource" ALTER COLUMN "custom_claims" SET DATA TYPE jsonb USING pg_temp.to_jsonb("custom_claims");--> statement-breakpoint
ALTER TABLE "oauth_resource" ALTER COLUMN "metadata" SET DATA TYPE jsonb USING pg_temp.to_jsonb("metadata");