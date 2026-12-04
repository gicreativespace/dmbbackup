import { db } from "../firebase-client.js";
import {
  collection, doc, getDocs, getDoc, setDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const CLASS_NAMES = [1, 2, 3, 4, 5].map(n => `Class ${n}`);
const safe = value => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[c]));
const formatDob = value => {
  const digits = String(value || "").replace(/\D/g, "").slice(0, 8);
  return [digits.slice(0,2), digits.slice(2,4), digits.slice(4,8)].filter(Boolean).join("-");
};

export function renderClassManagement({ main, state, T, render }) {
  const t = (te, en) => T(te, en);
  main.innerHTML = `
    <div class="backline"><button class="btn secondary" id="classBack">← ${t("డాష్‌బోర్డ్","Dashboard")}</button><span class="pill">${t("తరగతుల నిర్వహణ","CLASS MANAGEMENT")}</span></div>
    <section class="card module-detail class-management">
      <h2>${t("తరగతి సృష్టించండి / మార్చండి","Create / Edit Class")}</h2>
      <p>${t("1 నుంచి 5 తరగతుల వరకు మాత్రమే. Sections, Academic Year ఉండవు.","Classes 1 to 5 only. No sections or academic year.")}</p>
      <form id="classForm" class="class-form">
        <div class="field"><label for="className">${t("తరగతి","Class")}</label><select id="className">${CLASS_NAMES.map(n=>`<option>${n}</option>`).join("")}</select></div>
        <div class="field"><label for="classStrength">${t("విద్యార్థుల సంఖ్య","Student Strength")}</label><input id="classStrength" type="number" min="1" max="100" required placeholder="ఉదా: 30"></div>
        <button class="btn secondary" type="button" id="generateRolls">${t("రోల్ నంబర్లు సృష్టించండి","Generate Roll Numbers")}</button>
        <div id="studentRows" class="class-list"></div>
        <button class="btn full" type="submit" id="saveClass">${t("తరగతిని సేవ్ చేయండి","Save Class")}</button>
      </form>
      <p id="classMessage" class="class-message" role="status"></p>
      <div class="section-head"><h3>${t("సృష్టించిన తరగతులు","Created Classes")}</h3></div>
      <div id="classList" class="class-list">${t("లోడ్ అవుతోంది…","Loading…")}</div>
    </section>`;
  const $ = selector => main.querySelector(selector);
  $("#classBack").onclick = () => { state.view = "dashboard"; render(); };
  let students = [];
  let editing = false;
  const message = (value, ok=false) => { $("#classMessage").textContent=value; $("#classMessage").dataset.type=ok?"success":"error"; };
  function drawStudents() {
    $("#studentRows").innerHTML = students.map((s,i)=>`
      <div class="detail-row student-edit-row">
        <strong>${s.roll}</strong>
        <input aria-label="Student ${s.roll} name" data-index="${i}" data-field="name" value="${safe(s.name)}" maxlength="100" placeholder="${t("విద్యార్థి పేరు","Student name")}" required>
        <input aria-label="Student ${s.roll} date of birth" data-index="${i}" data-field="dob" value="${safe(s.dob)}" maxlength="10" placeholder="DD-MM-YYYY" required>
      </div>`).join("");
    $("#studentRows").querySelectorAll("input").forEach(input=>{
      input.addEventListener("input",()=>{
        const i=Number(input.dataset.index), field=input.dataset.field;
        students[i][field]=field==="dob"?formatDob(input.value):input.value;
        if(field==="dob") input.value=students[i].dob;
      });
    });
  }
  function generate() {
    const count=Number($("#classStrength").value);
    if(!Number.isInteger(count)||count<1||count>100){message(t("విద్యార్థుల సంఖ్య 1–100 మధ్య ఉండాలి.","Enter a strength from 1 to 100."));return;}
    students=Array.from({length:count},(_,i)=>students[i]||({roll:String(i+1).padStart(2,"0"),name:"",dob:""}));
    students=students.map((s,i)=>({...s,roll:String(i+1).padStart(2,"0")}));
    drawStudents(); message(t("రోల్ నంబర్లు సిద్ధమయ్యాయి. విద్యార్థుల వివరాలు నమోదు చేయండి.","Roll numbers generated. Enter student details."),true);
  }
  $("#generateRolls").onclick=generate;
  async function loadList(){
    try{
      const snap=await getDocs(collection(db,"classes"));
      const records=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>Number(a.classLevel)-Number(b.classLevel));
      $("#classList").innerHTML=records.length?records.map(c=>`
        <article class="detail-row"><strong>${safe(c.className||`Class ${c.classLevel}`)}</strong><span>${Number(c.strength||c.students?.length||0)} ${t("విద్యార్థులు","students")}</span><button class="text-link" data-edit="${safe(c.id)}">${t("మార్చండి","Edit")}</button></article>`).join(""):t("ఇంకా తరగతులు సృష్టించలేదు.","No classes created yet.");
      $("#classList").querySelectorAll("[data-edit]").forEach(button=>button.onclick=()=>loadClass(button.dataset.edit));
    }catch(e){$("#classList").textContent=t("తరగతులు లోడ్ కాలేదు. Firestore Rules పరిశీలించండి.","Could not load classes. Check Firestore Rules.");}
  }
  async function loadClass(id){
    try{
      const snap=await getDoc(doc(db,"classes",id));
      if(!snap.exists())return;
      const data=snap.data();
      $("#className").value=data.className||`Class ${data.classLevel}`;
      students=Array.isArray(data.students)?data.students.map((s,i)=>({...s,roll:String(i+1).padStart(2,"0")})):[];
      $("#classStrength").value=students.length;
      editing=true; drawStudents(); message(t("తరగతి వివరాలు మార్చడానికి సిద్ధంగా ఉన్నాయి.","Class loaded for editing."),true);
      $("#classForm").scrollIntoView({behavior:"smooth",block:"start"});
    }catch(e){message(t("తరగతి వివరాలు తెరవలేకపోయాం.","Could not load this class."));}
  }
  $("#classForm").onsubmit=async event=>{
    event.preventDefault();
    const className=$("#className").value;
    if(!students.length) {message(t("ముందుగా Roll Numbers సృష్టించండి.","Generate roll numbers first."));return;}
    if(students.some(s=>!String(s.name||"").trim()||!/^\d{2}-\d{2}-\d{4}$/.test(s.dob||""))){message(t("ప్రతి విద్యార్థి పేరు, సరైన DOB నమోదు చేయండి.","Enter each student's name and DOB in DD-MM-YYYY format."));return;}
    const button=$("#saveClass");button.disabled=true;
    try{
      const classLevel=Number(className.replace("Class ",""));
      await setDoc(doc(db,"classes",className),{className,classLevel,strength:students.length,students:students.map(s=>({roll:s.roll,name:s.name.trim(),dob:s.dob})),status:"active",updatedAt:serverTimestamp(),...(editing?{}:{createdAt:serverTimestamp(),createdBy:state.headMasterProfile?.uid||null})},{merge:true});
      editing=false;message(t("తరగతి విజయవంతంగా సేవ్ అయింది.","Class saved successfully."),true);await loadList();
    }catch(e){message(t("సేవ్ కాలేదు. Firestore Rules / Permissions పరిశీలించండి.","Save failed. Check Firestore Rules and permissions."));}
    finally{button.disabled=false;}
  };
  loadList();
}
