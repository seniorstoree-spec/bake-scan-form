-- Reset shared QC team auth password so the app's hidden auto-login works again
UPDATE auth.users
SET encrypted_password = crypt('qc_4321', gen_salt('bf')),
    updated_at = now()
WHERE email = 'qc.team@elabdfoods.com';