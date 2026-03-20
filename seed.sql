-- ============================================================
--  Office Leads CRM — Full Seed Data
--  Run this in: Supabase Dashboard → SQL Editor → New query
-- ============================================================

-- ── 0) Wipe existing seed data (safe re-run) ─────────────────
TRUNCATE follow_ups RESTART IDENTITY CASCADE;
TRUNCATE leads      RESTART IDENTITY CASCADE;
DELETE FROM lead_sources;
DELETE FROM lead_statuses;

-- ── 1) Lead Sources ──────────────────────────────────────────
INSERT INTO lead_sources (name, is_active) VALUES
  ('Website',        true),
  ('Referral',       true),
  ('Cold Call',      true),
  ('Social Media',   true),
  ('Email Campaign', true),
  ('Walk-In',        true),
  ('Trade Show',     true);

-- ── 2) Lead Statuses ─────────────────────────────────────────
INSERT INTO lead_statuses (name, color, sort_order, is_closed) VALUES
  ('New Lead',      '#3B82F6', 1, false),
  ('Contacted',     '#8B5CF6', 2, false),
  ('Qualified',     '#F59E0B', 3, false),
  ('Proposal Sent', '#F97316', 4, false),
  ('Negotiating',   '#EF4444', 5, false),
  ('Won',           '#10B981', 6, true),
  ('Lost',          '#6B7280', 7, true),
  ('On Hold',       '#64748B', 8, false);

-- ── 3) Leads (via CTE to resolve source/status IDs) ──────────
WITH
  src AS (SELECT id, name FROM lead_sources
          WHERE name IN ('Website','Referral','Cold Call','Social Media',
                         'Email Campaign','Walk-In','Trade Show')),
  st  AS (SELECT id, name FROM lead_statuses
          WHERE name IN ('New Lead','Contacted','Qualified','Proposal Sent',
                         'Negotiating','Won','Lost','On Hold')),
  inserted_leads AS (
    INSERT INTO leads
      (lead_code, full_name, company_name, mobile_number, email, notes,
       status_id, lead_source_id, created_at, updated_at, last_activity_at)
    VALUES
      -- LD-001  New Lead | Website | completed FU + upcoming
      ('LD-001','Rahul Mehta','TechSolutions Pvt Ltd','+91 98200 11001','rahul.mehta@techsol.in',
       'Interested in enterprise package. Asked for a demo call next week.',
       (SELECT id FROM st WHERE name='New Lead'),
       (SELECT id FROM src WHERE name='Website'),
       NOW() - INTERVAL '30 days', NOW() - INTERVAL '30 days', NOW() - INTERVAL '6 days'),

      -- LD-002  Contacted | Referral | overdue FU
      ('LD-002','Priya Sharma','Sharma Textiles','+91 99100 22002','priya@sharmatextiles.com',
       NULL,
       (SELECT id FROM st WHERE name='Contacted'),
       (SELECT id FROM src WHERE name='Referral'),
       NOW() - INTERVAL '55 days', NOW() - INTERVAL '40 days', NOW() - INTERVAL '40 days'),

      -- LD-003  Qualified | Cold Call | due today + upcoming FU
      ('LD-003','Ajay Kumar','Kumar & Sons Builders','+91 98700 33003','ajay.kumar@ksbuilders.com',
       'Needs bulk pricing for 3 projects. Very serious buyer.',
       (SELECT id FROM st WHERE name='Qualified'),
       (SELECT id FROM src WHERE name='Cold Call'),
       NOW() - INTERVAL '70 days', NOW() - INTERVAL '20 days', NOW() - INTERVAL '20 days'),

      -- LD-004  Proposal Sent | Social Media | overdue FU
      ('LD-004','Sneha Patel','Patel Pharma','+91 93000 44004','sneha.patel@patelpharma.in',
       'Sent proposal on 3rd March. Waiting for MD approval.',
       (SELECT id FROM st WHERE name='Proposal Sent'),
       (SELECT id FROM src WHERE name='Social Media'),
       NOW() - INTERVAL '90 days', NOW() - INTERVAL '17 days', NOW() - INTERVAL '17 days'),

      -- LD-005  Negotiating | Email Campaign | due today FU
      ('LD-005','Vikram Rao','RaoTech Systems','+91 97700 55005','vikram.rao@raotech.io',
       'Negotiating on payment terms. Wants 45-day credit.',
       (SELECT id FROM st WHERE name='Negotiating'),
       (SELECT id FROM src WHERE name='Email Campaign'),
       NOW() - INTERVAL '100 days', NOW() - INTERVAL '14 days', NOW() - INTERVAL '14 days'),

      -- LD-006  Won | Referral | all completed FUs (closed)
      ('LD-006','Deepa Nair','Nair Exports Ltd','+91 91800 66006','deepa@nairexports.com',
       'Closed deal worth Rs.12 lakhs. Excellent customer, potential for upsell.',
       (SELECT id FROM st WHERE name='Won'),
       (SELECT id FROM src WHERE name='Referral'),
       NOW() - INTERVAL '120 days', NOW() - INTERVAL '30 days', NOW() - INTERVAL '30 days'),

      -- LD-007  Lost | Walk-In | all completed FUs (closed)
      ('LD-007','Sanjay Gupta','Gupta Real Estate','+91 98400 77007', NULL,
       'Went with competitor due to pricing. Keep for future.',
       (SELECT id FROM st WHERE name='Lost'),
       (SELECT id FROM src WHERE name='Walk-In'),
       NOW() - INTERVAL '80 days', NOW() - INTERVAL '45 days', NOW() - INTERVAL '45 days'),

      -- LD-008  On Hold | Trade Show | overdue FU
      ('LD-008','Anita Joshi','Joshi Clothing Co','+91 96600 88008','anita.joshi@joshico.com',
       'On hold until April budget release. Very interested but delayed.',
       (SELECT id FROM st WHERE name='On Hold'),
       (SELECT id FROM src WHERE name='Trade Show'),
       NOW() - INTERVAL '60 days', NOW() - INTERVAL '30 days', NOW() - INTERVAL '30 days'),

      -- LD-009  Contacted | Cold Call | NO follow-ups at all
      ('LD-009','Ravi Kapoor', NULL,'+91 99500 99009','ravi.kapoor@gmail.com',
       NULL,
       (SELECT id FROM st WHERE name='Contacted'),
       (SELECT id FROM src WHERE name='Cold Call'),
       NOW() - INTERVAL '5 days', NOW() - INTERVAL '5 days', NOW() - INTERVAL '5 days'),

      -- LD-010  New Lead | Social Media | upcoming FU only
      ('LD-010','Meena Desai','Desai Motors','+91 98300 10010','meena@desaimotors.com',
       'Connected via Instagram ad. Interested in annual subscription.',
       (SELECT id FROM st WHERE name='New Lead'),
       (SELECT id FROM src WHERE name='Social Media'),
       NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days'),

      -- LD-011  Qualified | Website | due today FU
      ('LD-011','Arjun Singh','Singh Hospitality','+91 97200 11011','arjun@singhhotels.com',
       'Manages 4 hotel properties. Looking for multi-location plan.',
       (SELECT id FROM st WHERE name='Qualified'),
       (SELECT id FROM src WHERE name='Website'),
       NOW() - INTERVAL '45 days', NOW() - INTERVAL '10 days', NOW() - INTERVAL '10 days'),

      -- LD-012  Proposal Sent | Referral | overdue FU only (no prior completed)
      ('LD-012','Kavitha Reddy', NULL,'+91 90000 12012','kavitha.reddy@gmail.com',
       NULL,
       (SELECT id FROM st WHERE name='Proposal Sent'),
       (SELECT id FROM src WHERE name='Referral'),
       NOW() - INTERVAL '15 days', NOW() - INTERVAL '15 days', NOW() - INTERVAL '15 days'),

      -- LD-013  Won | Email Campaign | 3 completed FUs (closed)
      ('LD-013','Suresh Iyer','Iyer Engineering','+91 98100 13013','suresh.iyer@iyereng.com',
       'Second deal closed. Referred 2 more clients. Champion customer.',
       (SELECT id FROM st WHERE name='Won'),
       (SELECT id FROM src WHERE name='Email Campaign'),
       NOW() - INTERVAL '150 days', NOW() - INTERVAL '60 days', NOW() - INTERVAL '60 days'),

      -- LD-014  Negotiating | Walk-In | completed FU + upcoming
      ('LD-014','Fatima Khan','Khan Logistics','+91 96400 14014','fatima.khan@khanlogistics.in',
       'Final round of negotiation. Contract draft shared.',
       (SELECT id FROM st WHERE name='Negotiating'),
       (SELECT id FROM src WHERE name='Walk-In'),
       NOW() - INTERVAL '40 days', NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days')

    RETURNING id, lead_code
  )

-- ── 4) Follow-ups ─────────────────────────────────────────────
INSERT INTO follow_ups
  (lead_id, scheduled_at, status, remarks, completed_at, created_at)
SELECT l.id, f.scheduled_at, f.status, f.remarks, f.completed_at, f.created_at
FROM inserted_leads l
JOIN (VALUES

  -- LD-001: completed 14d ago + UPCOMING tomorrow
  ('LD-001', NOW() - INTERVAL '14 days' + TIME '11:00',  'Completed',
   'Initial discovery call. Client shared requirements document.',
   NOW() - INTERVAL '14 days' + TIME '11:30', NOW() - INTERVAL '20 days'),
  ('LD-001', NOW() + INTERVAL '1 day'   + TIME '10:00',  'Pending',
   'Demo presentation scheduled. Prepare slide deck.',
   NULL, NOW() - INTERVAL '6 days'),

  -- LD-002: completed 40d ago + OVERDUE 5d ago
  ('LD-002', NOW() - INTERVAL '40 days' + TIME '09:00',  'Completed',
   'Cold outreach call. Client showed interest in pricing.',
   NOW() - INTERVAL '40 days' + TIME '09:20', NOW() - INTERVAL '55 days'),
  ('LD-002', NOW() - INTERVAL '5 days'  + TIME '14:00',  'Pending',
   'Follow up on pricing sheet sent last week.',
   NULL, NOW() - INTERVAL '10 days'),

  -- LD-003: completed 20d ago + DUE TODAY 11am + UPCOMING 7d
  ('LD-003', NOW() - INTERVAL '20 days' + TIME '10:00',  'Completed',
   'Site visit done. Specifications confirmed for all 3 projects.',
   NOW() - INTERVAL '20 days' + TIME '11:00', NOW() - INTERVAL '25 days'),
  ('LD-003', CURRENT_DATE + TIME '11:00',                 'Pending',
   'Present bulk pricing proposal. Client meeting at 11am.',
   NULL, NOW() - INTERVAL '5 days'),
  ('LD-003', NOW() + INTERVAL '7 days'  + TIME '15:00',  'Pending',
   'Follow-up after proposal review. Confirm project scope.',
   NULL, NOW() - INTERVAL '5 days'),

  -- LD-004: completed 60d ago + completed 17d ago + OVERDUE 2d ago
  ('LD-004', NOW() - INTERVAL '60 days' + TIME '09:00',  'Completed',
   'First call. Product overview shared. Strong interest.',
   NOW() - INTERVAL '60 days' + TIME '09:45', NOW() - INTERVAL '70 days'),
  ('LD-004', NOW() - INTERVAL '17 days' + TIME '14:00',  'Completed',
   'Proposal sent via email. Walked through payment terms.',
   NOW() - INTERVAL '17 days' + TIME '15:00', NOW() - INTERVAL '20 days'),
  ('LD-004', NOW() - INTERVAL '2 days'  + TIME '10:00',  'Pending',
   'Chase MD for proposal decision. Critical follow-up.',
   NULL, NOW() - INTERVAL '10 days'),

  -- LD-005: completed 42d ago + completed 14d ago + DUE TODAY 2:30pm
  ('LD-005', NOW() - INTERVAL '42 days' + TIME '10:00',  'Completed',
   'Initial negotiation call. Client reviewed our offer in detail.',
   NOW() - INTERVAL '42 days' + TIME '10:40', NOW() - INTERVAL '50 days'),
  ('LD-005', NOW() - INTERVAL '14 days' + TIME '15:00',  'Completed',
   'Counter-offer reviewed. Revised pricing shared via email.',
   NOW() - INTERVAL '14 days' + TIME '15:30', NOW() - INTERVAL '20 days'),
  ('LD-005', CURRENT_DATE + TIME '14:30',                 'Pending',
   'Final negotiation call. Aim to close deal today.',
   NULL, NOW() - INTERVAL '5 days'),

  -- LD-006: 3 completed (Won — fully closed)
  ('LD-006', NOW() - INTERVAL '90 days' + TIME '09:00',  'Completed',
   'Discovery call. High potential client. Understood use-case well.',
   NOW() - INTERVAL '90 days' + TIME '09:30', NOW() - INTERVAL '95 days'),
  ('LD-006', NOW() - INTERVAL '60 days' + TIME '11:00',  'Completed',
   'Proposal sent and discussed. Client very responsive.',
   NOW() - INTERVAL '60 days' + TIME '11:45', NOW() - INTERVAL '65 days'),
  ('LD-006', NOW() - INTERVAL '30 days' + TIME '10:00',  'Completed',
   'Contract signed. Deal closed. Handover and onboarding initiated.',
   NOW() - INTERVAL '30 days' + TIME '10:30', NOW() - INTERVAL '35 days'),

  -- LD-007: 2 completed (Lost — closed)
  ('LD-007', NOW() - INTERVAL '70 days' + TIME '10:00',  'Completed',
   'Walk-in enquiry. Shared brochure and pricing options.',
   NOW() - INTERVAL '70 days' + TIME '11:00', NOW() - INTERVAL '75 days'),
  ('LD-007', NOW() - INTERVAL '45 days' + TIME '14:00',  'Completed',
   'Final call. Client chose competitor due to lower pricing.',
   NOW() - INTERVAL '45 days' + TIME '14:20', NOW() - INTERVAL '50 days'),

  -- LD-008: completed 30d ago + OVERDUE 7d ago (on hold)
  ('LD-008', NOW() - INTERVAL '30 days' + TIME '10:00',  'Completed',
   'Trade show meeting. Great interest shown. Budget delayed to April.',
   NOW() - INTERVAL '30 days' + TIME '10:45', NOW() - INTERVAL '35 days'),
  ('LD-008', NOW() - INTERVAL '7 days'  + TIME '11:00',  'Pending',
   'Check if budget approved. If yes, move forward with proposal.',
   NULL, NOW() - INTERVAL '20 days'),

  -- LD-009: (no follow-ups — intentionally empty)

  -- LD-010: UPCOMING 3 days from now
  ('LD-010', NOW() + INTERVAL '3 days'  + TIME '10:00',  'Pending',
   'First call. Understand requirements for annual subscription.',
   NULL, NOW() - INTERVAL '3 days'),

  -- LD-011: completed 30d ago + DUE TODAY 9:30am
  ('LD-011', NOW() - INTERVAL '30 days' + TIME '09:00',  'Completed',
   'Initial call done. Shared hospitality-sector case studies.',
   NOW() - INTERVAL '30 days' + TIME '09:30', NOW() - INTERVAL '35 days'),
  ('LD-011', CURRENT_DATE + TIME '09:30',                 'Pending',
   'Qualification call. Confirm all 4 hotel locations are in scope.',
   NULL, NOW() - INTERVAL '10 days'),

  -- LD-012: OVERDUE 3d ago (first and only FU)
  ('LD-012', NOW() - INTERVAL '3 days'  + TIME '15:00',  'Pending',
   'Referral follow-up call. Share pricing document and proposal draft.',
   NULL, NOW() - INTERVAL '15 days'),

  -- LD-013: 3 completed (Won — 2nd deal, fully closed)
  ('LD-013', NOW() - INTERVAL '120 days'+ TIME '10:00',  'Completed',
   'First contact. Excellent product fit. Very engaged prospect.',
   NOW() - INTERVAL '120 days'+ TIME '10:40', NOW() - INTERVAL '125 days'),
  ('LD-013', NOW() - INTERVAL '90 days' + TIME '14:00',  'Completed',
   'Second call. Proposal reviewed and accepted on call.',
   NOW() - INTERVAL '90 days' + TIME '15:00', NOW() - INTERVAL '95 days'),
  ('LD-013', NOW() - INTERVAL '60 days' + TIME '10:00',  'Completed',
   'Contract signed. 2nd deal closed. Client referred 2 new leads.',
   NOW() - INTERVAL '60 days' + TIME '10:30', NOW() - INTERVAL '65 days'),

  -- LD-014: completed 14d ago + UPCOMING 2d from now
  ('LD-014', NOW() - INTERVAL '14 days' + TIME '11:00',  'Completed',
   'Negotiation started. Contract draft shared for review.',
   NOW() - INTERVAL '14 days' + TIME '11:30', NOW() - INTERVAL '20 days'),
  ('LD-014', NOW() + INTERVAL '2 days'  + TIME '10:00',  'Pending',
   'Final negotiation session. Aim to close this week.',
   NULL, NOW() - INTERVAL '2 days')

) AS f(lead_code, scheduled_at, status, remarks, completed_at, created_at)
  ON l.lead_code = f.lead_code;
