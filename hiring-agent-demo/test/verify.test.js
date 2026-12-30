import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyCredential } from '../index.js';
const qrvid = 'QRV-EXAMPLE-001';
function fixture(status, body) { return async (url, init) => { assert.equal(url, 'https://api.qrv.network/api/v1/verify/QRV-EXAMPLE-001'); assert.equal(init.method, 'GET'); assert.equal(init.redirect, 'error'); return new Response(JSON.stringify(body), {status, headers:{'content-type':'application/json'}}); }; }
test('only exact HTTP 200 verified matching QRVID passes local credential eligibility', async () => {
 const body={ok:true, qrvid, state:'VERIFIED', verified:true, integrity:{signatureValid:null}, owner:'private fixture'};
 const x=await verifyCredential({qrvid,fetchImpl:fixture(200,body)});
 assert.deepEqual(x,{qrvid,state:'VERIFIED',decision:'ELIGIBLE_FOR_REVIEW',exitCode:0});
});
test('negative states and signature failure are flagged; no person/metadata is output', async () => {
 for(const state of ['REVOKED','EXPIRED','NOT_FOUND']) {const x=await verifyCredential({qrvid,fetchImpl:fixture(200,{qrvid,state,verified:false,owner:'private fixture'})});assert.equal(x.state,state);assert.equal(x.exitCode,2);assert.equal('owner' in x,false);}
 const x=await verifyCredential({qrvid,fetchImpl:fixture(200,{ok:true,qrvid,state:'VERIFIED',verified:true,integrity:{signatureValid:false}})});assert.equal(x.exitCode,2);
});
test('404 only explicit canonical NOT_FOUND; 503/429, wrong QRVID, legacy state, malformed or transport failure are unavailable', async () => {
 const unfound=await verifyCredential({qrvid,fetchImpl:fixture(404,{ok:false,qrvid,state:'NOT_FOUND',verified:false})});assert.equal(unfound.state,'NOT_FOUND');assert.equal(unfound.exitCode,2);
 for(const [status,body] of [[404,{}],[503,{state:'VERIFIED',ok:true,qrvid,verified:true}],[429,{}],[200,{ok:true,state:'VERIFIED',qrvid:'QRV-OTHER-001',verified:true}],[200,{verificationState:'VERIFIED'}],[200,{qrvid,state:'VERIFIED',verified:false}]]){
  const x=await verifyCredential({qrvid,fetchImpl:fixture(status,body)});assert.equal(x.state,'UNAVAILABLE');assert.equal(x.exitCode,1);
 }
 const x=await verifyCredential({qrvid,fetchImpl:async()=>{throw Error('offline');}});assert.equal(x.state,'UNAVAILABLE');
});
test('missing QRVID, bad API origins and malformed identifiers do not issue network requests', async () => {
 let requests=0;const fetchImpl=async()=>{requests++;throw Error('must not fetch');};for(const options of [{qrvid:''},{qrvid:'bad'},{qrvid,apiOrigin:'http://evil.example'},{qrvid,apiOrigin:'https://someone:secret@api.qrv.network'}]){const x=await verifyCredential({...options,fetchImpl});assert.equal(x.exitCode,1);}assert.equal(requests,0);
});
