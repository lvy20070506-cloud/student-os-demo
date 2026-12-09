import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const SUPABASE_URL = "https://wuxswxvqvyzjmvhzmnej.supabase.co";
    const SUPABASE_ANON_KEY = "sb_publishable_6C1btnuFLKnNWkV4lQTGXg_yBdNIOz3";
const form=document.getElementById('passwordForm'), resend=document.getElementById('resendForm'), status=document.getElementById('status');
const say=k=>{status.dataset.osI18n=k;status.textContent=window.osTranslate(k)};
const hash=new URLSearchParams(location.hash.slice(1));
const incoming=hash.get('type')==='recovery' && !!hash.get('access_token');
const client=createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:true,storageKey:'student-os-recovery'}});
let verified=null;
say('正在驗證重設連結…');
const invalid=()=>{form.hidden=true;resend.hidden=false;say('重設連結無效或已過期，請重新寄送。')};
client.auth.onAuthStateChange((event,session)=>{if(event==='PASSWORD_RECOVERY'&&incoming&&session?.user){verified=session.user.id;form.hidden=false;resend.hidden=true;say('請設定你的新密碼。')}});
const timeout=setTimeout(()=>{if(!verified)invalid()},12000);
try{await client.auth.getSession();if(!verified)invalid();}catch{invalid()}finally{clearTimeout(timeout)}
form.addEventListener('submit',async e=>{e.preventDefault();if(!verified)return;const a=document.getElementById('newPassword'),b=document.getElementById('confirmPassword'),btn=form.querySelector('[type=submit]');if(a.value!==b.value){say('兩次新密碼不一致');return}if(a.value.length<8)return;btn.disabled=true;try{const {data,error}=await client.auth.getUser();if(error||data.user?.id!==verified){invalid();return}const result=await client.auth.updateUser({password:a.value});if(result.error)throw result.error;a.value=b.value='';verified=null;form.hidden=true;const out=await client.auth.signOut({scope:'global'});if(out.error){say('密碼已更新，請關閉此頁並重新登入。');return}const normal=createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{auth:{detectSessionInUrl:false}});await normal.auth.signOut({scope:'local'});say('密碼重設成功，請重新登入。');}catch{say('密碼更新失敗，請確認連結仍有效並重試。')}finally{btn.disabled=false}});
resend.addEventListener('submit',async e=>{e.preventDefault();const btn=document.getElementById('resend');btn.disabled=true;try{const {error}=await client.auth.resetPasswordForEmail(document.getElementById('email').value.trim(),{redirectTo:location.origin+'/reset-password.html'});if(error)throw error;say('如果此信箱有對應帳號，請查看密碼重設郵件。')}catch{say('寄送失敗，請稍後再試。')}finally{btn.disabled=false}});
