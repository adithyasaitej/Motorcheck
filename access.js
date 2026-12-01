const params=new URLSearchParams(location.search);
const role=params.get('role')==='dealer'?'dealer':'customer';
const form=document.querySelector('form');
const status=form.querySelector('[role=status]');
for(const link of document.querySelectorAll('.role-picker a')){
 const target=new URL(location.href);
 target.searchParams.set('role',link.dataset.role);
 link.href=target.href;
 if(role===link.dataset.role)link.setAttribute('aria-current','page');
}
const reveal=document.querySelector('#reveal');
function hidePassword(){
 form.elements.password.type='password';
 reveal.textContent='Show';reveal.setAttribute('aria-label','Show password');
}
reveal.onclick=()=>{
 if(form.elements.password.type==='text'){hidePassword();return}
 form.elements.password.type='text';reveal.textContent='Hide';reveal.setAttribute('aria-label','Hide password');
};
const resetToken=new URLSearchParams(location.hash.slice(1)).get('reset');
if(resetToken)history.replaceState(null,'',location.pathname+location.search);
const google=document.querySelector('#google'),forgot=document.querySelector('#forgot');
const picker=document.createElement('label');picker.textContent='Choose your account';picker.hidden=true;
const choices=document.createElement('select');picker.append(choices);form.querySelector('.primary').before(picker);
form.addEventListener('input',e=>{if(e.target!==choices)picker.hidden=true});
const invitation=form.elements.extra;
const inviteHelp=document.querySelector('#extra-help');
inviteHelp.setAttribute('aria-live','polite');
let inviteTimer;
let inviteVersion=0;
function updateInviteHelp(){
 clearTimeout(inviteTimer);
 const version=++inviteVersion;
 inviteHelp.textContent='';
 const code=invitation.value.trim();
 if(!code || invitation.closest('label').hidden)return;
 inviteHelp.textContent='Checking invitation…';
 inviteTimer=setTimeout(async()=>{
  try{
   const result=await post('invitation',{invite:code});
   if(version===inviteVersion)inviteHelp.textContent=result.valid?'Invitation accepted. Complete the form and select Create account.':'Invitation does not match. Check the code and try again.';
  }catch{
   if(version===inviteVersion)inviteHelp.textContent='This server could not verify the invitation. Open the dealer registration launcher in your project folder.';
  }
 },250);
}
invitation.addEventListener('input',()=>{updateInviteHelp();status.textContent=''});
form.addEventListener('invalid',event=>{
 const field=event.target;
 const label=field.labels?.[0]?.textContent.trim().split('\n')[0]||field.name;
 status.textContent=field===form.elements.handle?'Username must start with a lowercase letter and contain 3–30 lowercase letters, numbers or underscores.':label.split('Use your')[0]+': '+field.validationMessage;
},true);
let mode;
function activate(value){
 mode=value;picker.hidden=true;
 const create=value==='signup',reset=value==='reset',recover=value==='forgot';
 const title=create?'Create account':reset?'Set new password':recover?'Email a reset link':'Sign in';
 document.querySelector('h2').textContent=value==='login'?(role==='dealer'?'Dealer sign in':'Customer sign in'):title;
 document.title=title+' | Motorcheck';
 document.querySelector('#hint').textContent=create?'Choose a unique username so you can share an email across accounts.':recover?'Enter your username to receive a private reset link.':reset?'Choose a new password for your account.':role==='dealer'?'Manage showroom enquiries and test drives.':'Request test drives and track your enquiries.';
 form.elements.email.parentElement.hidden=reset;form.elements.email.required=!reset;
 document.querySelector('#identifier').textContent=create?'Email address':'Email, mobile number or username';
 form.elements.email.type=create?'email':'text';
 document.querySelector('#registration').hidden=!create;form.elements.handle.required=create;
 document.querySelector('#name-label').hidden=!create;form.elements.name.required=create;
 const invite=create&&role==='dealer';document.querySelector('#extra-label').hidden=!invite;
 form.elements.extra.required=invite;document.querySelector('#extra-label span').textContent='Showroom invitation';updateInviteHelp();
 form.elements.password.parentElement.hidden=recover;document.querySelector('#password-label').hidden=recover;
 form.elements.password.required=!recover;form.elements.password.minLength=create||reset?8:1;
 form.elements.password.autocomplete=create||reset?'new-password':'current-password';form.elements.password.value='';hidePassword();
 document.querySelector('#password-label').textContent=create||reset?'New password (8+ characters)':'Password';
 form.querySelector('.primary').textContent=title;
 forgot.hidden=value!=='login';google.hidden=recover||reset;
 document.querySelector('#switch').textContent=value==='login'?(role==='dealer'?'First time here? Register with your invitation':'Create an account'):'Back to sign in';
 status.textContent='';
}
activate(resetToken?'reset':(params.get('error')==='invite'||params.get('mode')==='signup')?'signup':'login');
if(params.get('error'))status.textContent=params.get('error')==='invite'?'Enter the showroom invitation, then continue with Google.':'Google sign-in did not finish. Please try again.';
document.querySelector('#switch').onclick=()=>activate(mode==='login'?'signup':'login');
forgot.onclick=()=>activate('forgot');
async function post(action,data){
 const res=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 const result=await res.json();if(!res.ok)throw Error(result.error);return result;
}
google.onclick=async()=>{
 try{const data=await post('google/start',{role,invite:form.elements.extra.value,next:params.get('next')});location.assign(data.url)}catch(e){status.textContent=e.message}
};
fetch('/api/auth-options').then(r=>r.json()).then(options=>{
 if(!options.google){google.disabled=true;document.querySelector('#google-info').textContent='Open Start-Motorcheck-Google.cmd in the project folder to enable Google sign-in on port 4211.'}
}).catch(()=>{});
form.onsubmit=async e=>{
 e.preventDefault();const button=form.querySelector('.primary');button.disabled=true;
 try{
 const data=Object.fromEntries(new FormData(form));
 const result=await post(mode,{...data,role,invite:data.extra,token:resetToken,account:picker.hidden?undefined:choices.value});
 if(result.signedIn && role==='dealer'){location.replace('/dealer.html');return}
 if(result.accounts){
   choices.replaceChildren(...result.accounts.map(a=>new Option(a.label,a.id)));
   picker.hidden=false;choices.focus();status.textContent='These accounts match your sign-in details. Choose one and press Sign in.';
   return;
 }
 if(mode==='forgot'){status.textContent='If a matching password account exists, check its email for a reset link.';return}
 if(mode!=='login'){const created=mode==='signup';activate('login');if(created)form.elements.email.value=data.handle;status.textContent=created?'Account created. Sign in with your username and password.':'Password updated. Sign in to continue.';return}
 const next=new URL(params.get('next')||'/',location.origin);
 location.replace(role==='dealer'?'/dealer.html':next.origin===location.origin&&['/','/car.html','/valuation.html','/requests.html','/index.html'].includes(next.pathname)?next.href:'/');
 }catch(error){status.textContent=error.message;status.focus();if(error.message.toLowerCase().includes('invitation'))inviteHelp.textContent=error.message}finally{button.disabled=false}
};
