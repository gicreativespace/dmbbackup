import { db } from "../firebase-client.js";
import {
  addDoc, collection, doc, getDocs, query, serverTimestamp, updateDoc, where
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const safe = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

function currentAcademicYear() {
  const now = new Date();
  const start = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return `${start}-${String(start + 1).slice(-2)}`;
}

export function renderClassManagement({ main, state, T, APP_CONFIG, escapeHtml = safe }) {
  const profile = state.headMasterProfile || {};
  const schoolId = String(profile.schoolId || "").trim();
  const defaultYear = String(profile.school?.academicYear || APP_CONFIG.academicYear || currentAcademicYear());

  main.innerHTML = `
    <div class="backline">
      <button class="btn secondary" id="classBack">${T("← డాష్‌బోర్డ్", "← Dashboard")}</button>
      <span class="pill">${T("తరగతుల నిర్వహణ", "Class Management")}</span>
    </div>
    <section class="card module-detail class-management">
      <h2>${T("తరగతుల నిర్వహణ", "Class Management")}</h2>
      <p>${T("పాఠశాలలో 1వ తరగతి నుంచి 5వ తరగతి వరకు మాత్రమే ఉంటాయి. ప్రతి తరగతికి Sections నిర్వహించండి.", "This school supports Classes 1 to 5 only. Manage sections under each class.")}</p>
      <form id="classForm" class="class-form">
        <div class="field">
          <label for="classLevel">${T("తరగతి", "Class")}</label>
          <select id="classLevel" required>
            <option value="1">${T("1వ తరగతి", "Class 1")}</option>
            <option value="2">${T("2వ తరగతి", "Class 2")}</option>
            <option value="3">${T("3వ తరగతి", "Class 3")}</option>
            <option value="4">${T("4వ తరగతి", "Class 4")}</option>
            <option value="5">${T("5వ తరగతి", "Class 5")}</option>
          </select>
        </div>
        <div class="field">
          <label for="classSection">${T("సెక్షన్", "Section")}</label>
          <input id="classSection" type="text" maxlength="4" required placeholder="A" autocomplete="off">
        </div>
        <div class="field">
          <label for="classAcademicYear">${T("విద్యా సంవత్సరం", "Academic Year")}</label>
          <input id="classAcademicYear" type="text" maxlength="9" required value="${safe(defaultYear)}" placeholder="2026-27">
        </div>
        <button class="btn full" id="classSave" type="submit">${T("తరగతిని చేర్చండి", "Add Class Section")}</button>
      </form>
      <div id="classMessage" class="class-message" role="status" aria-live="polite"></div>
      <div class="section-head"><div><h3>${T("పాఠశాల తరగతులు", "School Classes")}</h3><p>${T("సక్రియంగా ఉన్న తరగతులు మరియు సెక్షన్లు", "Active classes and sections")}</p></div></div>
      <div id="classList" class="class-list"><div class="demo-note">${T("వివరాలు లోడ్ అవుతున్నాయి…", "Loading class sections…")}</div></div>
      <p class="demo-note">${T("1–5 తరగతుల పరిమితి స్థిరంగా ఉంటుంది. అవసరమైన Sections మాత్రమే Head Master చేర్చగలరు.", "The Class 1–5 range is fixed. Only the Head Master can add the required sections.")}</p>
    </section>
  `;

  main.querySelector("#classBack").onclick = () => {
    state.view = "dashboard";
    renderDashboard();
  };

  const form = main.querySelector("#classForm");
  const saveButton = main.querySelector("#classSave");
  const message = main.querySelector("#classMessage");
  const list = main.querySelector("#classList");

  function showMessage(text, type = "error") {
    message.textContent = text;
    message.dataset.type = type;
  }

  function renderDashboard() {
    if (typeof state.render === "function") state.render();
    else document.dispatchEvent(new CustomEvent("dmb:render-dashboard"));
  }

  async function loadClasses() {
    if (!schoolId) {
      list.innerHTML = `<div class="demo-note">${T("Head Master ఖాతాలో School ID లేదు. GI Super Admin ద్వారా పాఠశాల వివరాలు సరిచేయించండి.", "School ID is missing from the Head Master profile. Ask GI Super Admin to correct the school details.")}</div>`;
      saveButton.disabled = true;
      return [];
    }
    try {
      const q = query(collection(db, "classes"), where("schoolId", "==", schoolId));
      const snapshot = await getDocs(q);
      const records = snapshot.docs.map(item => ({ id: item.id, ...item.data() }))
        .sort((a, b) => Number(a.classLevel) - Number(b.classLevel) || String(a.section).localeCompare(String(b.section)));
      const active = records.filter(item => item.status !== "inactive");
      if (!active.length) {
        list.innerHTML = `<div class="demo-note">${T("ఇంకా తరగతులు నమోదు కాలేదు. పై ఫారమ్ ద్వారా ప్రారంభించండి.", "No class sections yet. Add the first section using the form above.")}</div>`;
      } else {
        list.innerHTML = active.map(item => `
          <article class="detail-row class-row">
            <span class="detail-icon">${safe(item.classLevel)}</span>
            <div><strong>${T("తరగతి", "Class")} ${safe(item.classLevel)} – ${safe(item.section)}</strong><small>${T("విద్యా సంవత్సరం", "Academic Year")}: ${safe(item.academicYear || defaultYear)}</small></div>
            <button type="button" class="text-link class-disable" data-id="${safe(item.id)}">${T("నిలిపివేయి", "Deactivate")}</button>
          </article>`).join("");
        list.querySelectorAll(".class-disable").forEach(button => {
          button.onclick = async () => {
            if (!confirm(T("ఈ సెక్షన్‌ను నిలిపివేయాలా?", "Deactivate this section?"))) return;
            button.disabled = true;
            try {
              await updateDoc(doc(db, "classes", button.dataset.id), {
                status: "inactive", updatedAt: serverTimestamp()
              });
              showMessage(T("సెక్షన్ నిలిపివేయబడింది.", "Section deactivated."), "success");
              await loadClasses();
            } catch (error) {
              showMessage(T("మార్పు సేవ్ కాలేదు. అనుమతులు లేదా కనెక్షన్ పరిశీలించండి.", "Could not save the change. Check permissions and connection."));
              button.disabled = false;
            }
          };
        });
      }
      return records;
    } catch (error) {
      list.innerHTML = `<div class="demo-note">${T("తరగతుల వివరాలు లోడ్ కాలేదు. Firestore Rules మరియు ఇంటర్నెట్ కనెక్షన్ పరిశీలించండి.", "Could not load classes. Check Firestore Rules and internet connection.")}</div>`;
      return [];
    }
  }

  form.onsubmit = async event => {
    event.preventDefault();
    if (!schoolId) {
      showMessage(T("School ID అందుబాటులో లేదు. పాఠశాల సెట్టింగ్స్ సరిచేయాలి.", "School ID is unavailable. School setup must be corrected."));
      return;
    }
    const classLevel = Number(main.querySelector("#classLevel").value);
    const section = main.querySelector("#classSection").value.trim().toUpperCase();
    const academicYear = main.querySelector("#classAcademicYear").value.trim();
    if (![1, 2, 3, 4, 5].includes(classLevel)) {
      showMessage(T("1 నుంచి 5 తరగతులలో ఒకదాన్ని ఎంచుకోండి.", "Select a class from 1 to 5."));
      return;
    }
    if (!/^[A-Z0-9]{1,4}$/.test(section)) {
      showMessage(T("Sectionలో 1–4 ఆంగ్ల అక్షరాలు లేదా సంఖ్యలు మాత్రమే నమోదు చేయండి.", "Enter 1–4 English letters or numbers for the section."));
      return;
    }
    if (!/^\d{4}-\d{2}$/.test(academicYear)) {
      showMessage(T("విద్యా సంవత్సరం 2026-27 రూపంలో నమోదు చేయండి.", "Enter the academic year in 2026-27 format."));
      return;
    }

    saveButton.disabled = true;
    saveButton.textContent = T("సేవ్ అవుతోంది…", "Saving…");
    try {
      const q = query(collection(db, "classes"), where("schoolId", "==", schoolId));
      const snapshot = await getDocs(q);
      const duplicate = snapshot.docs.some(item => {
        const data = item.data();
        return data.status !== "inactive" &&
          Number(data.classLevel) === classLevel &&
          String(data.section || "").toUpperCase() === section &&
          String(data.academicYear || "") === academicYear;
      });
      if (duplicate) {
        showMessage(T("ఈ తరగతి / సెక్షన్ ఈ విద్యా సంవత్సరానికి ఇప్పటికే ఉంది.", "This class section already exists for the selected academic year."));
        return;
      }
      await addDoc(collection(db, "classes"), {
        schoolId, classLevel, section, academicYear,
        status: "active",
        createdBy: profile.uid,
        createdAt: serverTimestamp()
      });
      form.reset();
      main.querySelector("#classAcademicYear").value = academicYear;
      showMessage(T("తరగతి సెక్షన్ విజయవంతంగా చేర్చబడింది.", "Class section added successfully."), "success");
      await loadClasses();
    } catch (error) {
      showMessage(T("తరగతి సేవ్ కాలేదు. Firestore Rules మరియు Head Master అనుమతులు పరిశీలించండి.", "Could not save the class. Check Firestore Rules and Head Master permissions."));
    } finally {
      saveButton.disabled = false;
      saveButton.textContent = T("తరగతిని చేర్చండి", "Add Class Section");
    }
  };

  loadClasses();
}
