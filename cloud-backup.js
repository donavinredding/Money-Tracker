'use strict';
(() => {
  if (document.documentElement.hasAttribute('data-remake-preview')) {
    document.getElementById('moneyBackupButton')?.addEventListener('click', () => {
      app.showToast('Cloud Backup stays on the live site during this preview. Use a test copy for imports here.');
    });
    return;
  }
  const endpoint='https://gxlpmwepweujpbumyqvb.supabase.co';
  const publishable='sb_publishable_Ny4VgNfv2_89RrMc6SN-7Q_woFk9ADa';
  const table='/rest/v1/money_tracker_backups';
  let session=null;
  let busy=false;
  const dialog=document.createElement('dialog');
  dialog.className='money-backup-dialog';
  dialog.setAttribute('aria-labelledby','money-cloud-title');
  dialog.innerHTML=`
    <div class="money-backup-heading">
      <h2 id="money-cloud-title">Private cloud backup</h2>
      <button id="money-cloud-close" class="btn btn-sm" type="button">Close</button>
    </div>
    <p>Back up or restore one profile across devices. Nothing is uploaded automatically. Your backup is encrypted on this device before upload.</p>
    <details id="money-cloud-tutorial" class="money-backup-tutorial">
      <summary>How to move a profile to another device</summary>
      <ol>
        <li><strong>On the device with your latest data:</strong> Open that profile. Sign in below with your Control Center email and password. Enter a separate backup passphrase (at least 16 characters), then choose <strong>Back up profile</strong>. Wait for <strong>Encrypted backup saved</strong>.</li>
        <li><strong>On the other device:</strong> Open Money Tracker and choose <strong>Cloud Backup</strong>. Sign in with the same account and enter the same backup passphrase. Choose <strong>Restore as a copy</strong> and confirm. Your existing profiles stay untouched.</li>
      </ol>
      <p>This is not live sync. There’s one cloud backup per account; replacing it asks first. Keep your passphrase safe: it cannot be recovered.</p>
    </details>
    <form id="money-cloud-auth">
      <label>Control Center email <input name="email" type="email" autocomplete="username" required></label>
      <label>Control Center password <input name="password" type="password" autocomplete="current-password" required></label>
      <button class="btn btn-primary" type="submit">Sign in</button>
    </form>
    <section id="money-cloud-panel" hidden>
      <p id="money-cloud-profile"></p>
      <label>Separate backup passphrase <input id="money-cloud-passphrase" type="password" autocomplete="off" minlength="16" maxlength="256"></label>
      <p>Use at least 16 characters. Keep it somewhere safe. Your cloud backup cannot be recovered without it.</p>
      <div class="money-backup-buttons">
        <button id="money-cloud-save" class="btn btn-primary" type="button">Back up profile</button>
        <button id="money-cloud-restore" class="btn" type="button">Restore as a copy</button>
        <button id="money-cloud-signout" class="btn" type="button">Sign out here</button>
      </div>
    </section>
    <p id="money-cloud-status" class="money-backup-status" role="status"></p>`;
  document.body.append(dialog);
  const el=id=>dialog.querySelector('#money-cloud-'+id);
  const auth=el('auth'), panel=el('panel'), phrase=el('passphrase'), status=el('status');
  function display() {
    auth.hidden=!!session; panel.hidden=!session;
    el('profile').textContent='Active profile: '+app.activeProfile;
  }
  function setBusy(value) {busy=value;dialog.querySelectorAll('button').forEach(b=>{b.disabled=value;});}
  async function run(task){
    if(busy)return;
    setBusy(true);status.textContent='';
    try {await task();}
    catch(e){status.textContent=e.message||'Could not complete the cloud backup.';}
    finally{phrase.value='';setBusy(false);display();}
  }
  function close(){ if(!busy){session=null;auth.reset();phrase.value='';dialog.close();} }
  document.getElementById('moneyBackupButton').addEventListener('click',()=>{
    if(dialog.open)return;
    status.textContent='';display();dialog.showModal();
  });
  el('close').addEventListener('click',close);
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  el('signout').addEventListener('click',()=>{session=null;phrase.value='';status.textContent='Signed out of this panel. Local profiles are still on this device.';display();});
  async function request(path,{method='GET',data,prefer,token}={}){
    let response;
    try{
      response=await fetch(endpoint+path,{method,credentials:'omit',cache:'no-store',redirect:'error',
        signal:AbortSignal.timeout(25000), headers:{apikey:publishable, ...(token?{Authorization:'Bearer '+token}:{}), ...(data?{'Content-Type':'application/json'}:{}), ...(prefer?{Prefer:prefer}:{})},body:data?JSON.stringify(data):undefined});
    }catch{throw new Error('Could not reach cloud backup. Your local data is unchanged.');}
    if(!response.ok) {
      if(path.startsWith('/auth'))throw new Error('Sign-in failed. Use your existing Control Center email and password.');
      if(response.status===401){session=null;throw new Error('Sign-in expired. Sign in and try again.');}
      if(response.status===409)throw new Error('Backup changed on another device. Try again to review the latest version.');
      throw new Error('Cloud backup request failed ('+response.status+'). Your local data is unchanged.');
    }
    return response.json();
  }
  auth.addEventListener('submit',e=>{
    e.preventDefault();
    if(busy)return;
    const email=auth.elements.email.value.trim(), password=auth.elements.password.value;
    auth.reset();
    run(async()=>{
      const result=await request('/auth/v1/token?grant_type=password',{method:'POST',data:{email,password}});
      if(!result.access_token || !result.user?.id)throw new Error('Could not start a backup session.');
      session={token:result.access_token,user:result.user.id};
      status.textContent='Signed in. No profile has been uploaded yet.';
    });
  });
  const enc=new TextEncoder(), dec=new TextDecoder('utf-8',{fatal:true});
  const b64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);};
  const bytes=str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0));
  const random=n=>crypto.getRandomValues(new Uint8Array(n));
  async function keyFor(pass,salt){
    const material=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  function requirePhrase(){
    if (!crypto.subtle)throw new Error('Cloud backup needs a secure HTTPS connection.');
    const pass=phrase.value;
    if(pass.length<16 || pass.length>256 || pass.trim().length<16)throw new Error('Enter a backup passphrase between 16 and 256 characters.');
    return pass;
  }
  function scope(){return '?user_id=eq.'+encodeURIComponent(session.user);}
  function dateText(t){const d=new Date(t);return Number.isFinite(+d)?d.toLocaleString():'an unknown time';}
  el('save').addEventListener('click',()=>run(async()=>{
    const pass=requirePhrase();
    const profile=normalizeMoneyBackup(app._getExportState());
    const clear=enc.encode(JSON.stringify({profile,name:app.activeProfile}));
    if(clear.length>4_000_000)throw new Error('This profile is too large for cloud backup. Export a JSON file instead.');
    const existing=await request(table+scope()+'&select=revision,updated_at',{token:session.token});
    const row=existing[0];
    if(row && !confirm('Replace the cloud backup from '+dateText(row.updated_at)+' with the current profile? Local profiles won’t change.')){status.textContent='Cloud backup kept unchanged.';return;}
    const salt=random(16), iv=random(12);
    const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('money-tracker:v1:'+session.user)},await keyFor(pass,salt),clear);
    const data={revision:crypto.randomUUID(),salt:b64(salt),iv:b64(iv),ciphertext:b64(new Uint8Array(ciphertext))};
    const saved=row ? await request(table+scope()+'&revision=eq.'+encodeURIComponent(row.revision),{method:'PATCH',data,prefer:'return=representation',token:session.token})
      : await request(table,{method:'POST',data:{...data,user_id:session.user},prefer:'return=representation',token:session.token});
    if(saved[0]?.revision!==data.revision)throw new Error('Backup changed on another device. No overwrite was made.');
    status.textContent='Encrypted backup saved at '+dateText(saved[0].updated_at)+'.';
  }));
  el('restore').addEventListener('click',()=>run(async()=>{
    const pass=requirePhrase();
    const result=await request(table+scope()+'&select=salt,iv,ciphertext,updated_at',{token:session.token});
    const row=result[0];if(!row)throw new Error('No cloud backup yet. Back up a profile from the original device first.');
    let parsed;
    try{
      const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(row.iv),additionalData:enc.encode('money-tracker:v1:'+session.user)},await keyFor(pass,bytes(row.salt)),bytes(row.ciphertext));
      parsed=JSON.parse(dec.decode(clear));
    }catch{throw new Error('Could not unlock this backup. Check your backup passphrase.');}
    if(!confirm('Restore the backup from '+dateText(row.updated_at)+' as a new local profile? Existing profiles won’t be overwritten.')){status.textContent='Restore cancelled.';return;}
    app.restoreProfileCopy(parsed.profile,(typeof parsed.name==='string'?parsed.name:'Cloud')+' (restored)');
    status.textContent='Restored as a new local profile.';
  }));
})();
