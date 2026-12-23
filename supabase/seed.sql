-- ==============================================================
-- Pulso Regional — Dados iniciais ilustrativos (opcional)
-- Você pode editar ou apagar qualquer item pela Área Adm depois.
-- ==============================================================

INSERT INTO public.app_settings (key, value) VALUES
  ('collab_group_url', '"https://chat.whatsapp.com/TROQUE-PELO-LINK-DO-SEU-GRUPO"'::jsonb),
  ('collab_intro', '"Envie fatos reais, fotos do bairro e notícias importantes de João Neiva, Ibiraçu ou Aracruz. Nosso grupo de colaboradores informativos mantém a região conectada — sem spam, boatos ou ataques pessoais."'::jsonb),
  ('partner_phone', '"5527999990000"'::jsonb),
  ('partner_message', '"Olá! Tenho interesse em anunciar minha empresa no Pulso Regional (João Neiva, Ibiraçu e Aracruz)."'::jsonb),
  ('automation_mode', '"review"'::jsonb)
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.issues (title, summary, city, category, status, featured, votes, goal, source_type, source_label, image_credit, cover_style)
VALUES
  (
    'Horários e integração de transporte entre João Neiva, Ibiraçu e Aracruz',
    'Moradores e trabalhadores que circulam diariamente entre os três municípios relatam atrasos em horários de pico e pedem revisão de linhas e integração regional mais previsível.',
    'Regional', 'Transporte', 'Em alta', true, 128, 500, 'Exemplo inicial', 'Substitua ou edite pela Área Adm', 'Capa editorial Pulso Regional', 'editorial-cover'
  ),
  (
    'Manutenção e sinalização em acessos às comunidades rurais',
    'Produtores e famílias do interior destacam trechos com drenagem comprometida após chuvas, dificultando o escoamento da produção e a circulação do transporte escolar.',
    'João Neiva', 'Estradas', 'Em análise', false, 84, 300, 'Exemplo inicial', 'Substitua ou edite pela Área Adm', 'Capa editorial Pulso Regional', 'editorial-cover-alt'
  ),
  (
    'Divulgação digital de horários e estoque nas unidades de saúde',
    'Pacientes sugerem publicação atualizada dos horários de especialidades e itens básicos disponíveis para evitar deslocamentos desnecessários.',
    'Aracruz', 'Saúde', 'Encaminhada', false, 96, 400, 'Exemplo inicial', 'Substitua ou edite pela Área Adm', 'Capa editorial Pulso Regional', 'editorial-cover-warm'
  ),
  (
    'Qualificação profissional e conexão entre comércio local e jovens',
    'Comerciantes e estudantes propõem um calendário conjunto de cursos curtos nas áreas de logística, atendimento, tecnologia e turismo regional.',
    'Ibiraçu', 'Economia', 'Em alta', false, 63, 250, 'Exemplo inicial', 'Substitua ou edite pela Área Adm', 'Capa editorial Pulso Regional', 'editorial-cover-alt'
  );

-- Enquete da Semana inicial (exemplo)
DO $$
DECLARE
  v_poll_id UUID;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.polls WHERE status = 'active') THEN
    INSERT INTO public.polls (week_label, question, sponsor_name, sponsor_url, sponsor_clicks, status, origin)
    VALUES (
      'Semana atual',
      'Qual tema deve ser prioridade em João Neiva, Ibiraçu e Aracruz nesta semana?',
      'Espaço disponível para patrocinador',
      '',
      0,
      'active',
      'Seed inicial'
    )
    RETURNING id INTO v_poll_id;

    INSERT INTO public.poll_options (poll_id, label, votes, sort_order) VALUES
      (v_poll_id, 'Transporte entre as 3 cidades', 42, 1),
      (v_poll_id, 'Saúde e atendimento digital', 35, 2),
      (v_poll_id, 'Estradas rurais e sinalização', 27, 3),
      (v_poll_id, 'Emprego e qualificação para jovens', 19, 4);
  END IF;
END $$;

INSERT INTO public.ads (company, tagline, city, cta, link, valid_until, clicks, active)
SELECT
  'Seu negócio aqui (espaço de exemplo)',
  'Destaque sua empresa para moradores de João Neiva, Ibiraçu e Aracruz com link direto para o seu WhatsApp.',
  'Todas',
  'Quero anunciar',
  'https://wa.me/5527999990000',
  'A combinar',
  0,
  true
WHERE NOT EXISTS (SELECT 1 FROM public.ads);
