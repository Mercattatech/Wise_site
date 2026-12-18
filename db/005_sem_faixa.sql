-- Remove a faixa "Protótipo de redesign..." do topo do site (o texto continua editável em #adm → Textos do site).
update transparencia
   set data = jsonb_set(data, '{faixa}', '""'::jsonb), updated_at = now()
 where colecao = 'site' and id = 'textos';
