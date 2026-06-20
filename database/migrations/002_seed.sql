-- ============================================================
-- Joti — Seed Data: Exams, Subjects, Topics
-- Run AFTER 001_schema.sql
-- ============================================================

-- ─── BADGES ───────────────────────────────────────────────────────────────────

INSERT INTO badges (slug, name, description, icon) VALUES
  ('first_flame',    'First Flame',     'Complete your very first study session',           '🔥'),
  ('week_warrior',   'Week Warrior',    'Clear 7 consecutive days',                         '⚔️'),
  ('month_master',   'Month Master',    'Maintain a 30-day streak',                         '👑'),
  ('century',        'Century',         'Log 100 hours of total study time',                '💯'),
  ('plan_started',   'Journey Begins',  'Create your first study plan',                     '🗺️'),
  ('plan_halfway',   'Halfway There',   'Complete 50% of your study plan',                  '🌗'),
  ('plan_complete',  'Plan Conquered',  'Complete your entire study plan',                  '✅'),
  ('mock_debut',     'Mock Debut',      'Log your first mock test',                         '📝'),
  ('mock_50pct',     'Half-century',    'Score 50%+ on a mock test',                        '🎯'),
  ('journal_7days',  'Reflection',      'Write journal entries for 7 different days',       '📓'),
  ('adept_rank',     'Adept',           'Reach Adept rank',                                 '🟢'),
  ('warrior_rank',   'Warrior',         'Reach Warrior rank',                               '🟡'),
  ('master_rank',    'Master',          'Reach Master rank',                                '🟣')
ON CONFLICT (slug) DO NOTHING;


-- ─────────────────────────────────────────────────────────────────────────────
-- UPSC EPFO (EO/AO) — Enforcement Officer / Accounts Officer
-- ─────────────────────────────────────────────────────────────────────────────

WITH exam AS (
  INSERT INTO exams (name, category, stage,
    notification_date, application_start, application_end,
    admit_card_date, exam_date, result_date)
  VALUES (
    'UPSC EPFO EO/AO', 'UPSC', 'single',
    '2025-07-01', '2025-07-15', '2025-08-05',
    '2025-10-15', '2025-11-05', '2026-02-01'
  )
  ON CONFLICT DO NOTHING
  RETURNING id
),

-- General English
s1 AS (
  INSERT INTO subjects (exam_id, name, weightage, display_order)
  SELECT id, 'General English', 3, 1 FROM exam
  RETURNING id
),
-- Indian Freedom Struggle
s2 AS (
  INSERT INTO subjects (exam_id, name, weightage, display_order)
  SELECT id, 'Indian Freedom Struggle', 4, 2 FROM exam
  RETURNING id
),
-- Current Events & Developmental Issues
s3 AS (
  INSERT INTO subjects (exam_id, name, weightage, display_order)
  SELECT id, 'Current Events & Developmental Issues', 4, 3 FROM exam
  RETURNING id
),
-- General Accounting Principles
s4 AS (
  INSERT INTO subjects (exam_id, name, weightage, display_order)
  SELECT id, 'General Accounting Principles', 3, 4 FROM exam
  RETURNING id
),
-- Industrial Relations & Labour Laws
s5 AS (
  INSERT INTO subjects (exam_id, name, weightage, display_order)
  SELECT id, 'Industrial Relations & Labour Laws', 5, 5 FROM exam
  RETURNING id
),
-- General Science & Computers
s6 AS (
  INSERT INTO subjects (exam_id, name, weightage, display_order)
  SELECT id, 'General Science & Computers', 3, 6 FROM exam
  RETURNING id
),
-- General Mental Ability & Quantitative Aptitude
s7 AS (
  INSERT INTO subjects (exam_id, name, weightage, display_order)
  SELECT id, 'General Mental Ability & Quantitative Aptitude', 3, 7 FROM exam
  RETURNING id
),

-- ── General English topics
_t AS (
  INSERT INTO topics (subject_id, name, est_minutes, display_order) SELECT s1.id, t.name, t.mins, t.ord FROM s1,
  (VALUES
    ('Reading Comprehension',                    90, 1),
    ('Precis Writing & Note-Making',             60, 2),
    ('Grammar: Tenses, Voice, Narration',        75, 3),
    ('Vocabulary: Synonyms, Antonyms, Idioms',   60, 4),
    ('Sentence Correction & Rearrangement',      60, 5),
    ('Essay Writing — Structure & Practice',     90, 6)
  ) AS t(name, mins, ord)
  RETURNING id
),

-- ── Indian Freedom Struggle topics
_t2 AS (
  INSERT INTO topics (subject_id, name, est_minutes, display_order) SELECT s2.id, t.name, t.mins, t.ord FROM s2,
  (VALUES
    ('1857 Revolt — Causes, Course, Consequence',  75, 1),
    ('Rise of Indian Nationalism (1885–1905)',      75, 2),
    ('Partition of Bengal & Swadeshi Movement',    60, 3),
    ('Gandhi Era: Non-Cooperation & Civil Disobedience', 90, 4),
    ('Quit India Movement 1942',                   60, 5),
    ('Revolutionary & Extremist Movements',        75, 6),
    ('Constitutional Developments 1909–1947',      75, 7),
    ('Subhas Chandra Bose & INA',                  60, 8),
    ('Partition & Independence 1947',              60, 9)
  ) AS t(name, mins, ord)
  RETURNING id
),

-- ── Current Events topics
_t3 AS (
  INSERT INTO topics (subject_id, name, est_minutes, display_order) SELECT s3.id, t.name, t.mins, t.ord FROM s3,
  (VALUES
    ('Monthly Current Affairs — Economy',          60, 1),
    ('Monthly Current Affairs — Governance & Policy', 60, 2),
    ('Monthly Current Affairs — International',   60, 3),
    ('Social Welfare Schemes',                     75, 4),
    ('Labour & Employment Statistics',             60, 5),
    ('Sustainable Development Goals & India',      60, 6)
  ) AS t(name, mins, ord)
  RETURNING id
),

-- ── General Accounting topics
_t4 AS (
  INSERT INTO topics (subject_id, name, est_minutes, display_order) SELECT s4.id, t.name, t.mins, t.ord FROM s4,
  (VALUES
    ('Accounting Concepts & Conventions',          60, 1),
    ('Journal, Ledger & Trial Balance',            90, 2),
    ('Final Accounts: P&L and Balance Sheet',      90, 3),
    ('Depreciation Methods',                       60, 4),
    ('Bank Reconciliation Statement',              60, 5),
    ('Government Accounting Basics',               75, 6),
    ('EPF Accounts & Compliance',                  75, 7)
  ) AS t(name, mins, ord)
  RETURNING id
),

-- ── Industrial Relations & Labour Laws topics
_t5 AS (
  INSERT INTO topics (subject_id, name, est_minutes, display_order) SELECT s5.id, t.name, t.mins, t.ord FROM s5,
  (VALUES
    ('Employees'' Provident Funds & MP Act 1952',  90, 1),
    ('Employees'' Pension Scheme 1995',            75, 2),
    ('Employees'' Deposit-Linked Insurance Scheme', 60, 3),
    ('Industrial Disputes Act 1947',               90, 4),
    ('Trade Unions Act 1926',                      60, 5),
    ('Factories Act 1948',                         75, 6),
    ('Maternity Benefit Act & Equal Pay Act',      60, 7),
    ('Contract Labour (Regulation & Abolition) Act 1970', 60, 8),
    ('Payment of Bonus & Gratuity Acts',           75, 9),
    ('Minimum Wages & Payment of Wages Acts',      75, 10),
    ('Industrial Employment (Standing Orders) Act', 60, 11),
    ('Code on Social Security 2020 — Overview',    75, 12)
  ) AS t(name, mins, ord)
  RETURNING id
),

-- ── General Science & Computers topics
_t6 AS (
  INSERT INTO topics (subject_id, name, est_minutes, display_order) SELECT s6.id, t.name, t.mins, t.ord FROM s6,
  (VALUES
    ('Physics: Motion, Force, Work, Energy',       60, 1),
    ('Chemistry: Acids, Bases, Periodic Table',    60, 2),
    ('Biology: Cell, Genetics, Human Body Systems', 75, 3),
    ('Science & Technology in News',               60, 4),
    ('Computer Basics: Hardware & Software',       60, 5),
    ('Internet, Networks & Cybersecurity Basics',  60, 6),
    ('MS Office & Database Concepts',              60, 7)
  ) AS t(name, mins, ord)
  RETURNING id
),

-- ── Quantitative Aptitude topics
_t7 AS (
  INSERT INTO topics (subject_id, name, est_minutes, display_order) SELECT s7.id, t.name, t.mins, t.ord FROM s7,
  (VALUES
    ('Number System & Simplification',             60, 1),
    ('Percentage, Profit & Loss',                  75, 2),
    ('Ratio, Proportion & Averages',               60, 3),
    ('Time-Work & Time-Speed-Distance',            75, 4),
    ('Data Interpretation (Tables & Charts)',      90, 5),
    ('Series, Coding-Decoding, Analogies',         60, 6),
    ('Logical Reasoning & Puzzles',                75, 7)
  ) AS t(name, mins, ord)
  RETURNING id
)

SELECT 'UPSC EPFO seeded' AS result;


-- ─────────────────────────────────────────────────────────────────────────────
-- SSC CGL (Combined Graduate Level)
-- ─────────────────────────────────────────────────────────────────────────────

WITH exam AS (
  INSERT INTO exams (name, category, stage,
    notification_date, application_start, application_end,
    admit_card_date, exam_date, result_date)
  VALUES (
    'SSC CGL Tier-I', 'SSC', 'prelims',
    '2025-06-01', '2025-06-15', '2025-07-15',
    '2025-09-10', '2025-09-25', '2025-12-15'
  )
  ON CONFLICT DO NOTHING
  RETURNING id
),
s1 AS (INSERT INTO subjects (exam_id, name, weightage, display_order)
  SELECT id, 'General Intelligence & Reasoning', 4, 1 FROM exam RETURNING id),
s2 AS (INSERT INTO subjects (exam_id, name, weightage, display_order)
  SELECT id, 'General Awareness', 4, 2 FROM exam RETURNING id),
s3 AS (INSERT INTO subjects (exam_id, name, weightage, display_order)
  SELECT id, 'Quantitative Aptitude', 3, 3 FROM exam RETURNING id),
s4 AS (INSERT INTO subjects (exam_id, name, weightage, display_order)
  SELECT id, 'English Comprehension', 3, 4 FROM exam RETURNING id),

_t1 AS (INSERT INTO topics (subject_id, name, est_minutes, display_order)
  SELECT s1.id, t.name, t.mins, t.ord FROM s1,
  (VALUES
    ('Classification & Analogies',          60,1),('Series Completion',              60,2),
    ('Coding-Decoding',                     60,3),('Blood Relations & Direction',    60,4),
    ('Syllogism & Venn Diagrams',           60,5),('Puzzles & Seating Arrangement',  75,6),
    ('Matrix, Word Building, Embedded Figures', 60,7)
  ) AS t(name,mins,ord) RETURNING id),

_t2 AS (INSERT INTO topics (subject_id, name, est_minutes, display_order)
  SELECT s2.id, t.name, t.mins, t.ord FROM s2,
  (VALUES
    ('History: Ancient, Medieval, Modern',  90,1),('Geography: India & World',       75,2),
    ('Indian Polity & Constitution',        75,3),('Economy: Basic Concepts',        75,4),
    ('Science: Physics, Chemistry, Bio',    75,5),('Current Affairs — last 6 months', 60,6),
    ('Static GK: Awards, Sports, Books',    60,7)
  ) AS t(name,mins,ord) RETURNING id),

_t3 AS (INSERT INTO topics (subject_id, name, est_minutes, display_order)
  SELECT s3.id, t.name, t.mins, t.ord FROM s3,
  (VALUES
    ('Number System & HCF/LCM',             60,1),('Percentage & Simple/Compound Interest', 75,2),
    ('Profit, Loss & Discount',             60,3),('Ratio, Proportion, Mixture',     60,4),
    ('Time-Work & Pipes',                   60,5),('Time, Speed, Distance',          75,6),
    ('Mensuration 2D & 3D',                 75,7),('Trigonometry & Heights',         75,8),
    ('Algebra & Geometry',                  75,9),('Data Interpretation',            75,10)
  ) AS t(name,mins,ord) RETURNING id),

_t4 AS (INSERT INTO topics (subject_id, name, est_minutes, display_order)
  SELECT s4.id, t.name, t.mins, t.ord FROM s4,
  (VALUES
    ('Reading Comprehension',               90,1),('Cloze Test & Fill-in-the-Blanks', 60,2),
    ('Error Spotting & Sentence Correction', 60,3),('Para Jumbles',                   60,4),
    ('Vocabulary: One-word, Idioms, Phrases', 60,5),('Active-Passive & Direct-Indirect', 60,6)
  ) AS t(name,mins,ord) RETURNING id)

SELECT 'SSC CGL seeded' AS result;


-- ─────────────────────────────────────────────────────────────────────────────
-- NEET UG (Medical Entrance)
-- ─────────────────────────────────────────────────────────────────────────────

WITH exam AS (
  INSERT INTO exams (name, category, stage,
    notification_date, application_start, application_end,
    admit_card_date, exam_date, result_date)
  VALUES (
    'NEET UG', 'NEET', 'single',
    '2026-01-15', '2026-01-20', '2026-02-28',
    '2026-04-25', '2026-05-04', '2026-06-15'
  )
  ON CONFLICT DO NOTHING
  RETURNING id
),
s1 AS (INSERT INTO subjects (exam_id, name, weightage, display_order)
  SELECT id, 'Physics', 3, 1 FROM exam RETURNING id),
s2 AS (INSERT INTO subjects (exam_id, name, weightage, display_order)
  SELECT id, 'Chemistry', 4, 2 FROM exam RETURNING id),
s3 AS (INSERT INTO subjects (exam_id, name, weightage, display_order)
  SELECT id, 'Biology (Botany + Zoology)', 5, 3 FROM exam RETURNING id),

_t1 AS (INSERT INTO topics (subject_id, name, est_minutes, display_order)
  SELECT s1.id, t.name, t.mins, t.ord FROM s1,
  (VALUES
    ('Physical World & Units',              60,1),('Kinematics',                     90,2),
    ('Laws of Motion',                      90,3),('Work, Energy & Power',           90,4),
    ('System of Particles & Rotational Motion', 90,5),('Gravitation',                75,6),
    ('Properties of Bulk Matter',           75,7),('Thermodynamics',                 90,8),
    ('Kinetic Theory of Gases',             60,9),('Oscillations & Waves',           90,10),
    ('Electrostatics',                     90,11),('Current Electricity',            90,12),
    ('Magnetic Effects of Current',        90,13),('Electromagnetic Induction',      90,14),
    ('Optics: Ray & Wave',                 90,15),('Dual Nature of Matter & Radiation', 75,16),
    ('Atoms & Nuclei',                     75,17),('Electronic Devices',             75,18)
  ) AS t(name,mins,ord) RETURNING id),

_t2 AS (INSERT INTO topics (subject_id, name, est_minutes, display_order)
  SELECT s2.id, t.name, t.mins, t.ord FROM s2,
  (VALUES
    ('Some Basic Concepts of Chemistry',    60,1),('Structure of Atom',              75,2),
    ('Classification of Elements & Periodicity', 75,3),('Chemical Bonding & Molecular Structure', 90,4),
    ('States of Matter',                   75,5),('Thermodynamics (Chem)',           90,6),
    ('Equilibrium',                        90,7),('Redox Reactions',                 60,8),
    ('Hydrogen & s-Block Elements',        75,9),('p-Block Elements',               90,10),
    ('d & f Block Elements',               75,11),('Coordination Compounds',         75,12),
    ('Organic Chemistry — Basic Principles', 90,13),('Hydrocarbons',                 90,14),
    ('Haloalkanes & Haloarenes',           75,15),('Alcohols, Phenols & Ethers',     75,16),
    ('Aldehydes, Ketones & Carboxylic Acids', 90,17),('Amines',                      60,18),
    ('Biomolecules',                       60,19),('Polymers & Chemistry in Everyday Life', 60,20)
  ) AS t(name,mins,ord) RETURNING id),

_t3 AS (INSERT INTO topics (subject_id, name, est_minutes, display_order)
  SELECT s3.id, t.name, t.mins, t.ord FROM s3,
  (VALUES
    ('Cell: Structure and Functions',      90,1),('Cell Division',                   75,2),
    ('Biomolecules — Biological Macro',    75,3),('Plant Kingdom & Morphology',      90,4),
    ('Animal Kingdom',                     90,5),('Structural Organisation in Animals', 75,6),
    ('Photosynthesis & Respiration',       90,7),('Plant Growth & Development',       60,8),
    ('Human Reproduction',                 90,9),('Reproductive Health',             60,10),
    ('Principles of Inheritance & Variation', 90,11),('Molecular Basis of Inheritance', 90,12),
    ('Evolution',                          60,13),('Human Health & Disease',         90,14),
    ('Strategies for Enhancement in Food Production', 60,15),
    ('Microbes in Human Welfare',          60,16),
    ('Biotechnology: Principles & Processes', 75,17),
    ('Biotechnology & Its Applications',   60,18),
    ('Organisms & Populations',            60,19),('Ecosystem',                      75,20),
    ('Biodiversity & Conservation',        60,21),('Environmental Issues',           60,22)
  ) AS t(name,mins,ord) RETURNING id)

SELECT 'NEET UG seeded' AS result;


-- ─────────────────────────────────────────────────────────────────────────────
-- UPPSC PCS (Uttar Pradesh Public Service Commission — Prelims)
-- ─────────────────────────────────────────────────────────────────────────────

WITH exam AS (
  INSERT INTO exams (name, category, stage,
    notification_date, application_start, application_end,
    admit_card_date, exam_date, result_date)
  VALUES (
    'UPPSC PCS Prelims', 'STATE', 'prelims',
    '2025-08-01', '2025-08-15', '2025-09-10',
    '2025-11-15', '2025-12-07', '2026-03-01'
  )
  ON CONFLICT DO NOTHING
  RETURNING id
),
s1 AS (INSERT INTO subjects (exam_id, name, weightage, display_order)
  SELECT id, 'General Studies Paper I', 5, 1 FROM exam RETURNING id),
s2 AS (INSERT INTO subjects (exam_id, name, weightage, display_order)
  SELECT id, 'CSAT (General Studies Paper II)', 3, 2 FROM exam RETURNING id),

_t1 AS (INSERT INTO topics (subject_id, name, est_minutes, display_order)
  SELECT s1.id, t.name, t.mins, t.ord FROM s1,
  (VALUES
    ('History of India: Ancient & Medieval', 90,1),
    ('Modern India: Freedom Struggle',       90,2),
    ('History of UP: Medieval Period',       60,3),
    ('Indian Polity & Constitution',         90,4),
    ('Panchayati Raj & Urban Governance',    75,5),
    ('Indian Economy: Concepts & Planning',  90,6),
    ('UP Economy & Industrial Policy',       60,7),
    ('Indian & World Geography',             90,8),
    ('Geography of UP',                      60,9),
    ('Environment & Ecology',                75,10),
    ('Science & Technology — India Focus',   75,11),
    ('Current Affairs — National & UP',      60,12),
    ('Art & Culture of India & UP',          60,13)
  ) AS t(name,mins,ord) RETURNING id),

_t2 AS (INSERT INTO topics (subject_id, name, est_minutes, display_order)
  SELECT s2.id, t.name, t.mins, t.ord FROM s2,
  (VALUES
    ('Reading Comprehension',               75,1),
    ('Logical Reasoning & Analytical Ability', 75,2),
    ('Mental Ability & Basic Numeracy',     75,3),
    ('Decision Making & Problem Solving',   60,4),
    ('General English (Passages)',          60,5),
    ('Interpersonal Skills & Communication', 45,6)
  ) AS t(name,mins,ord) RETURNING id)

SELECT 'UPPSC PCS seeded' AS result;
