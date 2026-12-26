"use strict";
// This is a convenience lock for the local editor, not server authorization.
(() => {
 const saltHex="4c1733b35ab6bd4094e4b9b57aa6825b",expected="efea3f382221c121c80f7a8dcf410b4e74c33411564c00a3c809f5d9cf105c57",iterations=180000;
 const toBytes=hex=>Uint8Array.from(hex.match(/../g),x=>parseInt(x,16));
 let unlocked=false;
 const dialog=document.getElementById("adminDialog"),form=document.getElementById("adminLogin"),password=document.getElementById("adminPassword"),error=document.getElementById("adminError"),submit=document.getElementById("adminSubmit"),workspace=document.getElementById("adminWorkspace");
 Object.defineProperty(window,"YUSVL_ADMIN",{value:Object.freeze({isUnlocked:()=>unlocked}),writable:false,configurable:false});
 async function verify(value){
  if(!globalThis.crypto?.subtle)throw new Error("이 브라우저에서는 암호 확인 기능을 사용할 수 없습니다. Chrome 또는 HTTPS에서 열어 주세요.");
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(value),"PBKDF2",false,["deriveBits"]);
  const actual=new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:toBytes(saltHex),iterations},key,256));
  const target=toBytes(expected);let diff=0;for(let i=0;i<target.length;i++)diff|=target[i]^actual[i];
  return diff===0;
 }
 dialog.addEventListener("cancel",e=>e.preventDefault());
 form.addEventListener("submit",async e=>{
  e.preventDefault();if(unlocked||submit.disabled)return;submit.disabled=true;error.textContent="확인 중…";
  try{
   if(!await verify(password.value)){error.textContent="비밀번호가 일치하지 않습니다.";password.value="";password.focus();return;}
   unlocked=true;password.value="";error.textContent="";dialog.close();workspace.hidden=false;document.dispatchEvent(new Event("yusvl-admin-unlocked"));
  }catch(e){error.textContent=e.message||"비밀번호 확인에 실패했습니다."}finally{submit.disabled=false;}
 });
 document.getElementById("logout").addEventListener("click",()=>{if(confirm("편집 화면을 잠글까요? 저장하지 않은 변경사항은 사라집니다.")){unlocked=false;workspace.hidden=true;location.reload();}});
 dialog.showModal();
})();
