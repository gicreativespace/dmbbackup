export function getHeadMasterLoginView({T}) {
 return {
  kind:"credentials",
  description:T("మీ నమోదిత మొబైల్ నంబర్ మరియు 4 అంకెల PINతో ప్రవేశించండి.","Sign in with your registered mobile number and 4-digit PIN."),
  formMarkup:'<div class="field"><label for="loginId">'+T("నమోదిత మొబైల్ నంబర్","Registered Mobile Number")+'</label><input id="loginId" type="tel" inputmode="numeric" maxlength="10" autocomplete="username" placeholder="'+T("10 అంకెల మొబైల్ నంబర్","10-digit mobile number")+'" required></div><div class="field"><label for="loginPin">'+T("4 అంకెల PIN","4-digit PIN")+'</label><input id="loginPin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="current-password" placeholder="••••" required></div><button class="btn full role-login-submit" id="loginGo">'+T("ప్రవేశించండి","Sign In")+'</button><div class="link-row"><button type="button" class="text-link" id="hmActivatePin">'+T("మొదటిసారి? PIN Login Activate చేయండి","First time? Activate PIN Login")+'</button></div>'
 };
}
