import { nonce, PACKAGE, verified, validInput } from './verify.ts';

Deno.test('accept only a fresh Play-signed licensed install bound to this first-game challenge',async()=>{
 const now=1800000000000,cert='a'.repeat(43);
 const proof={installedAt:now-60000,version:25,challenge:crypto.randomUUID(),installHash:'b'.repeat(64),integrityToken:'T'.repeat(120)};
 const claims={requestDetails:{requestPackageName:PACKAGE,nonce:await nonce(proof),timestampMillis:String(now)},
  appIntegrity:{packageName:PACKAGE,versionCode:'25',certificateSha256Digest:[cert],appRecognitionVerdict:'PLAY_RECOGNIZED'},
  deviceIntegrity:{deviceRecognitionVerdict:['MEETS_DEVICE_INTEGRITY']},accountDetails:{appLicensingVerdict:'LICENSED'}};
 if (!await verified(proof,claims,cert,now)) throw Error('Rejected valid proof');
 for(const delta of [{challenge:crypto.randomUUID()},{installedAt:now-70000},{installHash:'a'.repeat(64)},{version:24}]){
  if (await verified({...proof,...delta},claims,cert,now)) throw Error('Unbound proof');
 }
 if (validInput({...proof,installedAt:now+10},now)||validInput({...proof,integrityToken:''},now)) throw Error('Malformed proof');
 for(const change of [
  {requestDetails:{...claims.requestDetails,requestPackageName:'other'}},
  {requestDetails:{...claims.requestDetails,timestampMillis:String(now-120001)}},
  {appIntegrity:{...claims.appIntegrity,certificateSha256Digest:[]}},
  {appIntegrity:{...claims.appIntegrity,appRecognitionVerdict:'UNRECOGNIZED_VERSION'}},
  {appIntegrity:{...claims.appIntegrity,versionCode:'24'}},
  {deviceIntegrity:{deviceRecognitionVerdict:[]}},
  {accountDetails:{appLicensingVerdict:'UNLICENSED'}}]){
  if(await verified(proof,{...claims,...change},cert,now))throw Error('Claim mismatch accepted');
 }
});
