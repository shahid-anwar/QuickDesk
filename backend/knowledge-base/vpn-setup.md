# VPN Setup Guide

To connect to the company VPN, install the GlobalProtect client from the IT portal at portal.internal/downloads. Use your company email and network password to log in — this is the same password you use for your laptop, not your email password if they differ.

Once connected, you should see a green checkmark in the system tray icon. If the connection times out, the most common cause is an outdated client version. Versions before 4.2 have a known timeout bug when connecting from certain home routers. Update to the latest client from the IT portal and try again.

If you're still unable to connect after updating, check that your home router isn't blocking UDP port 4500, which GlobalProtect requires. Most consumer routers allow this by default, but some ISP-provided routers block it. Contact IT with your router model if you're unsure how to check this setting.

VPN sessions expire after 12 hours of inactivity and will need to be re-established. This is a security policy, not a bug.
