-- ============================================================
--  ProjectFlow — Demo Seed Data (for guest / recruiter viewing)
--  Paste this into: supabase.com -> your project -> SQL Editor -> Run
--
--  Safe to re-run: it deletes and recreates the 3 demo projects
--  (keys MBA / ECP / IAD) each time, so you never get duplicates.
--
--  Requires at least ONE user to exist in auth.users. If you see the
--  "No users found" error, first click "Continue as Guest" on the live
--  site once (that creates a user), then come back and run this.
-- ============================================================

do $$
declare
  uid   uuid;
  p_mba uuid;
  p_ecp uuid;
  p_iad uuid;
begin
  -- Use any existing account as the owner/reporter (guest can still see it,
  -- because your RLS lets any signed-in user view all rows).
  select id into uid from auth.users order by created_at asc limit 1;
  if uid is null then
    raise exception 'No users found in auth.users. Click "Continue as Guest" on the live site once to create a user, then re-run this script.';
  end if;

  -- Clean slate for the demo projects (issues & comments cascade-delete)
  delete from projects where key in ('MBA', 'ECP', 'IAD');

  -- ---------- Projects ----------
  insert into projects (name, key, description, owner_id)
    values ('Mobile Banking App', 'MBA',
      'iOS & Android app for retail banking — transfers, cards, and account management.', uid)
    returning id into p_mba;

  insert into projects (name, key, description, owner_id)
    values ('E-Commerce Platform', 'ECP',
      'Headless storefront with cart, checkout, and order tracking.', uid)
    returning id into p_ecp;

  insert into projects (name, key, description, owner_id)
    values ('Internal Analytics Dashboard', 'IAD',
      'Real-time KPIs and reporting for the operations team.', uid)
    returning id into p_iad;

  -- ---------- Issues: Mobile Banking App ----------
  insert into issues (project_id, title, description, type, status, priority, reporter_id, assignee_id, issue_number, created_at, updated_at) values
    (p_mba, 'App crashes on login when Face ID is enabled',
      'Users on iOS 17 report a crash on cold start when Face ID is on. Stack trace points to a nil keychain item read.',
      'bug', 'in_progress', 'critical', uid, uid, 1, now() - interval '9 days', now() - interval '1 day'),
    (p_mba, 'Add scheduled and recurring transfers',
      'Let users schedule one-time or recurring transfers with a date picker and a confirmation screen.',
      'feature', 'open', 'high', uid, null, 2, now() - interval '7 days', now() - interval '7 days'),
    (p_mba, 'Migrate transaction list to paginated API',
      'Current screen loads all transactions at once. Switch to cursor-based pagination to fix slow scroll on large accounts.',
      'task', 'review', 'medium', uid, uid, 3, now() - interval '5 days', now() - interval '2 days'),
    (p_mba, 'Available balance wrong after a pending transaction',
      'Available balance does not subtract pending debits until they settle, confusing users.',
      'bug', 'open', 'high', uid, null, 4, now() - interval '4 days', now() - interval '4 days'),
    (p_mba, 'Dark mode support across all screens',
      'Full dark theme with system-setting detection and a manual toggle in Settings.',
      'feature', 'done', 'medium', uid, uid, 5, now() - interval '20 days', now() - interval '11 days'),
    (p_mba, 'Update onboarding copy for the new card flow',
      'Reword the 3 onboarding steps to match the redesigned card-activation screens.',
      'task', 'open', 'low', uid, null, 6, now() - interval '2 days', now() - interval '2 days');

  -- ---------- Issues: E-Commerce Platform ----------
  insert into issues (project_id, title, description, type, status, priority, reporter_id, assignee_id, issue_number, created_at, updated_at) values
    (p_ecp, 'Checkout fails when a discount code is applied',
      'Applying certain percentage-based codes returns a 500 at the payment step. Blocks all discounted orders.',
      'bug', 'open', 'critical', uid, uid, 1, now() - interval '3 days', now() - interval '3 days'),
    (p_ecp, 'Guest checkout without account creation',
      'Allow purchases without signing up; capture email for the receipt and optional account creation after.',
      'feature', 'in_progress', 'high', uid, uid, 2, now() - interval '8 days', now() - interval '1 day'),
    (p_ecp, 'Lazy-load product images on listing pages',
      'Defer offscreen images to cut initial page weight and improve Largest Contentful Paint.',
      'task', 'done', 'medium', uid, uid, 3, now() - interval '15 days', now() - interval '10 days'),
    (p_ecp, 'Wishlist and save-for-later',
      'Let signed-in users save products to a wishlist and move items between cart and wishlist.',
      'feature', 'open', 'medium', uid, null, 4, now() - interval '6 days', now() - interval '6 days'),
    (p_ecp, 'Cart total not updating when quantity changes',
      'Increasing quantity in the cart drawer updates the line item but not the order total until refresh.',
      'bug', 'review', 'high', uid, uid, 5, now() - interval '5 days', now() - interval '1 day');

  -- ---------- Issues: Internal Analytics Dashboard ----------
  insert into issues (project_id, title, description, type, status, priority, reporter_id, assignee_id, issue_number, created_at, updated_at) values
    (p_iad, 'Add CSV export for all report tables',
      'A single "Export CSV" action on every report table that respects the current filters and date range.',
      'feature', 'open', 'high', uid, null, 1, now() - interval '6 days', now() - interval '6 days'),
    (p_iad, 'Timezone mismatch in Daily Active Users chart',
      'DAU buckets use UTC while the axis labels use local time, shifting the chart by several hours.',
      'bug', 'in_progress', 'medium', uid, uid, 2, now() - interval '4 days', now() - interval '1 day'),
    (p_iad, 'Cache expensive aggregation queries',
      'Add a short-TTL cache layer for the heaviest rollup queries to keep dashboard loads under 1s.',
      'task', 'done', 'high', uid, uid, 3, now() - interval '18 days', now() - interval '9 days'),
    (p_iad, 'Custom date-range picker for reports',
      'Replace the fixed 7/30/90-day options with a full custom range picker and preset shortcuts.',
      'feature', 'open', 'medium', uid, null, 4, now() - interval '3 days', now() - interval '3 days'),
    (p_iad, 'Tooltip overflows on narrow screens',
      'Chart tooltips get clipped at the viewport edge on screens under 400px wide.',
      'bug', 'open', 'low', uid, null, 5, now() - interval '2 days', now() - interval '2 days');

  -- ---------- A few comments (adds life to issue threads) ----------
  insert into comments (issue_id, user_id, content)
    select id, uid, 'Reproduced on iOS 17.4 — the keychain item is nil on the first launch right after an app update.'
    from issues where project_id = p_mba and issue_number = 1;
  insert into comments (issue_id, user_id, content)
    select id, uid, 'Adding a nil-check plus a one-time re-enrollment prompt. PR up for review shortly.'
    from issues where project_id = p_mba and issue_number = 1;
  insert into comments (issue_id, user_id, content)
    select id, uid, 'Traced it to the tax service rejecting a negative subtotal. Clamping to zero before the payment call.'
    from issues where project_id = p_ecp and issue_number = 1;
  insert into comments (issue_id, user_id, content)
    select id, uid, 'Let''s make sure the CSV honors the active filters, not just the visible page.'
    from issues where project_id = p_iad and issue_number = 1;

  raise notice 'Demo seed complete: 3 projects, 16 issues, 4 comments.';
end $$;
