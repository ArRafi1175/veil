# Security

The local bind defaults to loopback. LAN binding requires the phone flag. Uploads are raw bytes with size and decoded pixel caps, strict accepted formats, an upload timeout, per-client request limits, one processing slot and a bounded recent-client map. Each response is generated directly for its request. The host has a connection cap and disabled access logging. The API refuses mismatched browser origins and uses no-store responses. Static responses apply CSP and MIME sniffing protections.

This local prototype does not hard-kill an in-flight model computation or defend against an untrusted LAN client monopolising the single processing slot. A public deployment would need isolated workers, deadline enforcement, authentication and capacity controls.
