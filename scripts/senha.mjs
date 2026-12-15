// Troca de senha de uma conta, feita uma única vez pela administradora.
// 1ª rodada: publica a chave pública do servidor (scripts/senha.pub.pem).
// 2ª rodada: abre scripts/senha.enc (criptografado com essa chave; só o servidor abre), troca a senha e apaga os arquivos.
import admin from 'firebase-admin';
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'fs';
import { createPublicKey, privateDecrypt, constants } from 'crypto';
const SA = JSON.parse(process.env.FIREBASE_SA);
if (SA.project_id !== 'plantonista-87e46') { console.log('Chave de outro projeto.'); process.exit(1); }
if (!existsSync('scripts/senha.enc')) {
  writeFileSync('scripts/senha.pub.pem', createPublicKey(SA.private_key).export({ type: 'spki', format: 'pem' }));
  console.log('Chave pública publicada.');
  process.exit(0);
}
admin.initializeApp({ credential: admin.credential.cert(SA), projectId: SA.project_id });
const { usuario, senha } = JSON.parse(privateDecrypt({ key: SA.private_key, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, Buffer.from(readFileSync('scripts/senha.enc', 'utf8').trim(), 'base64')).toString('utf8'));
const u = await admin.auth().getUserByEmail(usuario + '@plantonista.app');
await admin.auth().updateUser(u.uid, { password: senha });
unlinkSync('scripts/senha.enc'); if (existsSync('scripts/senha.pub.pem')) unlinkSync('scripts/senha.pub.pem');
writeFileSync('scripts/senha.ok', new Date().toISOString() + '\n');
console.log('Senha trocada.');
