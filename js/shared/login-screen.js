import { signInWithRolePin, finishFirstPinSetup, activatePinSession } from "./pin-auth.js";

export function createLoginScreen({main,state,T,roleNames,iconSvg,render,toast,APP_CONFIG,authenticateHeadMaster,sendPortalPasswordReset,roleLoginViews}) {
 function login(){
  const role=roleNames[state.role],view=roleLoginViews[state.role]({T,state}),community=view.kind==="community";
  const meta={
   hm:{kicker:"SCHOOL LEADERSHIP",title:T("ప్రధానోపాధ్యాయుల ప్రవేశం","Head Master Access"),note:T("పాఠశాల నిర్వహణకు సురక్షిత ప్రవేశం.","Secure access for school leadership.")},
   teacher:{kicker:"TEACHING & LEARNING",title:T("ఉపాధ్యాయుల ప్రవేశం","Teacher Login"),note:T("మీ తరగతులు, బోధన, విద్యార్థుల పురోగతికి ఒకే వేదిక.","Your workspace for classes, teaching and student progress.")},
   parent:{kicker:"FAMILY & SCHOOL",title:T("తల్లిదండ్రుల ప్రవేశం","Parent Login"),note:T("మీ పిల్లల పాఠశాల ప్రయాణాన్ని దగ్గరగా తెలుసుకోండి.","Stay connected with your child's school journey.")},
   community:{kicker:"SCHOOL COMMUNITY",title:T("పూర్వ విద్యార్థులు & ప్రోత్సాహకులు","Alumni & Sponsors"),note:T("మీ పాఠశాలతో అనుబంధం కొనసాగించండి.","Stay connected with your school.")}
  }[state.role]||{};
  const title=view.title||meta.title||T(role[0]+" లాగిన్",role[1]+" Login");
  const isHm=state.role==="hm";
  const show=(message,type="error")=>{const el=main.querySelector("#loginAlert");if(el){el.hidden=false;el.dataset.type=type;el.textContent=message}};
  const clear=()=>{const el=main.querySelector("#loginAlert");if(el){el.hidden=true;el.textContent="";el.dataset.type=""}};
  const safeError=e=>{
   const code=e?.code||"";
   if(code.includes("resource-exhausted"))return T("చాలా ప్రయత్నాలు జరిగాయి. 15 నిమిషాల తర్వాత మళ్లీ ప్రయత్నించండి.","Too many attempts. Please try again in 15 minutes.");
   if(code.includes("unavailable")||code.includes("network")||code.includes("deadline-exceeded"))return T("ఇంటర్నెట్ కనెక్షన్‌ను పరిశీలించి మళ్లీ ప్రయత్నించండి.","Connection issue. Please check your internet and try again.");
   if(code.includes("permission-denied"))return T("ఈ ఖాతాకు అనుమతి లేదు. పాఠశాల నిర్వాహకులను సంప్రదించండి.","This account is not authorized. Please contact your school administrator.");
   if(code.includes("unauthenticated"))return T("మళ్లీ Login చేసి ప్రయత్నించండి.","Please sign in again and retry.");
   if(code.includes("failed-precondition"))return T("ఈ ఖాతా ఇంకా సిద్ధంగా లేదు లేదా నిలిపివేయబడింది. పాఠశాలను సంప్రదించండి.","This account is not ready or has been disabled. Please contact the school.");
   return T("Login వివరాలు సరిపోలలేదు. మళ్లీ పరిశీలించండి.","Login details did not match. Please check and try again.");
  };
  const image=APP_CONFIG.schoolImage||"assets/branding/school/school-building.jpg";
  main.innerHTML='<div class="backline role-login-backline"><button class="btn secondary" id="backWelcome">← '+T("వెనక్కి","Back to Home")+'</button><span class="pill">'+T(role[0],role[1])+'</span></div>'+
   '<section class="role-login-layout login-unified" data-role="'+state.role+'" aria-label="'+title+'"><section class="role-login-panel"><div class="role-login-panel-heading">'+
   '<img class="login-hero-image" src="'+image+'" alt="'+(APP_CONFIG.schoolName||T("పాఠశాల","School"))+' '+T("భవనం","building")+'">'+
   '<span class="role-login-panel-kicker">'+(meta.kicker||"DIGITAL MANA BADI")+'</span><h2>'+T("స్వాగతం","Welcome")+'</h2>'+
   '<p class="login-role-quote">“'+(meta.note||"")+'”</p><h3 class="login-role-heading">'+title+'</h3><p>'+view.description+'</p>'+
   '</div><div class="role-login-alert" id="loginAlert" role="alert" aria-live="assertive" hidden></div>'+view.formMarkup+
   (community?'<div class="link-row"><button type="button" class="text-link" id="communityHelp">'+T("Account సహాయం కావాలా?","Need account help?")+'</button></div>':
   '<div class="link-row"><button type="button" class="text-link" id="forgotAccess">'+(isHm?T("Password మర్చిపోయారా?","Forgot Password?"):T("PIN మర్చిపోయారా?","Forgot PIN?"))+'</button></div>')+
   '</section></section>';
  main.querySelector("#backWelcome").onclick=()=>{state.role=null;state.authenticated=false;localStorage.removeItem("gim_role");localStorage.removeItem("gim_authenticated");state.view="welcome";render()};
  if(community){
   main.querySelector("#communityRegister").onclick=()=>{state.view="communityRegister";render()};
   main.querySelector("#communityHelp").onclick=()=>show(T("Alumni / Sponsor నమోదు అభ్యర్థనను Head Master ఆమోదించిన తర్వాతే ఖాతా అందుబాటులో ఉంటుంది.","Alumni / Sponsor access is provided after Head Master approval."),"info");
   return;
  }
  if(state.role==="parent")main.querySelector("#startLink").onclick=()=>show(T("మీ Parent ID కోసం Head Master లేదా పాఠశాల కార్యాలయాన్ని సంప్రదించండి.","Please contact the Head Master or school office to receive your Parent ID."),"info");
  main.querySelector("#forgotAccess").onclick=async()=>{
   clear();
   if(!isHm){show(T("మీ PIN మర్చిపోయినట్లయితే Head Masterను సంప్రదించి PIN reset చేయించుకోండి.","If you forgot your PIN, contact the Head Master to reset it."),"info");return;}
   const email=main.querySelector("#loginId").value.trim();
   if(!email){show(T("ముందుగా మీ అధికారిక Email నమోదు చేయండి.","Enter your official email first."),"warning");return;}
   const b=main.querySelector("#forgotAccess");b.disabled=true;
   try{await sendPortalPasswordReset(email);show(T("Password Reset లింక్ పంపబడింది. Inbox / Spam పరిశీలించండి.","Password reset link sent. Check your inbox and spam folder."),"success")}
   catch(e){show(safeError(e))}
   finally{b.disabled=false}
  };
  const finishLogin=async(token)=>{
   await activatePinSession(token);
   state.loginAttempts={};
   state.authenticated=true;
   state.userProfile={role:state.role};
   localStorage.setItem("gim_role",state.role);
   localStorage.setItem("gim_authenticated","true");
   state.view="dashboard";render();
  };
  const runPinLogin=async()=>{
   clear();
   const id=main.querySelector("#loginId").value.trim();
   const pin=main.querySelector("#loginPin").value;
   if(!id||!/^[0-9]{4}$/.test(pin)){show(T("సరైన ID మరియు 4 అంకెల PIN నమోదు చేయండి.","Enter a valid ID and a 4-digit PIN."),"warning");return;}
   const button=main.querySelector("#loginGo");button.disabled=true;button.textContent=T("ధృవీకరిస్తోంది…","Verifying…");
   try{
    const result=await signInWithRolePin(state.role,id,pin);
    if(result.requiresPinSetup){
     showFirstPinSetup(id,pin);
     return;
    }
    await finishLogin(result.customToken);
   }catch(e){show(safeError(e))}
   finally{const b=main.querySelector("#loginGo");if(b){b.disabled=false;b.textContent=T("ప్రవేశించండి","Sign In")}}
  };
  function showFirstPinSetup(id,temporaryPin){
   const panel=main.querySelector(".role-login-panel");
   const roleLabel=state.role==="teacher"?"Teacher":"Parent";
   panel.innerHTML='<div class="role-login-panel-heading"><span class="role-login-panel-kicker">FIRST TIME LOGIN</span><h3 class="login-role-heading">'+T("మీ వ్యక్తిగత PIN సెట్ చేయండి","Create your personal PIN")+'</h3><p>'+T("పాఠశాల ఇచ్చిన తాత్కాలిక PIN తర్వాత మీకు నచ్చిన కొత్త 4 అంకెల PIN నమోదు చేయండి.","Replace the temporary PIN provided by the school with your own 4-digit PIN.")+'</p></div><div class="role-login-alert" id="loginAlert" role="alert" aria-live="assertive" hidden></div><div class="field"><label for="newPin">'+T("కొత్త 4 అంకెల PIN","New 4-digit PIN")+'</label><input id="newPin" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" placeholder="••••"></div><div class="field"><label for="confirmPin">'+T("PIN మళ్లీ నమోదు చేయండి","Confirm PIN")+'</label><input id="confirmPin" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" placeholder="••••"></div><button class="btn full role-login-submit" id="savePin">'+T("PIN సేవ్ చేయండి","Save PIN")+'</button>';
   const save=panel.querySelector("#savePin");
   save.onclick=async()=>{
    const newPin=panel.querySelector("#newPin").value,confirm=panel.querySelector("#confirmPin").value;
    if(!/^[0-9]{4}$/.test(newPin)||newPin!==confirm){show(T("రెండు చోట్లా ఒకే 4 అంకెల PIN నమోదు చేయండి.","Enter the same 4-digit PIN in both fields."),"warning");return}
    save.disabled=true;save.textContent=T("సేవ్ చేస్తోంది…","Saving…");
    try{const result=await finishFirstPinSetup(state.role,id,temporaryPin,newPin);await finishLogin(result.customToken)}
    catch(e){show(safeError(e));save.disabled=false;save.textContent=T("PIN సేవ్ చేయండి","Save PIN")}
   };
  }
  main.querySelector("#loginGo").onclick=async()=>{
   clear();
   const id=main.querySelector("#loginId").value.trim(),password=main.querySelector("#loginPin").value;
   if(!id||!password){show(T("దయచేసి అవసరమైన వివరాలు నమోదు చేయండి.","Please enter the required details."),"warning");return}
   if(!isHm){await runPinLogin();return}
   const b=main.querySelector("#loginGo");b.disabled=true;b.textContent=T("ధృవీకరిస్తోంది…","Verifying…");
   try{
    const result=await authenticateHeadMaster(id,password);state.loginAttempts={};state.headMasterProfile=result.profile;state.authenticated=true;
    localStorage.setItem("gim_role","hm");localStorage.setItem("gim_authenticated","true");state.view="dashboard";render();
   }catch(e){show(safeError(e));b.disabled=false;b.textContent=T("ప్రవేశించండి","Sign In")}
  };
  for(const input of main.querySelectorAll("#loginId,#loginPin"))input.addEventListener("keydown",e=>{if(e.key==="Enter")main.querySelector("#loginGo")?.click()});
 }
 return {render:login};
}
