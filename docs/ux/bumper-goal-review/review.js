const assets='mock-assets/';
const pic=(f,cls='ico')=>'<img alt="" class="'+cls+'" src="'+assets+f+'">';
const ico=(f,cls)=>pic('icons/'+f+'.webp',cls);
const car=n=>'catalog/super-car-'+String(n).padStart(2,'0')+'.webp';
const action=(text,tone='',go=0)=>'<button type="button" class="btn '+tone+'" '+(go?'data-go="'+go+'"':'')+'>'+text+'</button>';
const red=(go=0)=>'<button type="button" class="cross" aria-label="بستن" '+(go?'data-go="'+go+'"':'data-dismiss="true"')+'>×</button>';
const scene=(cls,body)=>'<div class="stage '+cls+'" dir="rtl">'+body+'</div>';
const modal=(title,body,bg='bg-lobby',cls='',close=0)=>scene(bg,'<section class="panel modal '+cls+'">'+red(close)+'<h2>'+title+'</h2>'+body+'</section>');
const full=(title,icon,body,bg='',extra='')=>scene(bg,'<div class="canvas"><header class="top"><span>'+ico(icon)+title+'</span>'+extra+'</header>'+body+'</div>');
const panel=(html,cls='')=>'<section class="panel '+cls+'">'+html+'</section>';
const prog=n=>'<div class="progress"><i style="width:'+n+'%"></i></div>';
const reward=(icon,n)=>'<span>'+ico(icon)+n+'</span>';
const link=(t,g)=>action(t,'',g);
const captions={
 1:'لابی',2:'ورود · انتخاب روش',3:'معرفی استودیو',4:'لودینگ',5:'بازی دوستانه · انتخاب روش',6:'بازی دوستانه · روی یک دستگاه',7:'بازی دوستانه · کد دعوت',
 8:'انتخاب بات',9:'زمین و HUD',10:'توقف مسابقه',11:'لیگ',12:'جدول رتبه‌بندی',13:'انتخاب ورزشگاه',14:'جست‌وجوی حریف',15:'حریف پیدا شد',
 16:'برد دوستانه یا تمرینی',17:'باخت دوستانه یا تمرینی',18:'برد لیگ',19:'باخت لیگ',20:'فروشگاه · ماشین‌ها',21:'فروشگاه · توپ‌ها',22:'فروشگاه · آواتارها',23:'فروشگاه · چیدمان‌ها',24:'فروشگاه · بسته‌ها',25:'تأیید خرید',26:'گاراژ · ماشین‌ها',27:'پروفایل',28:'تاریخچهٔ مسابقه‌ها',30:'جایزهٔ روزانه',33:'ارتقای سطح',34:'تنظیمات',36:'گاراژ · توپ‌ها',37:'گاراژ · آواتارها',38:'گاراژ · چیدمان‌ها',39:'آموزش · گام اول',40:'آموزش · گام دوم',41:'آموزش · گام سوم',42:'ورود · نام کاربری جدید',43:'ورود · بازگشت بازیکن'};
const descriptions={3:'اسکرین‌شات جدید با نام و نشان کامل استودیو',5:'گزینه‌ها را بزنید تا انتقال پاپ‌آپ را ببینید.',6:'شروع همیشه در پایین پاپ‌آپ در دسترس است.',7:'با ضربدر به انتخاب روش برمی‌گردد.',12:'فقط سطرهای جدول اسکرول می‌شوند.',20:'دسته‌ها ثابت‌اند و فقط کارت‌ها اسکرول می‌شوند.',26:'کارت و آرت مشترک با فروشگاه.',28:'فقط فهرست نتایج اسکرول می‌شود.',34:'کنترل‌های هر دسته در یک قاب ثابت جا می‌شوند.',43:'حسابی که نام دارد مستقیم وارد لابی می‌شود.'};
const actual=(n,file)=>'<img src="'+(file||String(n).padStart(2,'0')+'.png')+'" alt="'+captions[n]+'">';
const cardsmall=(indices)=>'<div class="smallcars">'+indices.map(i=>pic(car(i),'')).join('')+'</div>';
const choice=(icon,title,sub,go)=>'<button type="button" class="btn choice" data-go="'+go+'">'+ico(icon)+'<strong>'+title+'</strong><span class="sub">'+sub+'</span></button>';
const player=(name,ids)=>'<label>'+name+'<input class="fieldbox" value="'+(name==='بازیکن ۱'?'توربو':'بازیکن ۲')+'">'+cardsmall(ids)+'</label>';
const navtabs=(n)=>'<div class="header-tabs">'+action('روی یک دستگاه',n===6?'gold':'',6)+action('دعوت با کد',n===7?'gold':'',7)+'</div>';
function friendly(n){
 if(n===5)return modal('بازی دوستانه','<div class="pair">'+choice('friendly','روی یک دستگاه','نوبتی روی همین گوشی',6)+choice('invite','دعوت دوست','با کد روی دو دستگاه',7)+'</div>');
 if(n===6)return modal('روی یک دستگاه',navtabs(6)+'<div class="fields">'+player('بازیکن ۱',[1,3,5])+player('بازیکن ۲',[2,4,6])+'</div><div class="row">'+action('شروع مسابقه','gold')+'</div>','bg-lobby','',5);
 return modal('دعوت دوست',navtabs(7)+'<div class="pair">'+panel('<h3>ساخت دعوت</h3><p>کد را برای دوستت بفرست.</p>'+action('ساخت کد','gold'))+panel('<h3>پیوستن</h3><input class="fieldbox" aria-label="کد دعوت" placeholder="کد دعوت">'+action('پیوستن'))+'</div>','bg-lobby','',5);
}
function auth(n){
 const body=n===2?'<h2>ورود به بامپر گل</h2>'+action('ورود با گوگل','gold',42)+action('بازی به‌عنوان مهمان','',42):
 '<h2>نام بازیکن</h2><p>این نام در مسابقه نمایش داده می‌شود.</p><input class="fieldbox" aria-label="نام بازیکن" placeholder="نام کاربری">'+action('ورود به لابی','gold',43);
 return scene('bg-login','<div class="authbrand">'+pic('bumper-goal-title-fa.webp','')+'</div><section class="panel modal auth">'+body+'</section>');
}
const standings=['توربو','شهاب','فرمانده','پیست‌باز','آذرخش','تندر','کاپیتان','نئون','نقره','رعد'];
function league(n){
 if(n===11)return full('لیگ','league','<div class="layout split">'+panel('<div class="league-copy center">'+ico('league','heroicon')+'<strong>لیگ نقره</strong><span>رتبهٔ ۴ از ۲۴</span></div>')+panel('<div class="league-copy"><h2>پیشرفت لیگ</h2><div class="row spread"><strong>۷۸۰</strong><span>تا ورود به لیگ طلا · ۱۰۰۰</span></div>'+prog(78)+'<div class="row">'+action('انتخاب ورزشگاه','gold',13)+link('جدول رتبه‌بندی',12)+'</div></div>')+'</div>','bg-action');
 return full('جدول رتبه‌بندی','standings','<div class="layout split">'+panel('<div class="league-copy center">'+ico('league','heroicon')+'<h2>رتبهٔ تو</h2><strong>۴</strong><p>۷۸۰ امتیاز</p></div>')+panel('<div class="ranking"><strong>رتبه</strong><strong>بازیکن</strong><strong>امتیاز</strong></div><div class="safe-data" tabindex="0" aria-label="سطرهای جدول">'+standings.map((name,i)=>'<div class="ranking '+(i===3?'mine':'')+'"><span>'+(i+1).toLocaleString('fa')+'</span><b>'+name+'</b><strong>'+(975-i*65).toLocaleString('fa')+'</strong></div>').join('')+'</div>','board')+'</div>');
}
function arena(){
 const details=['زمین باشگاه','ورزشگاه شبانه','ورزشگاه قهرمانان'].map((name,i)=>'<article class="arena-card" style="background-image:linear-gradient(transparent,#07142ded),url('+assets+['lobby-art.webp','arena-concept.png','catalog/stadium-art.webp'][i]+')"><strong>'+name+'</strong><span>'+['۱۰۰ سکه','۲۰۰ سکه','۳۰۰ سکه'][i]+' ورودی</span>'+action(i===1?'انتخاب‌شده':'انتخاب',i===1?'gold':'')+'</article>').join('');
 return modal('انتخاب ورزشگاه','<div class="layout" style="grid-template-columns:repeat(3,1fr)">'+details+'</div><div class="row">'+action('جست‌وجوی حریف','gold',14)+'</div>','bg-action','wide',11);
}
function result(n){
 const won=n===16||n===18,ranked=n>=18;
 const awards=ranked?'<div class="rewardrow">'+reward('league',won?'+۲۴ امتیاز':'+۰ امتیاز')+reward('xp',won?'+۸۰ تجربه':'+۳۵ تجربه')+reward('coins',won?'+۱۲۰ سکه':'+۳۰ سکه')+'</div>':'';
 return modal(won?'پیروزی':'شکست','<div class="scoreline"><div class="sideplayer">'+ico('helmet')+'<strong>توربو</strong></div><b class="score" dir="ltr">'+(won?'۳ : ۱':'۱ : ۳')+'</b><div class="sideplayer">'+ico('friendly')+'<strong>حریف</strong></div></div>'+awards+'<div class="pair">'+action(ranked?'مسابقهٔ بعدی':'مسابقهٔ دوباره','gold')+link('لابی',1)+'</div>','bg-action','result '+(won?'':'loss'),1);
}
const categories=['ماشین‌ها','توپ‌ها','آواتارها','چیدمان‌ها','بسته‌ها'],catIcons=['car','ball','helmet','target','coins'];
const shop=[20,21,22,23,24],garage=[26,36,37,38];
function catalog(n){
 const owned=garage.includes(n), nav=owned?garage:shop, tab=nav.indexOf(n);
 const names=[
 ['بوق‌الدوله','گشتِ دونات','فلافل‌اکسپرس','کاپیتان لق‌لقو','کیکِ گِلی','تپلی‌بار'],
 ['کلاسیک','نئون','طلایی'],['روباه','راکون','راننده'],['مثلثی','بک سه','چیدمان باز'],
 ['۱٬۰۰۰ سکه','۶٬۰۰۰ سکه','۱۵٬۰۰۰ سکه','۳۵٬۰۰۰ سکه','۵۰ الماس','۱۵۰ الماس','۴۰۰ الماس','۹۰۰ الماس']
 ][tab];
 const art=[
 [7,12,9,1,2,3].map(car),['catalog/ball_classic.webp','catalog/ball_neon.webp','catalog/ball_gold.webp'],
 ['fox.webp','raccoon.webp','icons/helmet.webp'],
 ['controls/formation-pitch.webp','controls/formation-pitch.webp','controls/formation-pitch.webp'],
 names.map((_,i)=>'packs/'+(i<4?'coins-':'gems-')+(i%4+1)+'.webp')
 ][tab];
 const cards=names.slice(0,owned&&tab===0?2:undefined).map((text,i)=>'<article class="card"><strong>'+text+'</strong>'+pic(art[i],'')+(tab===0?'<small>قدرت '+(8-i).toLocaleString('fa')+' · نشانه‌گیری '+(4+i).toLocaleString('fa')+'</small>':'')+action(owned?(i===0?'انتخاب‌شده':'انتخاب'):(tab!==4&&i===0?'دارید':'خرید'),i===0&&tab!==4?'teal':'gold',owned||i===0&&tab!==4?0:25)+'</article>').join('');
 return full(owned?'گاراژ':'فروشگاه',owned?'garage':'shop','<div class="layout catalog"><nav class="rail" aria-label="دسته‌ها">'+nav.map((page,i)=>action(ico(catIcons[i])+categories[i],tab===i?'gold':'',page)).join('')+'</nav><div class="cards safe-data" tabindex="0" aria-label="کارت‌های '+(owned?'گاراژ':'فروشگاه')+'">'+cards+'</div></div>','', '<small>۵۰۰ سکه　·　۱۰ الماس</small>');
}
function profile(){
 return full('پروفایل','helmet','<div class="layout split">'+panel('<div class="league-copy center">'+pic('fox.webp','heroicon')+'<h2>توربو</h2><span class="sub">سطح ۸</span>'+prog(68)+'<small>۱٬۲۴۰ از ۱٬۸۰۰ تجربه</small>'+action('ویرایش نام')+'</div>')+panel('<div class="league-copy"><h2>خلاصهٔ مسابقه‌ها</h2><div class="row spread"><span>مسابقه <strong>۲۴</strong></span><span>برد <strong>۱۴</strong></span><span>گل <strong>۳۸</strong></span></div><div class="row">'+action('تاریخچهٔ مسابقه‌ها','gold',28)+'</div></div>')+'</div>','bg-profile');
}
function history(){
 return modal('تاریخچهٔ مسابقه‌ها','<div class="history-list safe-data" tabindex="0" aria-label="نتایج مسابقه‌ها">'+standings.map((name,i)=>'<div class="ranking"><span>'+(i%2?'باخت':'برد')+'</span><b>توربو · '+name+'</b><strong dir="ltr">'+(i%2?'۱ : ۲':'۳ : ۱')+'</strong></div>').join('')+'</div>','bg-profile','wide',27);
}
function daily(){
 const amounts=['۵۰','۷۵','۱۰۰','۱۵۰','۲۰۰','۲۵۰','آواتار','۱۰۰','۱۲۵','۱۵۰','۱۷۵','۲۲۵','۲۷۵','ماشین'];
 return modal('جایزهٔ روزانه','<div class="calendar">'+amounts.map((v,i)=>'<div class="day"><span>روز '+(i+1).toLocaleString('fa')+'</span>'+pic(i===6?'daily_racer.webp':i===13?'catalog/super-car-gold.webp':'packs/coins-'+(Math.min(1+Math.floor(i/3),6))+'.webp','')+'<span>'+v+'</span></div>').join('')+'</div><div class="row spread"><span>۰ از ۱۴ جایزه دریافت شده</span>'+action('دریافت جایزه','gold')+'</div>','bg-lobby','wide');
}
const settingNames=['بازی','صدا','اعلان‌ها','حساب','سایر'],settingIcons=['gameplay','audio','messages','account','other'];
const options=[['راهنمای نشانه‌گیری','لرزش گوشی','کیفیت تصویر'],['موسیقی','جلوه‌های صوتی','بی‌صدا'],['یادآوری جایزهٔ روزانه','دعوت دوستانه'],['حساب بازیکن','ارتباط با گوگل'],['زبان بازی','حرکت کمتر']];
function settings(group=1){
 const rows=options[group].map((x,i)=>'<div class="setting-row"><strong>'+x+'</strong>'+(group===1&&i<2?'<div class="meter-preview" style="--value:'+(i===0?80:60)+'%"><span>'+(i===0?'۸۰٪':'۶۰٪')+'</span><i></i></div>':group===4&&i===0?'<span>فارسی</span>':group===3?'<span>مدیریت حساب</span>':'<div class="switch-preview '+(group===1||i%2?'off':'')+'"><i></i></div>')+'</div>').join('');
 return modal('تنظیمات','<div class="layout settings"><nav>'+settingNames.map((x,i)=>'<button class="btn '+(i===group?'gold':'')+'" data-settings="'+i+'">'+pic('settings/'+settingIcons[i]+'.webp')+x+'</button>').join('')+'</nav>'+panel('<h3>'+settingNames[group]+'</h3>'+rows,'setting-rows')+'</div>','bg-lobby','wide');
}
function render(n,g){
 n=Number(n);
 if(n>=5&&n<=7)return friendly(n);
 if(n===2||n===42)return auth(n);
 if(n===43)return actual(1,'mock-assets/lobby-live.png');
 if(n===11||n===12)return league(n);
 if(n===13)return arena();
 if(n>=16&&n<=19)return result(n);
 if(shop.includes(n)||garage.includes(n))return catalog(n);
 if(n===27)return profile();
 if(n===28)return history();
 if(n===30)return daily();
 if(n===33)return modal('ارتقای سطح','<div class="center">'+ico('xp','heroicon')+'<h3>سطح ۷ ← ۸</h3><p>پاداش سطح جدید</p><div class="rewardrow">'+reward('coins','+۲۰۰ سکه')+'</div>'+action('دریافت','gold')+'</div>','bg-action','',27);
 if(n===34)return settings(g);
 if(n===8)return modal('بازی با بات','<div class="pair">'+choice('practice','تازه‌کار','شروع ساده',8)+choice('helmet','حرفه‌ای','رقابت سخت‌تر',8)+'</div>'+action('شروع تمرین','gold'));
 if(n===10)return modal('مسابقه متوقف شد','<div class="pair">'+action('ادامه مسابقه','gold',9)+link('خروج به لابی',1)+'</div>','bg-action','',9);
 if(n===14)return modal('در حال جست‌وجوی حریف','<div class="center">'+ico('clock','heroicon')+'<p>۰۰:۰۸</p></div>','bg-action','',13);
 if(n===15)return modal('حریف پیدا شد','<div class="scoreline">'+ico('helmet','heroicon')+'<b>در برابر</b>'+ico('friendly','heroicon')+'</div>'+action('ورود به مسابقه','gold',9),'bg-action','',13);
 if(n===25)return modal('تأیید خرید','<div class="pair">'+pic(car(9),'heroicon')+'<div><h3>فلافل اکسپرس</h3><div class="rewardrow">'+reward('coins','۴۰۰ سکه')+'</div>'+action('تأیید خرید','gold',20)+'</div></div>','','',20);
 return actual(n);
}
const original=new Set([1,3,4,9,39,40,41]);
const host=document.querySelector('.gallery');
for(const n of Object.keys(captions).map(Number)){
 const article=document.createElement('article');
 article.className='tile';article.id='screen-'+n;
 article.innerHTML='<header><button class="open" data-open="'+n+'">نمای بزرگ</button>'+String(n).padStart(2,'0')+' · '+captions[n]+' <small class="sub">'+(original.has(n)?'اسکرین‌شات':'موکاپ')+'</small></header><div class="sample" data-tile="'+n+'">'+render(n)+'</div>'+(descriptions[n]?'<div class="note">'+descriptions[n]+'</div>':'');
 host.append(article);
}
const dialog=document.querySelector('.reviewdialog'), display=dialog.querySelector('.sample');
let shown=0;
function show(n){
 shown=Number(n); dialog.querySelector('.dialog-name').textContent=String(shown).padStart(2,'0')+' · '+captions[shown];
 display.innerHTML=render(shown);
 display.querySelector('.modal')?.classList.add('motion');
 if(!dialog.open)dialog.showModal();
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button');
 if(!button)return;
 if(button.matches('.exit')){dialog.close();return;}
 if(button.dataset.open){show(button.dataset.open);return;}
 const tile=button.closest('[data-tile]');
 if(button.dataset.settings!==undefined){
  if(tile)tile.innerHTML=render(34,Number(button.dataset.settings));else display.innerHTML=render(34,Number(button.dataset.settings));
  return;
 }
 if(button.dataset.go){show(button.dataset.go);return;}
 if(button.dataset.dismiss&&dialog.open)dialog.close();
});
window.openMockup=show;
