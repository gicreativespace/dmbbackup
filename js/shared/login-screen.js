// Digital Mana Badi — clean login foundation.
// Authentication is intentionally disabled at this stage.
// Each role login will be implemented and tested one at a time.

export function createLoginScreen({main,state,T,roleNames,render,APP_CONFIG}) {
  function login() {
    const role = state.role || "hm";
    const roleName = roleNames[role] || ["ప్రవేశం","Login"];
    const roleTitle = T(roleName[0], roleName[1]);
    const schoolName = APP_CONFIG?.schoolName || T("పాఠశాల","School");
    const logo = "./assets/branding/digital-mana-badi-logo.png";

    main.innerHTML =
      '<div class="backline role-login-backline">' +
        '<button class="btn secondary" id="backWelcome" type="button">← ' + T("వెనక్కి","Back to Home") + '</button>' +
        '<span class="pill">DIGITAL MANA BADI</span>' +
      '</div>' +
      '<section class="role-login-layout login-unified" data-role="' + role + '" aria-label="' + roleTitle + ' login">' +
        '<section class="role-login-panel">' +
          '<div class="role-login-panel-heading">' +
            '<img class="login-hero-image login-hero-image--logo" src="' + logo + '" alt="Digital Mana Badi" loading="eager">' +
            '<span class="role-login-panel-kicker">DIGITAL MANA BADI</span>' +
            '<h2>' + T("స్వాగతం","Welcome") + '</h2>' +
            '<h3 class="login-role-heading">' + roleTitle + '</h3>' +
            '<p>' + schoolName + '</p>' +
          '</div>' +
          '<div class="role-login-alert" id="loginAlert" role="status" aria-live="polite">' +
            T("ప్రవేశ వ్యవస్థను కొత్తగా రూపొందిస్తున్నాము. ప్రతి Loginను ఒక్కొక్కటిగా సిద్ధం చేస్తాము.","The login system is being rebuilt. Each role login will be added and tested one at a time.") +
          '</div>' +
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
  }
  return { render: login };
}
