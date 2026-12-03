export function getTeacherLoginView({T}) {
 return {
  kind:"credentials",
  description:T("మీకు కేటాయించిన Teacher ID మరియు 4 అంకెల PINతో ప్రవేశించండి.","Sign in with your assigned Teacher ID and 4-digit PIN."),
  formMarkup:'<div class="field"><label for="loginId">'+T("Teacher ID","Teacher ID")+'</label><input id="loginId" type="text" inputmode="text" autocomplete="username" autocapitalize="characters" spellcheck="false" placeholder="'+T("మీ Teacher ID నమోదు చేయండి","Enter your Teacher ID")+'" required></div><div class="field"><label for="loginPin">'+T("4 అంకెల PIN","4-digit PIN")+'</label><input id="loginPin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="current-password" placeholder="••••" required></div><button class="btn full role-login-submit" id="loginGo">'+T("ప్రవేశించండి","Sign In")+'</button>'
 };
}
