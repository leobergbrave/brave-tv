-- ==========================================
-- Configuração de Uploads de Imagens (Buckets)
-- ==========================================

-- 1. Criar o Bucket 'sponsors' e permitir acesso público ao seu conteúdo.
INSERT INTO storage.buckets (id, name, public) 
VALUES ('sponsors', 'sponsors', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Política de Leitura Pública
-- Permite que qualquer pessoa da internet (TV) faça o download/visualize as imagens do patrocínio
CREATE POLICY "Leitura Pública do Bucket de Patrocinadores" 
ON storage.objects FOR SELECT 
USING ( bucket_id = 'sponsors' );

-- 3. Política de Escrita Liberada
-- Permite que a nossa aplicação envie imagens para esta pasta sem checar token de autenticação complexo,
-- garantindo a operação tranquila do MVP feito em localhost.
CREATE POLICY "Upload Livre" 
ON storage.objects FOR INSERT 
WITH CHECK ( bucket_id = 'sponsors' );

CREATE POLICY "Deleção / Atualização Livre" 
ON storage.objects FOR UPDATE 
WITH CHECK ( bucket_id = 'sponsors' );

CREATE POLICY "Deleção Livre" 
ON storage.objects FOR DELETE 
USING ( bucket_id = 'sponsors' );
