# RaveMap HQ — conception V0.1
Private operations console, separate from the public consumer app. Static frontend code may be public; data must never be public. Use Supabase Auth and server-side authorization for each operation. Start with existing administrators; later separate owner, moderator, data operator, support and finance roles with least privilege. Require MFA before granting production access to confidential metrics. No service role key in browser.
## Departments
- Direction: roadmap and decision register.
- Product: releases, feedback, usage metrics.
- Marketing: acquisition channels and campaign attribution (not yet collected).
- Finance: approved budgets, expenses and revenue (not yet collected).
- Community: aggregated active participants and groups.
- Data: existing robot monitor, source quality, catalog coverage.
- Security: pending reports, suspensions, audit trail; link to moderation.
- Partnerships: organizer onboarding and verification.
- Design: design system, themes and accessibility reviews.
- Support: incident and feedback queues.
## First milestone
Authenticated admin-only aggregate snapshot via private security-definer function and public security-invoker wrapper with explicit authorization; no emails, precise positions or tokens. Verify unauthorized calls denied. Show unavailable for unmeasured metrics, distinguish snapshot from trends. Use existing robot admin controls rather than duplicate jobs. Add role partitioning and audit events before enabling write actions. No confidential budgets or real customer data in public GitHub.
