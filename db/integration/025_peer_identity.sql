-- Offline lab identity for tenant isolation tests. There is no outbound driver
-- for the peer and no hostname or tenant is provisioned by this migration.
ALTER TABLE external_sites
 DROP CONSTRAINT external_sites_source_shop_check,
 DROP CONSTRAINT external_sites_host_check,
 DROP CONSTRAINT external_sites_client_ref_check,
 ADD CONSTRAINT external_sites_fixture_binding CHECK (
   (source_shop='fashion-fixture' AND host='fashion-lab.localhost' AND client_ref='lab-session') OR
   (source_shop='fashion-peer' AND host='fashion-peer.localhost' AND client_ref='peer-session')
 );
