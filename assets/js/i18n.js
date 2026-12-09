/* Aasana.lk - English / Sinhala strings.
   Static page text: English comes from the HTML itself, Sinhala lives in SI below.
   Dynamic text (built in app.js): both languages live in DYN. */
window.AASANA_I18N = (function () {
  const SI = {
    "theme.btn": "ආලෝක හෝ අඳුරු මාදිලියට මාරු වන්න",
    /* landing: seat view section */
    "exp.eyebrow": "360° ආසන දසුන",
    "exp.h2": "වෙන් කිරීමට පෙර ඔබේ ආසනය දැකගන්න",
    "exp.p": "3D ආකාරයෙන් බස් රථය වටා ගොස්, දොරෙන් ඇතුළු වී, ඔබේම කවුළුවෙන් පිටත බලන්න.",
    "exp.1t": "බස් රථය වටා බලන්න",
    "exp.1s": "ඕනෑම පැත්තකින් කරකවා විශාල කර බලන්න",
    "exp.2t": "වහලය ඉවත් කර බලන්න",
    "exp.2s": "හිස් සහ වෙන් කළ සියලු ආසන ඉහළින් බලන්න",
    "exp.3t": "ඇතුළට යන්න",
    "exp.3s": "ඔබේ පේළිය දක්වා බස් රථය තුළින් යන්න",
    "exp.4t": "වාඩි වී අවට බලන්න",
    "exp.4s": "ඔබේ ආසනයේ සිට පෙනෙන දසුන, අංශක 360ම",
    "exp.btn": "බසයක් තෝරා අත්හදා බලන්න",

    /* 3D seat view */
    "v3.btn": "ඔබේ ආසනයේ සිට 360° දසුන බලන්න",
    "v3.btnSub": "මුළු බස් රථයම 3D ආකාරයෙන් බලා ඇතුළට යන්න",
    "v3.loading": "3D බස් රථය සූදානම් කරමින්...",
    "v3.s1": "මුළු බස් රථය",
    "v3.s2": "ඇතුළත සැලැස්ම",
    "v3.s3": "ආසනයේ දසුන",
    "v3.close": "3D දසුන වසන්න",
    "v3.note": "මෙය මඟපෙන්වීමක් සඳහා වූ 3D ආකෘතියකි. සැබෑ බස් රථය තරමක් වෙනස් විය හැක.",

    /* header */
    "nav.routes": "ජනප්‍රිය මාර්ග",
    "nav.how": "භාවිත කරන ආකාරය",
    "nav.why": "ඇයි Aasana.lk",
    "nav.ops": "බස් හිමියන්ට",
    "hdr.booking": "මගේ වෙන්කිරීම",

    /* hero + search */
    "hero.badge": "සුඛෝපභෝගී A/C බස් · අද ගමන් 1,200+",
    "hero.h1": "ලස්සන ලංකාව පුරා <em>සුවපහසු</em> ගමනක්.",
    "hero.lead": "ඔබේ බස් රථය තෝරන්න, ඔබේම ආසනයේ සිට දසුන බලන්න, විනාඩියකටත් අඩු කාලයකින් SMS මගින් ටිකට්පත ලබා ගන්න.",
    "search.from": "සිට",
    "search.fromPh": "ගමන අරඹන නගරය",
    "search.to": "දක්වා",
    "search.toPh": "යන නගරය",
    "search.date": "ගමන් දිනය",
    "chip.today": "අද",
    "chip.tomorrow": "හෙට",
    "chip.weekend": "සති අන්තය",
    "search.btn": "බස් සොයන්න",
    "search.trending": "ජනප්‍රිය:",

    /* trust strip */
    "trust.1t": "ඔබේ ආසනය තෝරන්න", "trust.1s": "සෑම බසයකටම සජීවී ආසන සිතියමක්",
    "trust.2t": "SMS ඊ-ටිකට්පත", "trust.2s": "මුද්‍රණය කිරීමට අවශ්‍ය නැත",
    "trust.3t": "ආරක්ෂිත ගෙවීම්", "trust.3s": "කාඩ්පත්, eZ Cash, mCash",
    "trust.4t": "කාන්තා ආසන තොරතුරු", "trust.4s": "ඔබ අසල වාඩිවන්නේ කවුදැයි දැනගන්න",

    /* routes */
    "routes.eyebrow": "ජනප්‍රිය මාර්ග",
    "routes.h2": "ලංකාව වැඩිපුරම යන්නේ මෙහෙටයි",
    "routes.p": "වැඩිම බස් ධාවනය වන දෛනික මාර්ග. අද බස් සහ හිස් ආසන බැලීමට ඕනෑම මාර්ගයක් ඔබන්න.",

    /* how */
    "how.eyebrow": "භාවිත කරන ආකාරය",
    "how.h2": "පහසු පියවර හතරකින් වෙන් කරගන්න",
    "how.p": "බොහෝ මගීන් තත්පර 60කටත් අඩු කාලයකින් වෙන්කිරීම අවසන් කරයි.",
    "how.1t": "ඔබේ මාර්ගය සොයන්න", "how.1p": "යන තැන සහ දිනය ඇතුළත් කරන්න. සියලු බස් සජීවී මිල ගණන් සමඟ පෙන්වනු ඇත.",
    "how.2t": "ආසනය තෝරන්න", "how.2p": "ජනේලය අසල හෝ මැද, ඉදිරියේ හෝ පිටුපස - සැබෑ ආසන සිතියමෙන් තෝරන්න.",
    "how.3t": "ආරක්ෂිතව ගෙවන්න", "how.3p": "කාඩ්පත හෝ ජංගම පසුම්බිය භාවිත කරන්න. ඔබේ ගෙවීම සම්පූර්ණයෙන්ම ආරක්ෂිතයි.",
    "how.4t": "SMS පෙන්වා නගින්න", "how.4p": "කොන්දොස්තරට SMS එක හෝ QR කේතය පෙන්වා ඔබේ ආසනයේ වාඩිවන්න.",

    /* why */
    "why.fa": "ආසන අංක 14 තහවුරුයි",
    "why.fas": "කොළඹ → මහනුවර · පෙ.ව. 6:30",
    "why.fbs": "මගීන් 38,000+ ගෙන්",
    "why.eyebrow": "ඇයි Aasana.lk",
    "why.h2": "පෝලිම් නැතිව දිවයින පුරා යන්න",
    "why.1t": "සෑම වර්ගයකම බස්", "why.1p": "විශ්වාසනීය ධාවකයන්ගේ සාමාන්‍ය, අර්ධ සුඛෝපභෝගී, A/C සුඛෝපභෝගී සහ සුපිරි සුඛෝපභෝගී බස්.",
    "why.2t": "පහසුවෙන් අවලංගු කිරීම", "why.2p": "පිටත්වීමට පැය 6කට පෙර දක්වා අවලංගු කළ හැකි අතර, වැඩ කරන දින 3ක් ඇතුළත මුදල් ආපසු ලැබේ.",
    "why.3t": "රාත්‍රී සහ අලුයම බස්", "why.3p": "යාපනය, ත්‍රිකුණාමලය සහ මඩකලපුව දක්වා රාත්‍රී බස් - ඔබ කැමති ස්ථානයෙන් නගින්න.",
    "why.4t": "පැය 24 පුරා සහාය", "why.4p": "සිංහල, දෙමළ සහ ඉංග්‍රීසි කතා කරන අපේ කණ්ඩායම දුරකථනයෙන් සහ WhatsApp හරහා සූදානම්.",

    /* banner */
    "ops.eyebrow": "බස් හිමියන් සඳහා",
    "ops.h2": "සෑම ගමනකම සෑම ආසනයක්ම පුරවන්න.",
    "ops.p": "ඔබේ බස් Aasana.lk වෙත එක් කර දිවා රෑ නොබලා ඔන්ලයින් ටිකට් විකුණන්න. ගමන්, කොන්දොස්තරවරුන් සහ දෛනික ආදායම එකම සරල පුවරුවකින් කළමනාකරණය කරන්න.",
    "ops.btn1": "හවුල්කරුවෙකු වන්න",
    "ops.btn2": "ධාවක පුවරුව බලන්න",
    "toast.partner": "ස්තූතියි! අපේ කණ්ඩායම වැඩ කරන දිනයක් ඇතුළත ඔබව අමතනු ඇත.",
    "toast.dash": "ධාවක පුවරුව මෙම demo එකට ඇතුළත් නොවේ.",

    /* reviews */
    "rev.eyebrow": "මගීන්ගේ අත්දැකීම්",
    "rev.h2": "දිනපතා මගීන්ගේ ප්‍රියතම",
    "rev.1": "\"මගේ අම්මාට බදුල්ලට ජනේලය අසල ආසනයක් විනාඩි දෙකෙන් වෙන් කළා. කොන්දොස්තර SMS ටිකට් එක කිසිම ගැටලුවක් නැතුව පිළිගත්තා.\"",
    "rev.1n": "කසුන් පී.", "rev.1c": "මහරගම",
    "rev.2": "\"සිතියමේ කාන්තා ආසන පෙන්වන එක හරිම හොඳ අදහසක්. රාත්‍රී බස්වල මම හැමවිටම තෝරන්නේ කාන්තාවක් අසල ආසනයක්.\"",
    "rev.2n": "තරුෂි එන්.", "rev.2c": "මහනුවර",
    "rev.3": "\"මම මාසෙකට වරක් කොළඹ ඉඳන් යාපනයට යනවා. දැන් ආසනයක් හොයන්න අංක තුනකට කතා කරන්න ඕනේ නැහැ - හැමදේම එකම තැනක.\"",
    "rev.3n": "අරුන් ආර්.", "rev.3c": "යාපනය",

    /* results */
    "f.type": "බස් වර්ගය",
    "f.time": "පිටත්වන වේලාව",
    "f.early": "අලුයම", "f.morning": "උදේ", "f.afternoon": "දවල්", "f.night": "රාත්‍රී",
    "f.amen": "පහසුකම්",
    "f.wifi": "නොමිලේ Wi-Fi", "f.usb": "USB ආරෝපණය", "f.recline": "හාන්සි කළ හැකි ආසන",
    "f.clear": "සියලු පෙරහන් ඉවත් කරන්න",
    "f.toggle": "පෙරහන්",
    "sort.dep": "මුලින්ම", "sort.price": "අඩුම මිල", "sort.dur": "වේගවත්ම", "sort.rating": "ඉහළ ශ්‍රේණිගත",

    /* seats */
    "seat.changeBus": "බස් වෙනස් කරන්න",
    "lg.avail": "හිස්", "lg.sel": "තෝරාගත්", "lg.booked": "වෙන් කර ඇත", "lg.lady": "කාන්තාවක් වෙන් කළ",
    "seat.hint": "ආසනයක් තේරීමට එය ඔබන්න. එක් වෙන්කිරීමකින් ආසන 6ක් දක්වා වෙන් කළ හැක.",
    "sum.trip": "ඔබේ ගමන",
    "sum.board": "නැගීමේ ස්ථානය",
    "sum.drop": "බැසීමේ ස්ථානය",
    "sum.seats": "ආසන",
    "sum.fare": "ගාස්තුව",
    "sum.fee": "වෙන්කිරීමේ ගාස්තුව",
    "sum.total": "මුළු මුදල",
    "btn.continue": "ඉදිරියට",

    /* details */
    "det.changeSeats": "ආසන වෙනස් කරන්න",
    "det.pax": "මගී විස්තර",
    "det.contact": "සම්බන්ධතා විස්තර",
    "det.mobile": "ජංගම දුරකථන අංකය *",
    "det.mobileErr": "නිවැරදි ජංගම දුරකථන අංකයක් ඇතුළත් කරන්න (උදා: 77 123 4567)",
    "det.email": "ඊමේල් (අත්‍යවශ්‍ය නොවේ)",
    "det.emailErr": "නිවැරදි ඊමේල් ලිපිනයක් ඇතුළත් කරන්න",
    "det.nic": "ජා.හැ.අ. / ගමන් බලපත්‍ර අංකය (අත්‍යවශ්‍ය නොවේ)",
    "det.nicPh": "උදා: 199912345678 හෝ 991234567V",
    "det.nicErr": "ජා.හැ.අ. අංකය ඉලක්කම් 12ක් හෝ ඉලක්කම් 9ක් සහ V/X අකුර විය යුතුය",
    "det.note": "ඔබේ ඊ-ටිකට්පත මෙම දුරකථන අංකයට SMS මගින් එවනු ලැබේ. බස් එකට නගින විට එය කොන්දොස්තරට පෙන්වන්න.",
    "det.submit": "ගෙවීමට ඉදිරියට",

    /* payment */
    "pay.edit": "විස්තර වෙනස් කරන්න",
    "pay.choose": "ගෙවීමේ ක්‍රමය තෝරන්න",
    "pay.card": "ඩෙබිට් / ක්‍රෙඩිට් කාඩ්පත",
    "pay.wallet": "ජංගම පසුම්බිය",
    "pay.bank": "ඔන්ලයින් බැංකු",
    "pay.bankSub": "සියලුම ප්‍රධාන දේශීය බැංකු",
    "pay.secure": "256-bit SSL ආරක්ෂිත ගෙවීම · මෙය demo එකක් පමණි, සැබෑ මුදලක් අය නොකෙරේ",
    "load.wait": "කරුණාකර මෙම කවුළුව වසන්න එපා.",

    /* ticket */
    "tk.confirmed": "වෙන්කිරීම තහවුරුයි",
    "tk.head": "සියල්ල සූදානම්! සුබ ගමන්!",
    "tk.print": "බාගන්න / මුද්‍රණය කරන්න",
    "tk.another": "තවත් ගමනක් වෙන් කරන්න",

    /* modal */
    "m.title": "මගේ වෙන්කිරීම සොයන්න",
    "m.sub": "වෙන්කිරීම් අංකය සහ ජංගම දුරකථන අංකය ඇතුළත් කරන්න.",
    "m.ref": "වෙන්කිරීම් අංකය",
    "m.mob": "ජංගම දුරකථන අංකය",
    "m.find": "සොයන්න",

    /* footer */
    "ft.tag": "දිවයින පුරා දුර ගමන් බස් ආසන වෙන් කරගැනීමට ඇති පහසුම ක්‍රමය. සියලු මාර්ග, එකම සරල වෙබ් අඩවියක.",
    "ft.routes": "ප්‍රධාන මාර්ග",
    "ft.help": "උදව්",
    "ft.manage": "වෙන්කිරීම කළමනාකරණය",
    "ft.cancel": "අවලංගු කිරීමේ ප්‍රතිපත්තිය",
    "ft.contact": "අප අමතන්න",
    "ft.faq": "නිතර අසන ප්‍රශ්න",
    "ft.company": "ආයතනය",
    "ft.about": "අප ගැන",
    "ft.partner": "අප සමඟ එක්වන්න",
    "ft.terms": "නියම සහ රහස්‍යතාව",
    "ft.copy": "© 2026 Aasana.lk · G Labs IT Solutions විසින් නිර්මිත UI demo. බස් තොරතුරු නියැදි දත්ත වේ.",
    "toast.cancel": "පිටත්වීමට පැය 6කට පෙර දක්වා නොමිලේ අවලංගු කළ හැක.",
    "toast.contact": "ක්ෂණික ඇමතුම්: 011 2 456 789 (පැය 24 පුරා)",
    "toast.faq": "නිතර අසන ප්‍රශ්න පිටුව සම්පූර්ණ අනුවාදයේ ලැබේ.",
    "toast.terms": "නියම සහ රහස්‍යතා පිටුව සම්පූර්ණ අනුවාදයේ ලැබේ."
  };

  /* Text built in JavaScript: { key: [english, sinhala] }. {x} = placeholder. */
  const DYN = {
    motionAsk: ["Your device prefers less motion.", "ඔබේ උපාංගය අඩු චලනයක් කැමතියි."],
    themeDark: ["Dark mode on", "අඳුරු මාදිලිය සක්‍රියයි"],
    themeLight: ["Light mode on", "ආලෝක මාදිලිය සක්‍රියයි"],
    motionStop: ["Turn off animations", "සජීවිකරණ නවත්වන්න"],
    motionOff: ["Animations are off.", "සජීවිකරණ අක්‍රියයි."],
    motionOn: ["Turn on", "සක්‍රිය කරන්න"],
    /* 3D seat view */
    v3Title: ["Seat {n}", "ආසන අංක {n}"],
    v3Window: ["Window seat", "කවුළුව අසල ආසනය"],
    v3Aisle: ["Aisle seat", "මැද මඟ අසල ආසනය"],
    v3Middle: ["Middle seat", "මැද ආසනය"],
    v3Back: ["Back row seat", "පසුපස පේළියේ ආසනය"],
    v3Left: ["left side", "වම් පැත්ත"],
    v3Right: ["right side", "දකුණු පැත්ත"],
    v3Row: ["row {n}", "{n} වන පේළිය"],
    v3HintOut: ["Drag to turn the bus around", "බස් රථය කරකවා බැලීමට අදින්න"],
    v3HintTop: ["Drag to look around the seats", "ආසන වටා බැලීමට අදින්න"],
    v3HintSeat: ["Drag to look around in 360°", "අංශක 360ම බැලීමට අදින්න"],
    v3HintFly: ["Taking you to your seat...", "ඔබේ ආසනය වෙත යමින්..."],
    v3HintMove: ["Moving...", "ගමන් කරමින්..."],
    v3GoIn: ["Go inside to my seat", "ඇතුළට ගොස් මගේ ආසනය බලන්න"],
    v3Continue: ["Continue booking", "වෙන් කිරීම කරගෙන යන්න"],
    v3Fail: ["The 3D view could not be opened. Please check your connection.", "3D දසුන විවෘත කළ නොහැකි විය. කරුණාකර අන්තර්ජාල සබඳතාව පරීක්ෂා කරන්න."],
    langBtn: ["සිංහල", "English"],
    langHint: ["සිංහලෙන් බලන්න →", "View in English →"],
    langToast: ["Switched to English", "භාෂාව සිංහලට මාරු විය"],
    today: ["Today", "අද"],
    approxKm: ["approx. {km} km", "ආසන්න වශයෙන් කි.මී. {km}"],
    busesFound: ["{n} buses found", "බස් {n}ක් හමු විය"],
    busFound: ["1 bus found", "බස් 1ක් හමු විය"],
    seating: ["{l}x{r} seating", "{l}x{r} ආසන පිළිවෙළ"],
    nextDay: [" · +1 day", " · +1 දින"],
    standardSeats: ["Standard seats", "සාමාන්‍ය ආසන"],
    perSeat: ["per seat", "එක් ආසනයක්"],
    soldOut: ["Sold out", "සියල්ල විකිණී ඇත"],
    fewLeft: ["Only {n} seats left!", "ආසන {n}ක් පමණයි!"],
    seatsAvail: ["{n} seats available", "ආසන {n}ක් ඇත"],
    selectSeats: ["Select seats", "ආසන තෝරන්න"],
    noMatchT: ["No buses match your filters", "ඔබේ පෙරහන්වලට ගැළපෙන බස් නැත"],
    noMatchP: ["Try removing a filter or picking another date.", "පෙරහනක් ඉවත් කරන්න හෝ වෙනත් දිනයක් තෝරන්න."],
    clearFilters: ["Clear filters", "පෙරහන් ඉවත් කරන්න"],
    noMoreT: ["No more buses today", "අද දිනට තවත් බස් නැත"],
    noMoreP: ["All of today's departures on this route have left. Tomorrow has plenty of seats.", "මෙම මාර්ගයේ අද බස් සියල්ල පිටත්ව ගොස් ඇත. හෙට ආසන ඕනෑ තරම් තිබේ."],
    seeTomorrow: ["See tomorrow's buses", "හෙට බස් බලන්න"],
    noCity: ["No matching city", "ගැළපෙන නගරයක් නැත"],
    seatsFree: ["{n} of {t} seats free", "ආසන {t}න් {n}ක් හිස්"],
    door: ["Door", "දොර"],
    front: ["Front", "ඉදිරිපස"],
    driver: ["Driver", "රියදුරු"],
    seatN: ["Seat {n}", "ආසන අංක {n}"],
    seatBooked: ["Seat {n} - booked", "ආසන අංක {n} - වෙන් කර ඇත"],
    seatLady: ["Seat {n} - booked by a female passenger", "ආසන අංක {n} - කාන්තා මගියෙකු වෙන් කර ඇත"],
    noSeats: ["No seats selected", "ආසන තෝරා නැත"],
    nSeats: ["{n} seats: {list}", "ආසන {n}: {list}"],
    oneSeat: ["1 seat: {list}", "ආසන 1: {list}"],
    maxSeats: ["You can book up to {n} seats at a time", "එක් වරකට ආසන {n}ක් දක්වා පමණක් වෙන් කළ හැක"],
    errFrom: ["Please choose where you're leaving from", "කරුණාකර ගමන අරඹන නගරය තෝරන්න"],
    errTo: ["Please choose your destination", "කරුණාකර යන නගරය තෝරන්න"],
    errSame: ["Departure and destination can't be the same", "ගමන අරඹන සහ යන නගර දෙක එකම විය නොහැක"],
    errFields: ["Please check the highlighted fields", "කරුණාකර රතු පැහැයෙන් දැක්වෙන කොටස් පරීක්ෂා කරන්න"],
    errCard: ["Please enter a valid card number", "නිවැරදි කාඩ්පත් අංකයක් ඇතුළත් කරන්න"],
    summary: ["Booking summary", "වෙන්කිරීමේ සාරාංශය"],
    boarding: ["Boarding", "නැගීම"],
    dropoff: ["Drop-off", "බැසීම"],
    seats: ["Seats", "ආසන"],
    fare: ["Fare", "ගාස්තුව"],
    fee: ["Booking fee", "වෙන්කිරීමේ ගාස්තුව"],
    total: ["Total", "මුළු මුදල"],
    freeCancel: ["Free cancellation until 6 hours before departure.", "පිටත්වීමට පැය 6කට පෙර දක්වා නොමිලේ අවලංගු කළ හැක."],
    passengerN: ["Passenger {n}", "මගියා {n}"],
    seatTag: ["Seat {n}", "ආසනය {n}"],
    fullName: ["Full name *", "සම්පූර්ණ නම *"],
    namePh: ["e.g. Nimal Perera", "උදා: නිමල් පෙරේරා"],
    nameErr: ["Please enter the passenger's name", "කරුණාකර මගියාගේ නම ඇතුළත් කරන්න"],
    gender: ["Gender", "ස්ත්‍රී / පුරුෂ භාවය"],
    male: ["Male", "පුරුෂ"],
    female: ["Female", "ස්ත්‍රී"],
    gAsk: ["Who will sit in seat {n}?", "{n} ආසනයේ ගමන් කරන්නේ කවුද?"],
    gWhy: ["We show this on the seat map so women travelling alone can sit next to another woman.", "තනිව යන කාන්තාවන්ට වෙනත් කාන්තාවක් අසල වාඩි වීමට හැකි වන සේ මෙය ආසන සිතියමේ පෙන්වයි."],
    nameOpt: ["Name (optional)", "නම (අනිවාර්ය නැත)"],
    mainPax: ["Main passenger", "ප්‍රධාන මගියා"],
    paxOptNote: ["Only the main passenger's name is needed. You can leave the others blank.", "ප්‍රධාන මගියාගේ නම පමණක් අවශ්‍යයි. අනෙක් අයගේ නම් හිස්ව තැබිය හැක."],
    cardNo: ["Card number", "කාඩ්පත් අංකය"],
    expiry: ["Expiry (MM/YY)", "කල් ඉකුත්වන දිනය (MM/YY)"],
    cvv: ["CVV", "CVV"],
    holder: ["CARD HOLDER", "CARD HOLDER"],
    wallet: ["Wallet", "පසුම්බිය"],
    walletMob: ["Wallet mobile number", "පසුම්බියට අදාළ දුරකථන අංකය"],
    walletNote: ["You'll receive a PIN prompt on your phone to approve the payment.", "ගෙවීම අනුමත කිරීමට ඔබේ දුරකථනයට PIN ඉල්ලීමක් ලැබේ."],
    selectBank: ["Select your bank", "ඔබේ බැංකුව තෝරන්න"],
    bankNote: ["You'll be redirected to your bank's secure login page.", "ඔබව බැංකුවේ ආරක්ෂිත පිවිසුම් පිටුවට යොමු කෙරේ."],
    banks: [["Commercial Bank", "Bank of Ceylon", "People's Bank", "Sampath Bank", "HNB"], ["කොමර්ෂල් බැංකුව", "ලංකා බැංකුව", "මහජන බැංකුව", "සම්පත් බැංකුව", "හැටන් නැෂනල් බැංකුව"]],
    payN: ["Pay {amt}", "{amt} ගෙවන්න"],
    processing: ["Processing payment...", "ගෙවීම සකසමින්..."],
    reserving: ["Reserving your seats...", "ඔබේ ආසන වෙන් කරමින්..."],
    tkSub: ["Booking {ref} · {n} seat(s) on {date}", "වෙන්කිරීම {ref} · {date} · ආසන {n}"],
    tkRef: ["Booking ref", "වෙන්කිරීම් අංකය"],
    tkDate: ["Date", "දිනය"],
    tkSeats: ["Seats", "ආසන"],
    tkPaid: ["Total paid", "ගෙවූ මුදල"],
    tkPax: ["Passenger", "මගියා"],
    tkShow: ["Show this QR or the SMS to the conductor", "මෙම QR කේතය හෝ SMS එක කොන්දොස්තරට පෙන්වන්න"],
    tkSms: ["E-ticket sent by SMS to {mob}", "ඊ-ටිකට්පත {mob} අංකයට SMS මගින් යවන ලදී"],
    tkEmail: [" and to {email}", " සහ {email} වෙත"],
    notFound: ["No booking found. Check the reference and mobile number.", "වෙන්කිරීමක් හමු නොවීය. වෙන්කිරීම් අංකය සහ දුරකථන අංකය නැවත පරීක්ෂා කරන්න."],
    from: ["from", "ආරම්භක මිල"],
    steps: [["Select bus", "Choose seats", "Passenger info", "Payment"], ["බස් තෝරන්න", "ආසන තෝරන්න", "මගී විස්තර", "ගෙවීම"]]
  };

  const CITY = {
    "Colombo": ["කොළඹ", "බස්නාහිර"], "Kandy": ["මහනුවර", "මධ්‍යම"], "Galle": ["ගාල්ල", "දකුණු"],
    "Matara": ["මාතර", "දකුණු"], "Jaffna": ["යාපනය", "උතුරු"], "Trincomalee": ["ත්‍රිකුණාමලය", "නැගෙනහිර"],
    "Batticaloa": ["මඩකලපුව", "නැගෙනහිර"], "Badulla": ["බදුල්ල", "ඌව"], "Ella": ["ඇල්ල", "ඌව"],
    "Nuwara Eliya": ["නුවරඑළිය", "මධ්‍යම"], "Kurunegala": ["කුරුණෑගල", "වයඹ"], "Anuradhapura": ["අනුරාධපුරය", "උතුරු මැද"],
    "Polonnaruwa": ["පොළොන්නරුව", "උතුරු මැද"], "Dambulla": ["දඹුල්ල", "මධ්‍යම"], "Vavuniya": ["වවුනියාව", "උතුරු"],
    "Negombo": ["මීගමුව", "බස්නාහිර"], "Ratnapura": ["රත්නපුර", "සබරගමුව"], "Hambantota": ["හම්බන්තොට", "දකුණු"],
    "Kataragama": ["කතරගම", "ඌව"], "Kalmunai": ["කල්මුණේ", "නැගෙනහිර"]
  };

  /* Boarding / drop-off points: [english, sinhala] */
  const PLACES = {
    "Colombo": [["Pettah Central Bus Stand", "පිටකොටුව මධ්‍යම බස් නැවතුම්පොළ"], ["Maharagama", "මහරගම"], ["Kadawatha", "කඩවත"], ["Kottawa (Makumbura)", "කොට්ටාව (මාකුඹුර)"], ["Kiribathgoda", "කිරිබත්ගොඩ"], ["Nugegoda", "නුගේගොඩ"]],
    "Kandy": [["Goods Shed Bus Stand", "ගුඩ්ෂෙඩ් බස් නැවතුම්පොළ"], ["Peradeniya", "පේරාදෙණිය"], ["Katugastota", "කටුගස්තොට"], ["Kandy Clock Tower", "මහනුවර ඔරලෝසු කණුව"]],
    "Galle": [["Galle Main Bus Stand", "ගාල්ල ප්‍රධාන බස් නැවතුම්පොළ"], ["Karapitiya", "කරාපිටිය"], ["Pinnaduwa Interchange", "පින්නදූව අධිවේගී පිවිසුම"]],
    "Matara": [["Matara Main Bus Stand", "මාතර ප්‍රධාන බස් නැවතුම්පොළ"], ["Godagama Interchange", "ගොඩගම අධිවේගී පිවිසුම"], ["Weligama", "වැලිගම"]],
    "Jaffna": [["Jaffna Central Bus Stand", "යාපනය මධ්‍යම බස් නැවතුම්පොළ"], ["Chunnakam", "චුන්නාකම්"], ["Chavakachcheri", "චාවකච්චේරි"]],
    "Trincomalee": [["Trinco Central Bus Stand", "ත්‍රිකුණාමලය මධ්‍යම බස් නැවතුම්පොළ"], ["Uppuveli", "උප්පුවේලි"], ["Kanniya", "කන්නියා"]]
  };
  const GENERIC_PLACES = [["{c} Central Bus Stand", "{c} මධ්‍යම බස් නැවතුම්පොළ"], ["{c} Town", "{c} නගරය"]];

  const TYPES = { normal: "සාමාන්‍ය", semi: "අර්ධ සුඛෝපභෝගී", lux: "A/C සුඛෝපභෝගී", super: "සුපිරි සුඛෝපභෝගී" };
  const AMEN = { ac: "A/C", wifi: "Wi-Fi", usb: "USB ආරෝපණ", recline: "හාන්සි ආසන", tv: "රූපවාහිනී", water: "පානීය ජලය" };

  const POPULAR = {
    "Colombo|Kandy": ["දළදා මාළිගාව · පැය 3", "වැඩිපුරම වෙන් කළ"],
    "Colombo|Galle": ["දක්ෂිණ අධිවේගී මාර්ගය · පැය 2"],
    "Colombo|Badulla": ["ඇල්ල සහ බණ්ඩාරවෙල හරහා"],
    "Colombo|Trincomalee": ["රාත්‍රී බස් ඇත", "වෙරළ සමය"],
    "Colombo|Nuwara Eliya": ["පුංචි එංගලන්තය · තේ රට"],
    "Colombo|Matara": ["මිරිස්ස සහ වැලිගම හරහා"],
    "Colombo|Dambulla": ["සීගිරියට දොරටුව"],
    "Kandy|Colombo": ["සෑම විනාඩි 20කට වරක්"]
  };

  return { SI, DYN, CITY, PLACES, GENERIC_PLACES, TYPES, AMEN, POPULAR };
})();
