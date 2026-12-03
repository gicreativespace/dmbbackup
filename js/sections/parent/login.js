export function getParentLoginView({T}) {
 return {
  kind:"credentials",
  description:T("మీ Parent ID మరియు 4 అంకెల PINతో మీ పిల్లల పాఠశాల వివరాలను చూడండి.","Use your Parent ID and 4-digit PIN to access your child's school updates."),
  formMarkup:'<div class="field"><label for="loginId">'+T("Parent ID","Parent ID")+'</label><input id="loginId" type="text" inputmode="text" autocomplete="username" autocapitalize="characters" spellcheck="false" placeholder="'+T("మీ Parent ID నమోదు చేయండి","Enter your Parent ID")+'" required></div><div class="field"><label for="loginPin">'+T("4 అంకెల PIN","4-digit PIN")+'</label><input id="loginPin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="current-password" placeholder="••••" required></div><button class="btn full role-login-submit" id="loginGo">'+T("ప్రవేశించండి","Sign In")+'</button><div class="link-row"><button class="text-link" id="startLink" type="button">'+T("మొదటిసారి? పిల్లల ఖాతా కోసం పాఠశాలను సంప్రదించండి","First time? Contact the school for your Parent ID")+'</button></div>'
 };
}
