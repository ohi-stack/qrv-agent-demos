import { pathToFileURL } from 'node:url';

const qrvidPattern = /^QRV-[A-Z0-9][A-Z0-9-]{2,127}$/;
const negative = new Set(['REVOKED', 'EXPIRED', 'NOT_FOUND']);
const result = (qrvid, state, decision, exitCode) => ({qrvid, state, decision, exitCode});
const unavailable = qrvid => result(qrvid, 'UNAVAILABLE', 'MANUAL_REVIEW_REQUIRED', 1);

function verificationUrl(origin, qrvid) {
 const url = new URL(origin);
 const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
 if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) || url.username || url.password || url.search || url.hash || !['', '/', '/api/v1', '/api/v1/'].includes(url.pathname)) throw new Error('Invalid API origin');
 return url.origin + '/api/v1/verify/' + encodeURIComponent(qrvid);
}

// This is only a public credential-verification example, never an employment
// decision, signature-conformance proof, or authorization to issue records.
export async function verifyCredential({qrvid: raw, apiOrigin='https://api.qrv.network', fetchImpl=fetch} = {}) {
 const qrvid = typeof raw === 'string' ? raw.trim().toUpperCase() : '';
 if (!qrvidPattern.test(qrvid)) return unavailable(null);
 try {
  const response = await fetchImpl(verificationUrl(apiOrigin, qrvid), {
    method: 'GET', redirect: 'error', headers: {accept: 'application/json'}, signal: AbortSignal.timeout(8000)
  });
  if (![200,404].includes(response.status) || !response.headers.get('content-type')?.toLowerCase().includes('application/json')) return unavailable(qrvid);
  const data = await response.json();
  if (data?.qrvid !== qrvid) return unavailable(qrvid);
  if (response.status === 404 && data.state === 'NOT_FOUND' && data.verified === false && data.ok === false) return result(qrvid,'NOT_FOUND','FLAG_CREDENTIAL',2);
  if (response.status !== 200) return unavailable(qrvid);
  if (data.state==='VERIFIED' && data.verified===true && data.ok===true) {
   if (data.integrity?.signatureValid === false) return result(qrvid,'INTEGRITY_FAILURE','FLAG_CREDENTIAL',2);
   return result(qrvid,'VERIFIED','ELIGIBLE_FOR_REVIEW',0);
  }
  if (negative.has(data.state) && data.verified===false && data.ok!==true) return result(qrvid,data.state,'FLAG_CREDENTIAL',2);
  return unavailable(qrvid);
 } catch {
  return unavailable(qrvid);
 }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
 const value = await verifyCredential({qrvid:process.argv[2] || process.env.QRV_QRVID, apiOrigin:process.env.QRV_API_URL || 'https://api.qrv.network'});
 console.log(JSON.stringify(value));
 process.exitCode=value.exitCode;
}
