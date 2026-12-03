import { createPinAccount } from "../shared/pin-auth.js";

export function renderLoginAccountManagement({main,state,T,role}) {
 const isParent=role==="parent";
 const title=isParent?T("Parent Login ఖాతా","Parent Login Account"):T("Teacher Login ఖాతా","Teacher Login Account");
 const help=isParent
  ?T("విద్యార్థి ఇప్పటికే Students collectionలో ఉండాలి. ఒక విద్యార్థికి ఒక Parent ఖాతా మాత్రమే సృష్టించండి.","The student must already exist in the Students collection. Create only one Parent account per student.")
  :T("కొత్త Teacher ID మరియు తాత్కాలిక 4 అంకెల PIN ఆటోమేటిక్‌గా సృష్టించబడతాయి.","A new Teacher ID and temporary 4-digit PIN will be generated automatically.");
 main.innerHTML=`<div class="backline"><button class="btn secondary" id="accountBack">← ${T("Dashboard","Dashboard")}</button><span class="pill">${T("LOGIN ACCOUNTS","LOGIN ACCOUNTS")}</span></div>
 <section class="card module-detail"><h2>${title}</h2><p>${help}</p>
 <div class="role-login-alert" id="accountAlert" role="alert" aria-live="polite" hidden></div>
 <form id="pinAccountForm">
  <div class="field"><label for="accountName">${T("పూర్తి పేరు","Full Name")}</label><input id="accountName" type="text" maxlength="100" required placeholder="${T("పేరు నమోదు చేయండి","Enter full name")}"></div>
  <div class="field"><label for="accountMobile">${T("మొబైల్ నంబర్","Mobile Number")}</label><input id="accountMobile" type="tel" inputmode="numeric" maxlength="10" pattern="[0-9]{10}" required placeholder="10-digit mobile number"></div>
  ${isParent?`<div class="field"><label for="studentId">${T("Student ID","Student ID")}</label><input id="studentId" type="text" maxlength="80" required placeholder="${T("విద్యార్థి ID నమోదు చేయండి","Enter existing Student ID")}"></div>`:""}
  <button class="btn full role-login-submit" id="createPinAccount" type="submit">${T("Login ID సృష్టించండి","Create Login ID")}</button>
 </form>
 <div id="newCredentials" hidden class="demo-note" style="margin-top:18px">
  <strong>${T("కొత్త Login వివరాలు — ఒక్కసారి మాత్రమే చూపబడతాయి","New login details — shown only once")}</strong>
  <p><span>${T("Login ID","Login ID")}:</span> <strong id="createdLoginId"></strong></p>
  <p><span>${T("తాత్కాలిక PIN","Temporary PIN")}:</span> <strong id="createdTempPin"></strong></p>
  <p>${T("మొదటి Loginలో వ్యక్తిగత PIN సెట్ చేయాలి. ఈ వివరాలను ఖాతాదారునికి సురక్షితంగా అందించండి.","The user must create a personal PIN on first login. Share these details with the account holder securely.")}</p>
  <button class="btn secondary" id="copyPinCredentials" type="button">${T("వివరాలు Copy చేయండి","Copy Details")}</button>
 </div></section>`;
 main.querySelector("#accountBack").onclick=()=>{state.view="dashboard";render()};
 const form=main.querySelector("#pinAccountForm"),button=main.querySelector("#createPinAccount"),alert=main.querySelector("#accountAlert");
 const show=(message,type="error")=>{alert.hidden=false;alert.dataset.type=type;alert.textContent=message};
 form.onsubmit=async event=>{
  event.preventDefault();alert.hidden=true;
  const displayName=main.querySelector("#accountName").value.trim();
  const mobile=main.querySelector("#accountMobile").value.replace(/\D/g,"");
  const studentId=isParent?main.querySelector("#studentId").value.trim():"";
  if(!displayName||!/^[0-9]{10}$/.test(mobile)){show(T("పేరు మరియు సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి.","Enter a name and a valid 10-digit mobile number."),"warning");return}
  button.disabled=true;button.textContent=T("సృష్టిస్తోంది…","Creating…");
  try{
   const result=await createPinAccount({role,displayName,mobile,studentId});
   main.querySelector("#createdLoginId").textContent=result.loginId;
   main.querySelector("#createdTempPin").textContent=result.temporaryPin;
   main.querySelector("#newCredentials").hidden=false;
   form.reset();
   show(T("Login ఖాతా విజయవంతంగా సృష్టించబడింది.","Login account created successfully."),"success");
  }catch(error){
   const code=error?.code||"";
   const message=code.includes("permission-denied")?T("Head Master అనుమతి అవసరం. మళ్లీ Login చేయండి.","Head Master permission is required. Please sign in again."):
    code.includes("failed-precondition")?T("విద్యార్థి రికార్డు కనిపించలేదు లేదా ఖాతా సృష్టించలేకపోయాం. Student ID పరిశీలించండి.","Student record was not found or the account could not be created. Check the Student ID."):
    T("ఖాతా సృష్టించలేకపోయాం. వివరాలు పరిశీలించి మళ్లీ ప్రయత్నించండి.","Could not create the account. Check the details and try again.");
   show(message);
  }finally{button.disabled=false;button.textContent=T("Login ID సృష్టించండి","Create Login ID")}
 };
 main.querySelector("#copyPinCredentials").onclick=async()=>{
  const text=`Digital Mana Badi Login\nLogin ID: ${main.querySelector("#createdLoginId").textContent}\nTemporary PIN: ${main.querySelector("#createdTempPin").textContent}\nChange your PIN on first login.`;
  try{await navigator.clipboard.writeText(text);show(T("Login వివరాలు Copy అయ్యాయి.","Login details copied."),"success")}
  catch{show(T("Copy సాధ్యం కాలేదు. వివరాలను జాగ్రత్తగా నమోదు చేసుకోండి.","Copy was unavailable. Please note the details securely."),"warning")}
 };
}
