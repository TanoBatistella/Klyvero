INSERT INTO users (name, username, email, password_hash, is_admin, role, color) VALUES
  ('Tiziano Batistella', 'tiziano', 'tiziano@klyvero.dev', 'scrypt$32e1b36632c7b88a812497b079ad4003$d1c2fd982c120d95bbe727c3178a926f1979119dd2cd577c040a3ee39fef657ba3344e2a0509e003ef01d4d0ad7b858ecd8e6b3d72e94b882317990daee078ec', true,  'Líder de proyecto', '#4a6b8a'),
  ('Camila Fernández', 'camila', 'camila@klyvero.dev', 'scrypt$32e1b36632c7b88a812497b079ad4003$d1c2fd982c120d95bbe727c3178a926f1979119dd2cd577c040a3ee39fef657ba3344e2a0509e003ef01d4d0ad7b858ecd8e6b3d72e94b882317990daee078ec', false, 'Diseñadora UX',   '#6d8fb3'),
  ('Sofía Gómez', 'sofia', 'sofia@klyvero.dev', 'scrypt$32e1b36632c7b88a812497b079ad4003$d1c2fd982c120d95bbe727c3178a926f1979119dd2cd577c040a3ee39fef657ba3344e2a0509e003ef01d4d0ad7b858ecd8e6b3d72e94b882317990daee078ec', false,  'Marketing',       '#7a8797'),
  ('Martín Rodríguez', 'martin', 'martin@klyvero.dev', 'scrypt$32e1b36632c7b88a812497b079ad4003$d1c2fd982c120d95bbe727c3178a926f1979119dd2cd577c040a3ee39fef657ba3344e2a0509e003ef01d4d0ad7b858ecd8e6b3d72e94b882317990daee078ec', false, 'Analista de datos',    '#3e5570'),
  ('Valentina López', 'valentina', 'valentina@klyvero.dev', 'scrypt$32e1b36632c7b88a812497b079ad4003$d1c2fd982c120d95bbe727c3178a926f1979119dd2cd577c040a3ee39fef657ba3344e2a0509e003ef01d4d0ad7b858ecd8e6b3d72e94b882317990daee078ec', false,   'Líder de contenidos',    '#8aa4bf'),
  ('Lucas Pereyra', 'lucas', 'lucas@klyvero.dev', 'scrypt$32e1b36632c7b88a812497b079ad4003$d1c2fd982c120d95bbe727c3178a926f1979119dd2cd577c040a3ee39fef657ba3344e2a0509e003ef01d4d0ad7b858ecd8e6b3d72e94b882317990daee078ec', false,   'Desarrollador',   '#56708c');

INSERT INTO projects (name, description, color, is_public, owner_id) VALUES
  ('Campaña de Marketing', 'Piezas y entregables de la campaña Q1', '#4a6b8a', true, 1),
  ('Rediseño Web',         'Nuevo sitio institucional y landing pages', '#6d8fb3', true, 2),
  ('App Móvil v2',         'Segunda versión de la app de clientes', '#3e5570', false, 6);

INSERT INTO project_members (project_id, user_id) VALUES
  (1,1),(1,2),(1,3),(1,4),(1,5),(1,6),
  (2,2),(2,5),(2,6),
  (3,1),(3,4),(3,6);

INSERT INTO board_columns (project_id, name, position, is_done) VALUES
  (1,'Por hacer',0,false),(1,'En marcha',1,false),(1,'En revisión',2,false),(1,'Listo',3,true),
  (2,'Por hacer',0,false),(2,'En marcha',1,false),(2,'Listo',2,true),
  (3,'Por hacer',0,false),(3,'En marcha',1,false),(3,'Listo',2,true);

INSERT INTO tasks (project_id, column_id, title, description, priority, due_date, tags, position, created_by) VALUES
  (1,1,'Investigar campañas de la competencia','Relevar datos de las campañas y plataformas con mejor rendimiento.','low',   current_date + 12, '{Research,Tech}',0,1),
  (1,1,'Lluvia de ideas de contenido','Ideas iniciales para creatividades y posts del blog.','medium',current_date + 13, '{Planning}',1,1),
  (1,1,'Definir objetivos de campaña','Aclarar KPIs, presupuesto y público objetivo.','high',  current_date + 15, '{Research,SEO}',2,1),
  (1,2,'Diseñar creatividades para Instagram','Carrusel e historias con el tema visual de la campaña.','medium',current_date + 22, '{Social Media,Planning}',0,2),
  (1,2,'Diseño de plantilla de email','Plantilla maestra para el goteo de emails.','low',   current_date + 3,  '{Design,Email}',1,2),
  (1,2,'Borrador de landing page','Primera versión para test A/B.','low',   current_date + 12, '{UI,UX,Design}',2,6),
  (1,3,'Copywriting para anuncios','Tono, CTAs y revisión de legibilidad.','high',  current_date + 1,  '{Content}',0,5),
  (1,3,'Configurar analítica','Verificar que los códigos de seguimiento estén instalados.','medium',current_date - 1,  '{Tech}',1,6),
  (1,4,'Segmentación de audiencia','Grupos definidos en el CRM con datos demográficos.','low',   current_date - 5,  '{Research,Content}',0,4),
  (1,4,'Resultados de auditoría SEO','Revisar hallazgos e integrar sugerencias.','medium',current_date - 2,  '{SEO,Planning}',1,5),
  (2,5,'Mapa del sitio','Definir arquitectura de información.','medium',current_date + 6, '{UX}',0,2),
  (2,6,'Wireframes de home','Baja fidelidad para validación.','high',current_date + 2, '{UX,Design}',0,2),
  (2,7,'Kickoff con stakeholders','Alineación de alcance y tiempos.','low',current_date - 8, '{Planning}',0,5),
  (3,8,'Login con biometría','Face ID / huella en iOS y Android.','high',current_date + 9, '{Mobile,Tech}',0,6),
  (3,9,'Migrar a nueva API','Actualizar endpoints a v2.','medium',current_date + 4, '{Tech}',0,6),
  (3,10,'Métricas de retención','Dashboard de cohortes.','low',current_date - 3, '{Data}',0,4);

INSERT INTO task_assignees (task_id, user_id) VALUES
  (1,2),(2,1),(3,6),(4,5),(4,2),(5,6),(6,2),(7,1),(8,6),(9,4),(10,5),
  (11,2),(12,2),(12,5),(13,5),(14,6),(15,6),(15,4),(16,4);

INSERT INTO comments (task_id, user_id, body, created_at) VALUES
  (4,1,'¿Podemos tener una primera versión para el jueves?', now() - interval '2 hours'),
  (4,5,'Sí, comparto el borrador en Figma mañana.', now() - interval '1 hour'),
  (7,3,'Sumé dos variantes de CTA, revisen cuál prefieren.', now() - interval '40 minutes'),
  (10,4,'Los datos de tráfico orgánico ya están en el informe.', now() - interval '4 hours'),
  (12,6,'Ojo con el breakpoint de tablet.', now() - interval '1 day'),
  (8,1,'Falta el pixel de LinkedIn.', now() - interval '2 minutes');

INSERT INTO checklist_items (task_id, text, done, position) VALUES
  (4,'Definir paleta y tipografías',true,0),
  (4,'Diseñar 3 variantes de carrusel',true,1),
  (4,'Historias animadas',false,2),
  (4,'Revisión con marketing',false,3),
  (3,'Fijar presupuesto total',false,0),
  (3,'Definir KPIs principales',false,1),
  (8,'Google Analytics',true,0),
  (8,'Meta Pixel',true,1),
  (8,'LinkedIn Insight Tag',false,2),
  (12,'Desktop',true,0),
  (12,'Tablet',false,1),
  (12,'Mobile',false,2);

INSERT INTO task_activity (task_id, user_id, message, created_at)
SELECT id, created_by, 'creó la tarea', created_at FROM tasks;

SELECT setval('users_id_seq', (SELECT max(id) FROM users));
SELECT setval('projects_id_seq', (SELECT max(id) FROM projects));
SELECT setval('board_columns_id_seq', (SELECT max(id) FROM board_columns));
SELECT setval('tasks_id_seq', (SELECT max(id) FROM tasks));
SELECT setval('comments_id_seq', (SELECT max(id) FROM comments));
SELECT setval('checklist_items_id_seq', (SELECT max(id) FROM checklist_items));
