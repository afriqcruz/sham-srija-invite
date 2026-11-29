(function(){
  var root=document.documentElement;
  root.classList.add('js');
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- ivory sky follows scroll ---------- */
  (function(){
    var bg=document.getElementById('bg'), queued=false;
    function paint(){
      queued=false;
      var max=document.documentElement.scrollHeight-innerHeight;
      bg.style.setProperty('--p', max>0 ? Math.min(1,Math.max(0,scrollY/max)).toFixed(3) : 0);
    }
    function queue(){ if(!queued){ queued=true; requestAnimationFrame(paint); } }
    addEventListener('scroll',queue,{passive:true});
    addEventListener('resize',queue);
    paint();
  })();

  /* ---------- language ---------- */
  // English and Tamil are supplied here; every <x-t data-k> slot is filled from this dictionary.
  var I18N={
    "en": {
      "gateKicker": "Wedding Invitation",
      "gateHint": "Tap the seal to open",
      "verseRef": "1 Corinthians 13:4–8",
      "verse": "Love is patient, love is kind… Love never fails.",
      "scrollCue": "Read the invitation",
      "storyEyebrow": "Our Story",
      "tagline": "Two souls change to hearts.",
      "welcome": "With the blessings of our families, we joyfully invite you to celebrate the beginning of our new life together.",
      "story": "Every love story begins with a moment. Ours has grown through faith, friendship and the love of two families. As we step into marriage, your prayers and presence would mean everything to us.",
      "brideLabel": "Bride",
      "brideName": "J. Srija Peeris",
      "groomLabel": "Groom",
      "groomName": "G. Sham Rayen",
      "daughterLabel": "Daughter of",
      "sonLabel": "Son of",
      "brideParents": "Mr. P. Jaykanth Peeris & Mrs. J. Thanuja V. Rayee",
      "groomParents": "Mr. A. Glaster P. Rayen (Late) & Mrs. C. Primine Lobo",
      "with": "with",
      "saveEyebrow": "Save the date",
      "scratchTitle": "Scratch to find the day",
      "weddingDay": "Wednesday",
      "monthYear": "January 2027",
      "scratchHr": "Holy Nuptial Mass at 10:00 AM",
      "scratchHint": "Drag your finger across the card",
      "scratchDone": "See you there!",
      "countEyebrow": "Countdown",
      "countTitle": "The Big Day Is Coming!",
      "days": "Days",
      "hours": "Hours",
      "minutes": "Minutes",
      "seconds": "Seconds",
      "countDone": "Today is the day. Praise the Lord.",
      "handsCap": "A moment of love, a promise for life",
      "dayEyebrow": "The day",
      "dayTitle": "Wednesday, 6 January 2027",
      "am": "AM",
      "pm": "PM",
      "massName": "Holy Nuptial Mass",
      "massVenue": "St. Thomas Church, Virapandiyanpattinam",
      "receptionName": "Wedding Reception",
      "receptionVenue": "Carmel Mahal, Virapandiyanpattinam",
      "directions": "Directions",
      "addCal": "Add to calendar",
      "galEyebrow": "Our Moments",
      "galTitle": "A Celebration of Love",
      "cap1": "Our Moments",
      "cap2": "Together Forever",
      "cap3": "A Promise of Love",
      "dearGuest": "Dear Guest",
      "letterBody": "Your prayers and presence mean the world to us. Please join us with your family and friends as we celebrate the beginning of our beautiful journey together before God. We look forward to sharing our happiness, creating wonderful memories and receiving your love and blessings.",
      "signOff": "With love, Sham & Srija.",
      "dearP": "Dear",
      "numCopied": "Number copied",
      "numSelected": "Number selected",
      "musicOn": "Music on",
      "musicOff": "Music off",
      "scratchCanvas": "SCRATCH TO REVEAL",
      "dashBtn": "Dashboard",
      "dashTitle": "Admin access",
      "dashHint": "Enter the dashboard password.",
      "dashPassword": "Password",
      "dashCancel": "Cancel",
      "dashOpen": "Open dashboard",
      "dashClose": "Close",
      "dashBusy": "Signing in…",
      "dashWrong": "Incorrect password",
      "dashTooMany": "Too many attempts. Try again in 10 minutes.",
      "dashFail": "Could not sign in. Please try again.",
      "dashEmail": "Email",
      "dashEmailHint": "a•••••@gmail.com",
      "dashSendOtp": "Send OTP",
      "dashResend": "Resend OTP",
      "dashOtp": "Verification code",
      "dashVerify": "Verify & open",
      "dashSending": "Sending…",
      "dashOtpSent": "Code sent. Check your mail.",
      "dashOtpWrong": "Incorrect code",
      "dashExpired": "The code expired. Request a new one.",
      "dashEmailWrong": "Check the email and try again.",
      "dashMailNotSet": "Email is not configured yet."
    },
    "ta": {
      "gateKicker": "திருமண அழைப்பு",
      "gateHint": "திறக்க முத்திரையைத் தொடவும்",
      "verseRef": "1 கொரிந்தியர் 13:4–8",
      "verse": "அன்பு பொறுமையுள்ளது; அன்பு இரக்கமுள்ளது… அன்பு ஒருபோதும் தோல்வியடையாது.",
      "scrollCue": "அழைப்பைப் படிக்கவும்",
      "storyEyebrow": "எங்கள் கதை",
      "tagline": "இரண்டு ஆத்மாக்கள் இதயங்களாக மாறுகின்றன.",
      "welcome": "எங்கள் குடும்பங்களின் ஆசீர்வாதத்துடன், எங்கள் புதிய வாழ்க்கையின் தொடக்கத்தை கொண்டாட உங்களை மகிழ்ச்சியுடன் அழைக்கிறோம்.",
      "story": "ஒவ்வொரு காதல் கதையும் ஒரு தருணத்தில் தொடங்குகிறது. எங்கள் கதை விசுவாசம், நட்பு மற்றும் இரண்டு குடும்பங்களின் அன்பால் வளர்ந்தது. நாங்கள் திருமணத்தில் அடியெடுக்கும்போது, உங்கள் பிரார்த்தனையும் வருகையும் எங்களுக்கு மிகவும் அர்த்தமுள்ளதாக இருக்கும்.",
      "brideLabel": "மணமகள்",
      "brideName": "ஜே. ஸ்ரீஜா பீரிஸ்",
      "groomLabel": "மணமகன்",
      "groomName": "ஜி. ஷாம் ரேயன்",
      "daughterLabel": "மகள்",
      "sonLabel": "மகன்",
      "brideParents": "திரு. பி. ஜய்காந்த் பீரிஸ் & திருமதி. ஜே. தானுஜா வி. ரேயீ",
      "groomParents": "திரு. ஏ. கிளாஸ்டர் பி. ரேயன் (மறைந்தவர்) & திருமதி. சி. ப்ரிமைன் லோபோ",
      "with": "உடன்",
      "saveEyebrow": "நாளைக் குறித்துக் கொள்ளவும்",
      "scratchTitle": "நாளை அறிய உராய்ந்து பார்க்கவும்",
      "weddingDay": "புதன்கிழமை",
      "monthYear": "ஜனவரி 2027",
      "scratchHr": "புனித திருமண ஆராதனை காலை 10:00 மணிக்கு",
      "scratchHint": "அட்டையின் மீது விரலை உராய்ந்து பார்க்கவும்",
      "scratchDone": "அங்கே சந்திப்போம்!",
      "countEyebrow": "எண்ணிக்கை",
      "countTitle": "பெரிய நாள் வருகிறது!",
      "days": "நாட்கள்",
      "hours": "மணிகள்",
      "minutes": "நிமிடங்கள்",
      "seconds": "வினாடிகள்",
      "countDone": "இன்றே அந்த நாள். இறைவனுக்கு புகழ்.",
      "handsCap": "அன்பின் ஒரு தருணம், வாழ்வின் ஒரு வாக்குறுதி",
      "dayEyebrow": "அந்த நாள்",
      "dayTitle": "புதன்கிழமை, 6 ஜனவரி 2027",
      "am": "காலை",
      "pm": "மாலை",
      "massName": "புனித திருமண ஆராதனை",
      "massVenue": "புனித தாமஸ் தேவாலயம், வீரபாண்டியன்பட்டினம்",
      "receptionName": "திருமண வரவேற்பு",
      "receptionVenue": "கார்மல் மகால், வீரபாண்டியன்பட்டினம்",
      "directions": "வழிகாட்டி",
      "addCal": "கேலெண்டரில் சேர்க்க",
      "galEyebrow": "எங்கள் தருணங்கள்",
      "galTitle": "அன்பின் கொண்டாட்டம்",
      "cap1": "எங்கள் தருணங்கள்",
      "cap2": "என்றும் ஒன்றாக",
      "cap3": "அன்பின் வாக்குறுதி",
      "dearGuest": "அன்புள்ள விருந்தாளி",
      "letterBody": "உங்கள் பிரார்த்தனையும் உங்கள் வருகையும் எங்களுக்கு மிகவும் அருமையானது. கடவுள் முன்னிலையில் எங்கள் அழகான பயணத்தைத் தொடங்கும் இந்த விழாவில் உங்கள் குடும்பத்தினருடன் வந்து எங்களை ஆசீர்வதிக்குமாறு அன்புடன் அழைக்கிறோம். எங்கள் மகிழ்ச்சியைப் பகிர்ந்துகொண்டு, அற்புதமான நினைவுகளை உருவாக்கி, உங்கள் அன்பையும் ஆசீர்வாதங்களையும் பெற நாங்கள் எதிர்பார்க்கிறோம்.",
      "signOff": "அன்புடன், ஷாம் & ஸ்ரீஜா.",
      "dearP": "அன்புள்ள",
      "numCopied": "எண் நகலெடுக்கப்பட்டது",
      "numSelected": "எண் தேர்ந்தெடுக்கப்பட்டது",
      "musicOn": "இசை",
      "musicOff": "இசை",
      "scratchCanvas": "நாளைக் காண உராய்ந்து பார்க்கவும்",
      "dashBtn": "டாஷ்போர்டு",
      "dashTitle": "நிர்வாக அணுகல்",
      "dashHint": "டாஷ்போர்டு கடவுச்சொல்லை உள்ளிடவும்.",
      "dashPassword": "கடவுச்சொல்",
      "dashCancel": "ரத்து",
      "dashOpen": "டாஷ்போர்டைத் திற",
      "dashClose": "மூடு",
      "dashBusy": "உள்நுழைய…",
      "dashWrong": "தவறான கடவுச்சொல்",
      "dashTooMany": "அதிக முயற்சிகள். 10 நிமிடங்கள் காத்திருக்கவும்.",
      "dashFail": "உள்நுழைய முடியவில்லை. மீண்டும் முயற்சிக்கவும்.",
      "dashEmail": "மின்னஞ்சல்",
      "dashEmailHint": "a•••••@gmail.com",
      "dashSendOtp": "குறியீட்டை அனுப்பு",
      "dashResend": "மீண்டும் அனுப்பு",
      "dashOtp": "சரிபார்ப்பு குறியீடு",
      "dashVerify": "சரிபார்த்துத் திற",
      "dashSending": "அனுப்புகிறது…",
      "dashOtpSent": "குறியீடு அனுப்பப்பட்டது. மின்னஞ்சலைப் பார்க்கவும்.",
      "dashOtpWrong": "தவறான குறியீடு",
      "dashExpired": "குறியீடு காலாவதியானது. புதியது கேட்கவும்.",
      "dashEmailWrong": "மின்னஞ்சலைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.",
      "dashMailNotSet": "மின்னஞ்சல் இன்னும் அமைக்கப்படவில்லை."
    }
  };

  var LANGS=['en','ta'];
  var CANVAS_FONT={ta:'"Noto Serif Tamil"'};
  var slots=[].slice.call(document.querySelectorAll('x-t[data-k]'));
  slots.forEach(function(n){ n._ta=n.innerHTML; });
  var langSel=document.getElementById('lang');

  // Wedding date: Wednesday, 6 January 2027, 10:00 AM IST.
  var target=Date.parse('2027-01-06T10:00:00+05:30');

  function T(k){ return (I18N[root.lang]&&I18N[root.lang][k]) || I18N.en[k]; }
  function fill(n){
    var t=I18N[root.lang], k=n.getAttribute('data-k');
    n.innerHTML = (t && t[k]!=null) ? t[k] : n._ta;
  }
  function updateGuest(){
    var guestLineEn=document.getElementById('guestEn'), guestLineTa=document.getElementById('guestTa');
    var dearEn=document.getElementById('dearEn'), dearTaSlot=document.querySelector('#dearTa [data-k="dearGuest"]');
    if(guest){
      guestLineEn.textContent='Dear '+guest+',';
      guestLineTa.textContent=T('dearP')+' '+guest+',';
      guestLineEn.hidden=false; guestLineTa.hidden=false;
      if(dearEn) dearEn.textContent='Dear '+guest;
      if(dearTaSlot) dearTaSlot.textContent=T('dearP')+' '+guest;
    } else {
      if(dearEn) dearEn.textContent='Dear Guest';
      if(dearTaSlot) dearTaSlot.textContent=T('dearGuest');
    }
  }
  function applyLang(l){
    if(LANGS.indexOf(l)<0) l='en';
    root.lang=l; langSel.value=l;
    slots.forEach(fill);
    updateGuest();
    try{ localStorage.setItem('ss-lang',l); }catch(e){}
    document.dispatchEvent(new Event('langchange'));
  }
  var lang=null;
  try{ lang=new URLSearchParams(location.search).get('lang'); }catch(e){}
  if(LANGS.indexOf(lang)<0){ lang=null; try{ lang=localStorage.getItem('ss-lang'); }catch(e){} }
  if(!lang){ var nav=(navigator.language||'en').slice(0,2); lang=LANGS.indexOf(nav)>=0?nav:'en'; }
  var guest='';
  try{ guest=(new URLSearchParams(location.search).get('to')||'').trim().slice(0,60); }catch(e){}
  root.lang=lang; langSel.value=lang;

  /* ---------- toast + copy ---------- */
  var toastEl=document.getElementById('toast'), tt;
  function toast(msg){ toastEl.textContent=msg; toastEl.classList.add('show'); clearTimeout(tt); tt=setTimeout(function(){toastEl.classList.remove('show')},1800); }
  document.querySelectorAll('[data-copy]').forEach(function(b){
    b.addEventListener('click',function(ev){
      ev.stopPropagation();
      var v=b.getAttribute('data-copy');
      var done=function(){ toast(T('numCopied')); };
      var fallback=function(){ var r=document.createRange(); r.selectNodeContents(b.previousSibling); var s=getSelection(); s.removeAllRanges(); s.addRange(r); toast(T('numSelected')); };
      try{ navigator.clipboard.writeText(v).then(done,fallback); }catch(e){ fallback(); }
    });
  });

  /* ---------- tracking ---------- */
  function sendEvent(type){
    try{
      fetch('/api/event?endpoint=event',{
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({type:type,guest:guest,lang:root.lang}), keepalive:true
      }).catch(function(){});
    }catch(e){}
  }
  sendEvent('visit');

  /* ---------- calendar links ---------- */
  // TODO: confirm the real event end times. The links below use 1 hour for Mass and 2 hours for the Reception.
  function gcal(title,start,end,loc,details){
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(title)+'&dates='+start+'/'+end+'&location='+encodeURIComponent(loc)+'&details='+encodeURIComponent(details);
  }
  var churchSearch='https://www.google.com/maps/search/?api=1&query=St.%20Thomas%20Church%2C%20Virapandiyanpattinam';
  var receptionSearch='https://www.google.com/maps/search/?api=1&query=Carmel%20Mahal%2C%20Virapandiyanpattinam';
  function setCalendarLinks(){
    var massTitle=T('massName')+' — J. Srija Peeris & G. Sham Rayen';
    var massLoc=T('massVenue');
    var massDetails=T('massName')+' of J. Srija Peeris and G. Sham Rayen · Wednesday, 6 January 2027, 10:00 AM IST. Venue: '+massLoc+'. Directions: '+churchSearch;
    var receptionTitle=T('receptionName')+' — J. Srija Peeris & G. Sham Rayen';
    var receptionLoc=T('receptionVenue');
    var receptionDetails=T('receptionName')+' of J. Srija Peeris and G. Sham Rayen · Wednesday, 6 January 2027, 12:00 PM IST. Venue: '+receptionLoc+'. Directions: '+receptionSearch;
    // 10:00 IST = 04:30 UTC; 12:00 IST = 06:30 UTC.
    document.querySelectorAll('[id^="calChurch"]').forEach(function(a){ a.href=gcal(massTitle,'20270106T043000Z','20270106T053000Z',massLoc,massDetails); });
    document.querySelectorAll('[id^="calReception"]').forEach(function(a){ a.href=gcal(receptionTitle,'20270106T063000Z','20270106T083000Z',receptionLoc,receptionDetails); });
  }

  /* ---------- countdown ---------- */
  var els={d:document.getElementById('cd-d'),h:document.getElementById('cd-h'),m:document.getElementById('cd-m'),s:document.getElementById('cd-s')};
  function pad(n){return (n<10?'0':'')+n}
  function tick(){
    var diff=target-Date.now();
    if(diff<=0){ document.getElementById('clock').hidden=true; document.getElementById('cd-done').hidden=false; return; }
    var s=Math.floor(diff/1000);
    els.d.textContent=Math.floor(s/86400); els.h.textContent=pad(Math.floor(s%86400/3600));
    els.m.textContent=pad(Math.floor(s%3600/60)); els.s.textContent=pad(s%60);
  }
  tick(); setInterval(tick,1000);

  /* ---------- reveal ---------- */
  if('IntersectionObserver' in window && !reduce){
    var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.remove('pending'); io.unobserve(e.target);} }); },{rootMargin:'0px 0px -10% 0px'});
    document.querySelectorAll('.rise').forEach(function(el){
      var r=el.getBoundingClientRect();
      if(r.top>innerHeight){ el.classList.add('pending'); io.observe(el); }
    });
  }
  /* ---------- sky: canvas butterflies ---------- */
  var cv=document.getElementById('sky'), ctx=cv.getContext('2d'), dpr=1, W=0, H=0;
  var upper=new Path2D('M0 0 C-5 -13 -19 -17 -18 -6 C-17 1 -8 2 0 0Z');
  var lower=new Path2D('M0 0 C-5 4 -15 11 -10 14 C-5 16 -2 8 0 0Z');
  // Champagne, beige and ivory butterflies to match the Christian wedding palette.
  var palettes=[['#E4D2AE','#B08D57'],['#F3EADA','#C2A266'],['#D8BE86','#9A7742'],['#FBF6EB','#C2A266']];
  function resize(){ dpr=Math.min(2,window.devicePixelRatio||1); W=innerWidth; H=innerHeight; cv.width=W*dpr; cv.height=H*dpr; }
  resize(); addEventListener('resize',resize);
  var flock=[];
  function make(x,y,burst){
    var a=Math.random()*Math.PI*2, sp=burst? 2.5+Math.random()*4 : .6+Math.random()*.6;
    return {x:x,y:y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-(burst?1.5:0),dir:a,
      size:burst? 9+Math.random()*9 : 8+Math.random()*7, ph:Math.random()*6.28, fs:.18+Math.random()*.1,
      pal:palettes[(Math.random()*palettes.length)|0], life:burst? 520+Math.random()*400 : Infinity, age:0};
  }
  function drawOne(b){
    var flap = reduce ? 1 : (0.25 + 0.75*Math.abs(Math.cos(b.ph)));
    var heading=Math.atan2(b.vy,b.vx)+Math.PI/2;
    var fade = b.life===Infinity ? 1 : Math.max(0,Math.min(1,(b.life-b.age)/120));
    ctx.save(); ctx.translate(b.x,b.y); ctx.rotate(heading); ctx.scale(b.size/18,b.size/18); ctx.globalAlpha=.9*fade;
    var g=ctx.createLinearGradient(-18,-16,0,10); g.addColorStop(0,b.pal[0]); g.addColorStop(1,b.pal[1]);
    for(var side=-1; side<=1; side+=2){
      ctx.save(); ctx.scale(side===-1?flap:-flap,1);
      ctx.fillStyle=g; ctx.fill(upper); ctx.fillStyle=b.pal[1]; ctx.fill(lower);
      ctx.lineWidth=.7; ctx.strokeStyle='rgba(62,52,40,.55)'; ctx.stroke(upper); ctx.stroke(lower);
      ctx.restore();
    }
    ctx.fillStyle='#3E3428'; ctx.beginPath(); ctx.ellipse(0,1,1.3,8,0,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }
  var running=false;
  function step(){
    ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,W,H);
    for(var i=flock.length-1;i>=0;i--){
      var b=flock[i]; b.age++;
      b.dir += (Math.random()-.5)*.35;
      var sp=Math.hypot(b.vx,b.vy), targetSp=.9;
      var nsp=sp+(targetSp-sp)*.02;
      var cur=Math.atan2(b.vy,b.vx); var na=cur+(Math.sin(b.dir)*.06);
      b.vx=Math.cos(na)*nsp; b.vy=Math.sin(na)*nsp - .01;
      b.x+=b.vx; b.y+=b.vy; b.ph+=b.fs*(1+sp*.3);
      if(b.life===Infinity){
        if(b.x<-30)b.x=W+30; if(b.x>W+30)b.x=-30; if(b.y<-30)b.y=H+30; if(b.y>H+30)b.y=-30;
      }
      if(b.age>b.life || (b.life!==Infinity && (b.y<-60||b.x<-60||b.x>W+60))){ flock.splice(i,1); continue; }
      drawOne(b);
    }
    if(flock.length){ requestAnimationFrame(step); } else { running=false; ctx.clearRect(0,0,W,H); }
  }
  function go(){ if(!running){ running=true; requestAnimationFrame(step);} }
  function ambient(){
    if(reduce) return;
    var n = W<600 ? 3 : 5;
    for(var i=0;i<n;i++) flock.push(make(Math.random()*W, Math.random()*H, false));
    go();
  }
  function burst(x,y,n){
    if(reduce) return;
    for(var i=0;i<n;i++) flock.push(make(x,y,true));
    if(flock.length>60) flock.splice(0,flock.length-60);
    go();
  }
  document.addEventListener('pointerdown',function(e){
    if(e.target.closest('a,button,input,.gate,.scratch,.track,.wishes')) return;
    burst(e.clientX,e.clientY,1+((Math.random()*2)|0));
  });
  // Kept for compatibility: tapping the legacy wishes section releases butterflies if present.
  var wishesSection=document.getElementById('wishes');
  if(wishesSection){
    wishesSection.addEventListener('pointerdown',function(e){
      if(e.target.closest('a,button')) return;
      burst(e.clientX,e.clientY,3);
    });
  }

  /* ---------- finale: a flock rises once the guest reaches the end ---------- */
  (function(){
    var endEl=document.querySelector('.note-card'), done=false;
    if(!endEl || !('IntersectionObserver' in window) || reduce) return;
    var fio=new IntersectionObserver(function(es){
      if(done || !es[0].isIntersecting) return;
      done=true; fio.disconnect();
      for(var k=0;k<7;k++) (function(k){
        setTimeout(function(){ burst(innerWidth*(.1+.8*Math.random()), innerHeight-20, 3); }, k*260);
      })(k);
    },{threshold:.6});
    fio.observe(endEl);
  })();

  /* ---------- hero photo tilts toward the pointer ---------- */
  (function(){
    var ph=document.querySelector('.hero-photo');
    if(!ph || reduce) return;
    function tilt(e){
      var r=ph.getBoundingClientRect();
      var x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
      ph.style.setProperty('--ty',(x*12).toFixed(2)+'deg');
      ph.style.setProperty('--tx',(-y*10).toFixed(2)+'deg');
    }
    function reset(){ ph.style.setProperty('--tx','0deg'); ph.style.setProperty('--ty','0deg'); }
    ph.addEventListener('pointermove',tilt);
    ph.addEventListener('pointerleave',reset);
    ph.addEventListener('pointerup',reset);
    ph.addEventListener('pointercancel',reset);
  })();

  /* ---------- music (local audio) ---------- */
  var mBtn=document.getElementById('music'), mLabel=document.getElementById('musicLabel');
  var bgAudio=document.getElementById('bgAudio');
  var playing=false;
  if(bgAudio) bgAudio.volume=0.7;
  function setBtn(){
    mBtn.classList.toggle('on',playing); mBtn.setAttribute('aria-pressed',playing?'true':'false');
    mLabel.textContent = T(playing?'musicOn':'musicOff');
  }
  function playMusic(){
    if(!bgAudio) return;
    var p=bgAudio.play();
    if(p && p.catch) p.catch(function(){ playing=false; setBtn(); });
  }
  function pauseMusic(){ if(bgAudio) bgAudio.pause(); }
  mBtn.addEventListener('click',function(){ if(playing) pauseMusic(); else playMusic(); });
  if(bgAudio){
    ['play','playing'].forEach(function(t){ bgAudio.addEventListener(t,function(){ playing=true; setBtn(); }); });
    ['pause','ended','error'].forEach(function(t){ bgAudio.addEventListener(t,function(){ playing=false; setBtn(); }); });
    bgAudio.addEventListener('error',function(){ mLabel.textContent='Music unavailable'; });
  }
  setBtn();

  /* ---------- scratch to reveal ---------- */
  (function(){
    var box=document.getElementById('scratch'), sc=document.getElementById('scratchCv'), sx=sc.getContext('2d');
    var revealed=false, drawing=false, last=null, moves=0, sw=0, sh=0, sd=1;
    function paint(){
      if(revealed) return;
      sd=Math.min(2,window.devicePixelRatio||1); sw=box.clientWidth; sh=box.clientHeight;
      sc.width=sw*sd; sc.height=sh*sd; sx.setTransform(sd,0,0,sd,0,0);
      sx.globalCompositeOperation='source-over';
      var g=sx.createLinearGradient(0,0,sw,sh);
      g.addColorStop(0,'#9A7742'); g.addColorStop(.45,'#C2A266'); g.addColorStop(.55,'#E4D2AE'); g.addColorStop(.65,'#C2A266'); g.addColorStop(1,'#B08D57');
      sx.fillStyle=g; sx.fillRect(0,0,sw,sh);
      // champagne foil speckle
      for(var i=0;i<900;i++){ sx.fillStyle='rgba(255,255,255,'+(Math.random()*.12)+')'; sx.fillRect(Math.random()*sw,Math.random()*sh,1.4,1.4); }
      // butterfly motif
      var up=new Path2D('M0 0 C-5 -13 -19 -17 -18 -6 C-17 1 -8 2 0 0Z'), lo=new Path2D('M0 0 C-5 4 -15 11 -10 14 C-5 16 -2 8 0 0Z');
      for(var k=0;k<14;k++){
        sx.save(); sx.translate(Math.random()*sw,Math.random()*sh); sx.rotate((Math.random()-.5)*1.2); var s=.5+Math.random()*.7; sx.scale(s,s);
        sx.fillStyle='rgba(255,255,255,.10)';
        [1,-1].forEach(function(d){ sx.save(); sx.scale(d,1); sx.fill(up); sx.fill(lo); sx.restore(); });
        sx.restore();
      }
      // gold frame + SS monogram
      sx.strokeStyle='rgba(253,251,246,.8)'; sx.lineWidth=1; sx.strokeRect(12.5,12.5,sw-25,sh-25);
      sx.fillStyle='#FDFBF6'; sx.textAlign='center'; sx.textBaseline='middle';
      var nonEn=root.lang!=='en';
      sx.font='400 '+Math.round(Math.min(sw*.13,64))+'px "Great Vibes", "Cinzel", serif';
      sx.fillText('SS', sw/2, sh*.4);
      sx.font=(nonEn?'600 16px '+CANVAS_FONT[root.lang]+', serif':'700 13px Mulish, sans-serif');
      if(!nonEn && sx.letterSpacing!==undefined) sx.letterSpacing='4px';
      sx.fillText(T('scratchCanvas'), sw/2, sh*.66);
      if(sx.letterSpacing!==undefined) sx.letterSpacing='0px';
    }
    function pos(e){ var r=sc.getBoundingClientRect(); return {x:e.clientX-r.left,y:e.clientY-r.top}; }
    function scratch(p){
      sx.globalCompositeOperation='destination-out';
      sx.lineCap='round'; sx.lineJoin='round'; sx.lineWidth=Math.max(34,sw*.09);
      sx.beginPath(); sx.moveTo((last||p).x,(last||p).y); sx.lineTo(p.x,p.y); sx.stroke();
      sx.beginPath(); sx.arc(p.x,p.y,sx.lineWidth/2,0,Math.PI*2); sx.fill();
      last=p; if(++moves%8===0) check();
    }
    function check(){
      var d=sx.getImageData(0,0,sc.width,sc.height).data, clear=0, n=0;
      for(var i=3;i<d.length;i+=4*48){ n++; if(d[i]<40) clear++; }
      if(clear/n>0.45) done();
    }
    function done(){
      if(revealed) return; revealed=true; sc.classList.add('done');
      sendEvent('scratch');
      document.getElementById('scratchHintEn').textContent=T('scratchDone');
      var hint=document.querySelector('[data-k="scratchHint"]');
      hint.setAttribute('data-k','scratchDone'); hint._ta=I18N.ta.scratchDone; fill(hint);
      var r=box.getBoundingClientRect(); burst(r.left+r.width/2, r.top+r.height/2, W<600?14:22);
      if(navigator.vibrate) try{ navigator.vibrate(30); }catch(e){}
    }
    sc.addEventListener('pointerdown',function(e){ drawing=true; last=null; try{ sc.setPointerCapture(e.pointerId); }catch(_){} scratch(pos(e)); e.preventDefault(); });
    sc.addEventListener('pointermove',function(e){ if(drawing) scratch(pos(e)); });
    ['pointerup','pointercancel','pointerleave'].forEach(function(t){ sc.addEventListener(t,function(){ drawing=false; last=null; if(!revealed) check(); }); });
    sc.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); done(); } });
    sc.tabIndex=0;
    paint();
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(paint);
    if('ResizeObserver' in window) new ResizeObserver(function(){ if(!revealed && box.clientWidth!==sw) paint(); }).observe(box);
    document.addEventListener('langchange',function(){ if(!revealed) paint(); });
  })();

  /* ---------- gallery ---------- */
  (function(){
    var track=document.getElementById('track'), slides=track.children, dots=document.getElementById('dots').children;
    function idx(){ var c=track.scrollLeft+track.clientWidth/2, best=0, bd=1e9;
      for(var i=0;i<slides.length;i++){ var s=slides[i], m=s.offsetLeft+s.offsetWidth/2-track.offsetLeft; var d=Math.abs(m-c); if(d<bd){bd=d;best=i;} } return best; }
    function go(i){ i=(i+slides.length)%slides.length; var s=slides[i]; track.scrollTo({left:s.offsetLeft-track.offsetLeft-(track.clientWidth-s.offsetWidth)/2,behavior:reduce?'auto':'smooth'}); }
    var raf=0; track.addEventListener('scroll',function(){ cancelAnimationFrame(raf); raf=requestAnimationFrame(function(){ var k=idx(); for(var i=0;i<dots.length;i++) dots[i].classList.toggle('on',i===k); }); },{passive:true});
    document.getElementById('gPrev').addEventListener('click',function(){ go(idx()-1); });
    document.getElementById('gNext').addEventListener('click',function(){ go(idx()+1); });
  })();

  /* ---------- gate ---------- */
  var gate=document.getElementById('gate'), seal=document.getElementById('seal');
  root.classList.add('locked');
  // days-to-go line on the cover
  (function(){
    var left=Math.ceil((target-Date.now())/864e5);
    if(left>0){ document.getElementById('gateDays').textContent=left; document.getElementById('gateLeft').hidden=false; }
  })();

  // drifting gold motes; while the seal charges they are drawn into it
  var mc=document.getElementById('motes'), mx=mc.getContext('2d'), motes=[], mRaf=0, pull=null, par={x:0,y:0};
  function sizeMotes(){
    var d=Math.min(devicePixelRatio||1,2); mc.width=innerWidth*d; mc.height=innerHeight*d; mx.setTransform(d,0,0,d,0,0);
  }
  function mote(){ return {x:Math.random()*innerWidth, y:Math.random()*innerHeight, r:.6+Math.random()*1.8, v:.15+Math.random()*.45, ph:Math.random()*6.28, z:.3+Math.random()*.7}; }
  function drawMotes(){
    mx.clearRect(0,0,innerWidth,innerHeight);
    for(var i=0;i<motes.length;i++){
      var m=motes[i];
      if(pull){ m.x+=(pull.x-m.x)*.07; m.y+=(pull.y-m.y)*.07; }
      else { m.y-=m.v; m.ph+=.02; m.x+=Math.sin(m.ph)*.25; if(m.y<-10){ m.y=innerHeight+10; m.x=Math.random()*innerWidth; } }
      var px=m.x+par.x*m.z*18, py=m.y+par.y*m.z*12;
      var a=.35+.45*Math.abs(Math.sin(m.ph*1.7));
      mx.beginPath(); mx.fillStyle='rgba(194,162,102,'+(a*.25)+')'; mx.arc(px,py,m.r*3.2,0,6.283); mx.fill();
      mx.beginPath(); mx.fillStyle='rgba(232,198,120,'+a+')'; mx.arc(px,py,m.r,0,6.283); mx.fill();
    }
    mRaf=requestAnimationFrame(drawMotes);
  }
  if(!reduce){
    sizeMotes(); for(var mi=0;mi<(innerWidth<600?38:64);mi++) motes.push(mote());
    addEventListener('resize',sizeMotes);
    gate.addEventListener('pointermove',function(e){ par.x=e.clientX/innerWidth-.5; par.y=e.clientY/innerHeight-.5; });
    drawMotes();
  }

  // tapping the seal charges a gold ring, then the wings fly
  var ring=document.getElementById('sealRing'), charging=false;
  function openGate(){
    if(charging || gate.classList.contains('open')) return;
    charging=true;
    sendEvent('opened');
    playMusic();
    var r=seal.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2;
    if(reduce){ release(); return; }
    gate.classList.add('charging'); pull={x:cx-par.x*18,y:cy-par.y*12};
    if(navigator.vibrate) try{ navigator.vibrate(15); }catch(e){}
    var t0=performance.now();
    (function fillRing(t){
      var k=Math.min(1,(t-t0)/850);
      ring.style.strokeDashoffset=(465*(1-k*k*(3-2*k))).toFixed(1);
      if(k<1) requestAnimationFrame(fillRing); else release();
    })(t0);
    function release(){
      gate.classList.remove('charging'); gate.classList.add('open'); pull=null; motes.length=0;
      burst(cx, cy, W<600?18:28);
      if(navigator.vibrate) try{ navigator.vibrate([20,40,30]); }catch(e){}
      setTimeout(function(){ cancelAnimationFrame(mRaf); gate.classList.add('gone'); root.classList.remove('locked'); ambient(); }, reduce?400:1600);
    }
  }
  seal.addEventListener('click',openGate);
  gate.addEventListener('click',function(e){ if(e.target===gate||e.target.closest('.half')) openGate(); });
  addEventListener('keydown',function(e){ if((e.key==='Enter'||e.key===' ') && !gate.classList.contains('open') && document.activeElement===document.body){ e.preventDefault(); openGate(); } });

  /* ---------- password + email OTP dashboard button ---------- */
  (function(){
    var btn=document.getElementById('adminBtn'),
        dialog=document.getElementById('adminDialog'),
        form=document.getElementById('adminForm'),
        pass=document.getElementById('adminPass'),
        email=document.getElementById('adminEmail'),
        otp=document.getElementById('adminOtp'),
        otpWrap=document.getElementById('adminOtpWrap'),
        sendBtn=document.getElementById('adminSend'),
        resendBtn=document.getElementById('adminResend'),
        submit=document.getElementById('adminSubmit'),
        err=document.getElementById('adminErr'),
        closeBtn=document.getElementById('adminClose'),
        cancelBtn=document.getElementById('adminCancel');
    if(!btn||!dialog||!form||!pass||!email||!otp||!sendBtn||!submit) return;
    var lastFocus=null, errKey='', busy=false;

    function showError(key){
      errKey=key||'';
      err.textContent=errKey?T(errKey):'';
      err.hidden=!errKey;
    }
    function syncLock(on){
      if(gate && gate.classList.contains('gone')){
        if(on) root.classList.add('locked'); else root.classList.remove('locked');
      }
    }
    function reset(){
      form.reset(); showError('');
      otpWrap.hidden=true; submit.hidden=true; sendBtn.hidden=false;
      busy=false; sendBtn.disabled=false; resendBtn.disabled=false;
      sendBtn.textContent=T('dashSendOtp'); resendBtn.textContent=T('dashResend'); submit.textContent=T('dashVerify');
      closeBtn.setAttribute('aria-label',T('dashClose'));
    }
    function open(){
      lastFocus=document.activeElement;
      reset(); dialog.hidden=false; syncLock(true);
      try{ pass.focus(); }catch(e){}
    }
    function closeDialog(){
      dialog.hidden=true; syncLock(false);
      if(lastFocus && lastFocus.focus) try{ lastFocus.focus(); }catch(e){}
    }
    function go(){ location.assign('/dashboard'); }
    function errorFrom(status, data){
      if(status===429) return 'dashTooMany';
      if(status===503) return 'dashMailNotSet';
      var msg=(data&&data.error)||'';
      if(/expired/i.test(msg)) return 'dashExpired';
      if(/email/i.test(msg)) return 'dashEmailWrong';
      if(/password/i.test(msg)) return 'dashWrong';
      if(/code/i.test(msg)) return 'dashOtpWrong';
      return 'dashFail';
    }
    function post(url, body){
      return fetch(url,{
        method:'POST', credentials:'same-origin',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify(body)
      }).then(function(r){
        return r.json().catch(function(){ return {}; }).then(function(d){ return {ok:r.ok,status:r.status,data:d}; });
      });
    }
    function sendCode(){
      if(busy) return;
      if(!pass.value){ showError('dashWrong'); pass.focus(); return; }
      if(!email.value){ showError('dashEmailWrong'); email.focus(); return; }
      busy=true; sendBtn.disabled=true; resendBtn.disabled=true;
      sendBtn.textContent=T('dashSending'); showError('');
      post('/api/send-otp?endpoint=send-otp',{password:pass.value,email:email.value})
        .then(function(r){
          busy=false; sendBtn.disabled=false; resendBtn.disabled=false; sendBtn.textContent=T('dashSendOtp');
          if(!r.ok){ showError(errorFrom(r.status,r.data)); return; }
          otpWrap.hidden=false; submit.hidden=false; showError('');
          try{ toast(T('dashOtpSent')); }catch(e){}
          if(r.data && r.data.devOtp) otp.value=r.data.devOtp;
          try{ otp.focus(); }catch(e){}
        })
        .catch(function(){
          busy=false; sendBtn.disabled=false; resendBtn.disabled=false; sendBtn.textContent=T('dashSendOtp');
          showError('dashFail');
        });
    }

    btn.addEventListener('click',function(){
      // A browser that is already signed in goes straight to the dashboard.
      try{
        fetch('/api/session?endpoint=session',{credentials:'same-origin'})
          .then(function(r){ return r.ok?r.json():{auth:false}; })
          .then(function(d){ if(d&&d.auth) go(); else open(); })
          .catch(open);
      }catch(e){ open(); }
    });

    sendBtn.addEventListener('click',sendCode);
    resendBtn.addEventListener('click',sendCode);
    closeBtn.addEventListener('click',closeDialog);
    cancelBtn.addEventListener('click',closeDialog);
    dialog.addEventListener('click',function(e){ if(e.target===dialog) closeDialog(); });
    document.addEventListener('keydown',function(e){
      if(!dialog.hidden && e.key==='Escape'){ e.preventDefault(); closeDialog(); }
    });
    document.addEventListener('langchange',function(){
      sendBtn.textContent=T('dashSendOtp');
      resendBtn.textContent=T('dashResend');
      submit.textContent=T('dashVerify');
      closeBtn.setAttribute('aria-label',T('dashClose'));
      if(errKey) showError(errKey);
    });

    form.addEventListener('submit',function(e){
      e.preventDefault();
      if(busy || submit.hidden) return;
      if(!otp.value){ showError('dashOtpWrong'); otp.focus(); return; }
      busy=true; submit.disabled=true; showError('');
      post('/api/verify-otp?endpoint=verify-otp',{otp:otp.value})
        .then(function(r){
          if(r.ok){ go(); return; }
          busy=false; submit.disabled=false; otp.value='';
          try{ otp.focus(); }catch(e){}
          showError(errorFrom(r.status,r.data));
        })
        .catch(function(){ busy=false; submit.disabled=false; showError('dashFail'); });
    });
  })();

  /* ---------- language wiring (after all langchange listeners exist) ---------- */
  document.addEventListener('langchange',function(){ setCalendarLinks(); setBtn(); });
  langSel.addEventListener('change',function(){ applyLang(langSel.value); });
  applyLang(lang);
})();
