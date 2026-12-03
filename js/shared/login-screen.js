// Digital Mana Badi — role-by-role login implementation.
// Head Master is the first enabled role. Other role logins remain locked.

export function createLoginScreen({
  main, state, T, roleNames, render, APP_CONFIG,
  authenticateHeadMaster, sendPortalPasswordReset, sendHeadMasterVerification
}) {
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[char]));

  function login() {
    const role = state.role || "hm";
    const roleName = roleNames[role] || ["ప్రవేశం","Login"];
    const roleTitle = T(roleName[0], roleName[1]);
    const schoolName = APP_CONFIG?.schoolName || T("పాఠశాల","School");
    const isHeadMaster = role === "hm";

    main.innerHTML =
      '<div class="backline role-login-backline">' +
        '<button class="btn secondary" id="backWelcome" type="button">← ' + T("వెనక్కి","Back to Home") + '</button>' +
        '<span class="pill">DIGITAL MANA BADI</span>' +
      '</div>' +
      '<section class="role-login-layout login-unified" data-role="' + escapeHtml(role) + '" aria-label="' + escapeHtml(roleTitle) + ' login">' +
        '<section class="role-login-panel">' +
          '<div class="role-login-panel-heading">' +
            '<img class="login-hero-image login-hero-image--logo" src="./assets/branding/digital-mana-badi-logo.png" alt="Digital Mana Badi" loading="eager">' +
            '<span class="role-login-panel-kicker">DIGITAL MANA BADI</span>' +
            '<h2>' + T("స్వాగతం","Welcome") + '</h2>' +
            '<h3 class="login-role-heading">' + escapeHtml(roleTitle) + '</h3>' +
            '<p>' + escapeHtml(schoolName) + '</p>' +
          '</div>' +
          (isHeadMaster
            ? '<form id="headMasterLoginForm" novalidate>' +
                '<div class="role-login-alert" id="loginAlert" role="alert" aria-live="polite" hidden></div>' +
                '<div class="field"><label for="hmEmail">' + T("నమోదిత ఇమెయిల్","Registered Email") + '</label><input id="hmEmail" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="' + T("మీ ఇమెయిల్ నమోదు చేయండి","Enter your email address") + '" required></div>' +
                '<div class="field"><label for="hmPassword">' + T("పాస్‌వర్డ్","Password") + '</label><input id="hmPassword" name="password" type="password" autocomplete="current-password" placeholder="' + T("మీ పాస్‌వర్డ్ నమోదు చేయండి","Enter your password") + '" required></div>' +
                '<button class="btn full role-login-submit" id="hmSignIn" type="submit">' + T("ప్రవేశించండి","Sign In") + '</button>' +
                '<div class="link-row"><button type="button" class="text-link" id="hmResendVerification">' + T("ధృవీకరణ ఇమెయిల్ మళ్లీ పంపండి","Resend Verification Email") + '</button></div>' +
                '<div class="link-row"><button type="button" class="text-link" id="hmForgotPassword">' + T("పాస్‌వర్డ్ మర్చిపోయారా?","Forgot Password?") + '</button></div>' +
              '</form>'
            : '<div class="role-login-alert" role="status">' +
                T("ఈ Login ఇంకా ప్రారంభించలేదు. ముందుగా ప్రధానోపాధ్యాయుల Login పూర్తి చేస్తున్నాము.","This login is not enabled yet. We are setting up Head Master login first.") +
              '</div>') +
        '</section>' +
      '</section>';

    main.querySelector("#backWelcome").onclick = () => {
      state.role = null;
      state.authenticated = false;
      state.view = "welcome";
      localStorage.removeItem("gim_role");
      localStorage.removeItem("gim_authenticated");
      render();
    };

    if (!isHeadMaster) return;

    const form = main.querySelector("#headMasterLoginForm");
    const emailInput = main.querySelector("#hmEmail");
    const passwordInput = main.querySelector("#hmPassword");
    const submit = main.querySelector("#hmSignIn");
    const alertBox = main.querySelector("#loginAlert");
    const showMessage = (message, type = "error") => {
      alertBox.hidden = false;
      alertBox.dataset.type = type;
      alertBox.textContent = message;
    };
    const clearMessage = () => {
      alertBox.hidden = true;
      alertBox.textContent = "";
      alertBox.dataset.type = "";
    };

    form.addEventListener("submit", async event => {
      event.preventDefault();
      clearMessage();
      const email = emailInput.value.trim();
      const password = passwordInput.value;
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showMessage(T("సరైన ఇమెయిల్ చిరునామా నమోదు చేయండి.","Please enter a valid email address."), "warning");
        emailInput.focus();
        return;
      }
      if (!password) {
        showMessage(T("పాస్‌వర్డ్ నమోదు చేయండి.","Please enter your password."), "warning");
        passwordInput.focus();
        return;
      }

      submit.disabled = true;
      submit.textContent = T("ప్రవేశిస్తోంది…","Signing in…");
      try {
        const result = await authenticateHeadMaster(email, password);
        state.role = "hm";
        state.authenticated = true;
        state.headMasterProfile = result.profile;
        state.userProfile = { role: "headmaster", uid: result.profile.uid, email: result.profile.email || email };
        state.view = "login";
        passwordInput.value = "";
        showMessage(T("ప్రధానోపాధ్యాయుల Login విజయవంతమైంది. తదుపరి దశలో Dashboard రూపొందిస్తాము.","Head Master login successful. We will build the dashboard in the next step."), "success");
        submit.disabled = true;
        submit.textContent = T("Login విజయవంతమైంది","Login Successful");
      } catch (error) {
        const code = error?.code || "";
        let message = T("ప్రవేశం సాధ్యం కాలేదు. వివరాలు పరిశీలించి మళ్లీ ప్రయత్నించండి.","Unable to sign in. Check your details and try again.");
        if (code === "auth/invalid-credential" || code === "auth/user-not-found" || code === "auth/wrong-password") {
          message = T("ఇమెయిల్ లేదా పాస్‌వర్డ్ సరిపోలలేదు.","The email or password is incorrect.");
        } else if (code === "email-not-verified") {
          message = T("మీ ఇమెయిల్ ఇంకా ధృవీకరించబడలేదు. ముందుగా ఇమెయిల్ Verify చేయండి.","Your email is not verified yet. Please verify it first.");
        } else if (String(error?.message).includes("HM_PROFILE_MISSING")) {
          message = T("ఈ ఖాతాకు Head Master అనుమతి లేదు. పాఠశాల నిర్వాహకుడిని సంప్రదించండి.","This account is not registered as the active Head Master. Contact the school administrator.");
        } else if (String(error?.message).includes("HM_PROFILE_INACTIVE")) {
          message = T("Head Master ఖాతా Activeలో లేదు. పాఠశాల నిర్వాహకుడిని సంప్రదించండి.","The Head Master account is not active. Contact the school administrator.");
        } else if (code === "auth/too-many-requests") {
          message = T("చాలా ప్రయత్నాలు జరిగాయి. కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.","Too many attempts. Please try again later.");
        } else if (code === "auth/network-request-failed") {
          message = T("ఇంటర్నెట్ కనెక్షన్ పరిశీలించండి.","Please check your internet connection.");
        }
        showMessage(message);
        submit.disabled = false;
        submit.textContent = T("ప్రవేశించండి","Sign In");
      }
    });

    main.querySelector("#hmResendVerification").onclick = async () => {
      clearMessage();
      const email = emailInput.value.trim();
      const password = passwordInput.value;
      if (!email || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
        showMessage(T("ముందుగా సరైన నమోదిత ఇమెయిల్ నమోదు చేయండి.","Enter your registered email address first."), "warning");
        emailInput.focus();
        return;
      }
      if (!password) {
        showMessage(T("ధృవీకరణ లింక్ పంపడానికి మీ ప్రస్తుత పాస్‌వర్డ్ నమోదు చేయండి.","Enter your current password to send the verification link."), "warning");
        passwordInput.focus();
        return;
      }
      const button = main.querySelector("#hmResendVerification");
      button.disabled = true;
      button.textContent = T("పంపిస్తోంది…","Sending…");
      try {
        const result = await sendHeadMasterVerification(email, password);
        showMessage(
          result.alreadyVerified
            ? T("ఈ ఇమెయిల్ ఇప్పటికే ధృవీకరించబడింది. ఇప్పుడు Login చేయండి.","This email is already verified. You can sign in now.")
            : T("ధృవీకరణ లింక్ మీ ఇమెయిల్‌కు పంపబడింది. Inbox లేదా Spam పరిశీలించండి.","A verification link has been sent. Check your Inbox or Spam folder."),
          "success"
        );
      } catch (error) {
        const message = String(error?.message || "");
        if (error?.code === "auth/invalid-credential" || error?.code === "auth/wrong-password") {
          showMessage(T("పాస్‌వర్డ్ సరిపోలలేదు. మళ్లీ పరిశీలించండి.","The password is incorrect. Please check it and try again."));
        } else if (message.includes("HM_PROFILE_MISSING") || message.includes("HM_PROFILE_INACTIVE")) {
          showMessage(T("ఈ ఖాతాకు Active Head Master అనుమతి లేదు.","This account does not have active Head Master authorization."));
        } else if (error?.code === "auth/too-many-requests") {
          showMessage(T("చాలా ప్రయత్నాలు జరిగాయి. కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.","Too many attempts. Please try again later."));
        } else {
          showMessage(T("ధృవీకరణ ఇమెయిల్ పంపలేకపోయాము. కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.","Could not send the verification email. Please try again shortly."));
        }
      } finally {
        button.disabled = false;
        button.textContent = T("ధృవీకరణ ఇమెయిల్ మళ్లీ పంపండి","Resend Verification Email");
      }
    };

    main.querySelector("#hmForgotPassword").onclick = async () => {
      clearMessage();
      const email = emailInput.value.trim();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showMessage(T("ముందుగా మీ నమోదిత ఇమెయిల్ నమోదు చేయండి.","Enter your registered email address first."), "warning");
        emailInput.focus();
        return;
      }
      const button = main.querySelector("#hmForgotPassword");
      button.disabled = true;
      button.textContent = T("పంపిస్తోంది…","Sending…");
      try {
        await sendPortalPasswordReset(email);
        showMessage(T("ఖాతా నమోదై ఉంటే Password Reset సూచనలు ఇమెయిల్‌కు పంపబడతాయి.","If the account exists, password reset instructions will be sent to the email address."), "success");
      } catch {
        showMessage(T("Password Reset అభ్యర్థన పూర్తి కాలేదు. మళ్లీ ప్రయత్నించండి.","Could not complete the password reset request. Please try again."));
      } finally {
        button.disabled = false;
        button.textContent = T("పాస్‌వర్డ్ మర్చిపోయారా?","Forgot Password?");
      }
    };
  }

  return { render: login };
}
