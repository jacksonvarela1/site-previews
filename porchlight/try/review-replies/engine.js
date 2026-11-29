/* Porchlight NWA review reply demo: the rules that draft a reply.
   Plain rules, no AI, no network. Everything runs in the visitor's browser.
   Works in the browser (window.PorchReplies) and in Node (module.exports) for testing. */
(function (root) {
  'use strict';

  var BIZ = {
    coffee: { label: 'Coffee shop or bakery', short: 'Coffee shop', visit: 'visit',
      closeF: 'See you next time you stop in!', closeP: 'We look forward to your next visit.', closeS: 'See you soon!',
      lowF: "We hope you'll give us another chance soon.", lowP: 'We hope to welcome you back for a better visit.' },
    restaurant: { label: 'Restaurant', short: 'Restaurant', visit: 'meal',
      closeF: 'Hope to see you back at the table soon!', closeP: 'We look forward to serving you again.', closeS: 'See you soon!',
      lowF: "We hope you'll give us another chance at a better meal.", lowP: 'We hope to have the opportunity to serve you a better meal.' },
    salon: { label: 'Salon or barber', short: 'Salon', visit: 'appointment',
      closeF: 'See you at your next appointment!', closeP: 'We look forward to seeing you at your next appointment.', closeS: 'See you next time!',
      lowF: "We hope you'll give us another chance in the chair.", lowP: 'We hope to have the opportunity to make your next appointment a better one.' },
    home: { label: 'Home services', short: 'Home services', visit: 'project',
      closeF: 'Call us anytime something needs fixing!', closeP: 'Please keep us in mind for any future projects.', closeS: 'Call anytime!',
      lowF: "We hope you'll give us the chance to set this right.", lowP: 'We hope to have the opportunity to earn back your trust.' },
    retail: { label: 'Retail shop', short: 'Retail shop', visit: 'visit',
      closeF: "Come say hi next time you're in!", closeP: 'We look forward to your next visit.', closeS: 'See you soon!',
      lowF: "We hope you'll give us another chance next time you're in.", lowP: 'We hope to welcome you back for a better visit.' },
    auto: { label: 'Auto shop', short: 'Auto shop', visit: 'visit',
      closeF: 'See you at the next oil change!', closeP: 'Thank you for trusting us with your vehicle.', closeS: 'See you next time!',
      lowF: "We hope you'll give us another chance with your car.", lowP: 'We hope to have the opportunity to serve you and your vehicle better.' }
  };

  var VOICES = {
    friendly: { label: 'Friendly', hint: 'Warm, a little chatty' },
    short: { label: 'Short and sweet', hint: 'Two or three lines' },
    pro: { label: 'Professional', hint: 'Polished and formal' }
  };
  var VOICE_ORDER = ['friendly', 'short', 'pro'];

  var SIGN = 'The team at Your Shop';

  var SAMPLES = [
    { id: 's1', name: 'Ben T.', stars: 5, biz: 'coffee',
      text: 'Dana at the counter remembered my order from last week. The cold brew was perfect and the cinnamon roll was still warm. Thank you!' },
    { id: 's2', name: 'Priya S.', stars: 5, biz: 'home',
      text: 'Called in the morning about a leak under the kitchen sink and Marcus had it fixed by lunch. He explained everything, wore shoe covers and cleaned up after. Fair price, too.' },
    { id: 's3', name: 'Lauren M.', stars: 4, biz: 'salon',
      text: "Tasha listened to exactly what I wanted and my color came out great. Only reason it's not 5 stars is it ran a little pricier than I expected." },
    { id: 's4', name: 'Chris D.', stars: 2, biz: 'restaurant',
      text: 'Waited 40 minutes for two burgers on a Tuesday night. The food was fine once it came, but nobody told us why it was taking so long.' },
    { id: 's5', name: 'Kim W.', stars: 1, biz: 'retail',
      text: "Not impressed. Won't be back." }
  ];

  /* Things people mention. kind decides the wording:
     food and thing: "you enjoyed the cold brew"; service: "how your color turned out";
     fix: "take care of the leak"; build: "the new fence"; visit: "the oil change went smoothly". */
  var ITEMS = [
    ['cold brew', 'food'], ['iced coffee', 'food'], ['latte', 'food'], ['lattes', 'food'], ['cappuccino', 'food'],
    ['espresso', 'food'], ['mocha', 'food'], ['chai', 'food'], ['coffee', 'food'], ['tea', 'food'],
    ['cinnamon roll', 'food'], ['cinnamon rolls', 'food'], ['croissant', 'food'], ['croissants', 'food'],
    ['muffin', 'food'], ['muffins', 'food'], ['scone', 'food'], ['scones', 'food'], ['bagel', 'food'], ['bagels', 'food'],
    ['donut', 'food'], ['donuts', 'food'], ['kolache', 'food'], ['kolaches', 'food'], ['pastry', 'food'], ['pastries', 'food'],
    ['cookie', 'food'], ['cookies', 'food'], ['cake', 'food'], ['cupcakes', 'food'], ['sourdough', 'food'], ['bread', 'food'],
    ['breakfast burrito', 'food'], ['quiche', 'food'],
    ['burger', 'food'], ['burgers', 'food'], ['taco', 'food'], ['tacos', 'food'], ['brisket', 'food'], ['ribs', 'food'],
    ['pizza', 'food'], ['wings', 'food'], ['fries', 'food'], ['salad', 'food'], ['soup', 'food'], ['sandwich', 'food'],
    ['sandwiches', 'food'], ['pasta', 'food'], ['steak', 'food'], ['enchiladas', 'food'], ['queso', 'food'],
    ['chips and salsa', 'food'], ['catfish', 'food'], ['barbecue', 'food'], ['bbq', 'food', 'BBQ'], ['brunch', 'food'],
    ['dessert', 'food'], ['pie', 'food'], ['margaritas', 'food'], ['margarita', 'food'], ['cocktails', 'food'],
    ['patio', 'thing'],
    ['haircut', 'service'], ['color', 'service'], ['highlights', 'service'], ['balayage', 'service'], ['blowout', 'service'],
    ['fade', 'service'], ['beard trim', 'service'], ['perm', 'service'], ['nails', 'service'], ['manicure', 'service'],
    ['pedicure', 'service'], ['lashes', 'service'], ['brows', 'service'], ['extensions', 'service'],
    ['leak', 'fix'], ['kitchen sink', 'fix'], ['sink', 'fix'], ['faucet', 'fix'], ['water heater', 'fix'], ['toilet', 'fix'],
    ['drain', 'fix'], ['roof', 'fix'], ['gutters', 'fix'], ['ac', 'fix', 'AC'], ['air conditioner', 'fix'], ['furnace', 'fix'],
    ['hvac', 'fix', 'HVAC'], ['wiring', 'fix'], ['outlet', 'fix'], ['drywall', 'fix'],
    ['brakes', 'fix'], ['tires', 'fix'], ['battery', 'fix'], ['transmission', 'fix'], ['check engine light', 'fix'], ['engine', 'fix'],
    ['fence', 'build'], ['gate', 'build'], ['deck', 'build'], ['cabinets', 'build'], ['countertops', 'build'], ['landscaping', 'build'],
    ['oil change', 'visit'], ['alignment', 'visit'], ['inspection', 'visit'], ['tire rotation', 'visit'],
    ['candle', 'thing'], ['candles', 'thing'], ['gift', 'thing'], ['gifts', 'thing'], ['shirt', 'thing'], ['shirts', 'thing'],
    ['boots', 'thing'], ['jewelry', 'thing'], ['earrings', 'thing'], ['plants', 'thing'], ['books', 'thing'],
    ['dress', 'thing'], ['shoes', 'thing'], ['soap', 'thing'], ['gift wrap', 'thing']
  ].sort(function (a, b) { return b[0].length - a[0].length; });

  var PRAISE = [
    [/\bremember(?:ed|s)? (?:my|our) (order|name|drink)/, function (m) { return 'the little things, like remembering your ' + m[1]; }],
    [/\b(?:right )?on time\b|\bshowed up when\b/, 'the on-time arrival'],
    [/\bby lunch\b|\bsame day\b|\bin no time\b|\bso fast\b|\bquick(?:ly)?\b|\bfast\b/, 'how quick it was'],
    [/\bexplain(?:ed|s)?\b|\btook the time to explain\b/, 'the clear explanations'],
    [/\bcleaned up\b|\bleft it clean\b/, 'the cleanup afterward'],
    [/\blisten(?:ed|s)?\b/, 'the extra time spent listening'],
    [/\bfriendly\b|\bwelcoming\b|\bso kind\b|\bso sweet\b/, 'the friendly welcome'],
    [/\bpatient\b/, 'the patience'],
    [/\bhonest\b(?! about)/, 'the honest advice'],
    [/\bclean\b|\bspotless\b/, 'how clean everything was'],
    [/\bcozy\b|\batmosphere\b|\bvibe\b/, 'the atmosphere']
  ];

  /* Small complaints and what each voice says about them.
     big: for a low rating. small: for a 4 star review with one small gripe. */
  var ISSUES = [
    { id: 'rude', label: 'how they were treated', re: /\brude\b|\battitude\b|\bignored\b|\bunfriendly\b|\bdismissive\b|\bcondescending\b|\byelled\b|\bsnapped at\b/,
      F: "Nobody should feel brushed off here, and we're sorry you did.", P: 'We are sorry for how you were treated. That is not the standard we hold ourselves to.', S: 'Sorry you were treated that way.' },
    { id: 'wrong', label: 'an order mix-up', re: /\bwrong order\b|\bgot (?:my|our|the) order wrong\b|\bwrong (?:item|size|drink)\b|\bmessed up\b|\bforgot (?:my|our)\b|\bmissing\b|\bleft out\b/,
      F: "Getting your order wrong is on us, and we're sorry.", P: 'We apologize for the mistake with your order.', S: 'Sorry we got your order wrong.' },
    { id: 'dirty', label: 'cleanliness', re: /\bdirty\b|\bfilthy\b|\bgross\b|\bsticky\b|\bsmelled\b|\bbathroom was\b/,
      F: "You should walk into a clean place every time, and we're sorry it wasn't.", P: 'We apologize that our space was not as clean as it should have been.', S: "Sorry it wasn't cleaner." },
    { id: 'cold', label: 'food that came out cold', re: /\b(?:was|were|came out|arrived|served) (?:cold|lukewarm)\b|\blukewarm\b/,
      F: "Your food should come out hot, and we're sorry it didn't.", P: 'We apologize that your food was not served at the right temperature.', S: 'Sorry it came out cold.' },
    { id: 'loud', label: 'noise', re: /\bloud\b|\bnoisy\b/,
      F: "We hear you on the noise, and we're passing that along.", P: 'Thank you for the note about the noise level. We have shared it with our team.', S: 'Noted on the noise, thank you.' },
    { id: 'parking', label: 'parking', re: /\bparking\b|\bnowhere to park\b|\bcouldn'?t park\b/,
      F: "Parking can be a pain, and we're sorry it made your visit harder.", P: 'We are sorry parking made your visit more difficult.', S: 'Sorry about the parking.' },
    { id: 'notfixed', label: 'a fix that did not hold', re: /\bstill (?:leaking|broken|not working)\b|\bdidn'?t fix\b|\bdid not fix\b|\bstopped working\b|\bbroke again\b|\bnot fixed\b/,
      F: "We're sorry the problem came back. That's not how we want any job to end.", P: 'We apologize that the issue was not fully resolved.', S: "Sorry it isn't fixed yet." },
    { id: 'noreply', label: 'not hearing back', re: /\bno[- ]show\b|\bnever showed\b|\bdidn'?t show up\b|\bnever called (?:me |us )?back\b|\bdidn'?t call (?:me |us )?back\b|\bnever heard back\b/,
      F: "You should have heard from us, and we're sorry you didn't.", P: 'We apologize for the lapse in communication.', S: "Sorry we didn't get back to you." }
  ];

  var NOT_NAMES = ('the this that they there these those their then than we our it its she he her him his you your my me ' +
    'food service staff everyone everybody everything nobody nothing someone somebody place coffee owner manager team ' +
    'shop store restaurant salon kitchen counter price prices wait parking music atmosphere order drink drinks ' +
    'monday tuesday wednesday thursday friday saturday sunday january february march april may june july august ' +
    'september october november december fayetteville springdale rogers bentonville arkansas nwa great best only ' +
    'called not would will very super highly definitely absolutely overall also and but so just even today yesterday ' +
    'last first when after before once love loved amazing good nice terrible awful worst waited took ordered came went ' +
    'had got made customer customers all both each every what why how who which where while since because if although ' +
    'though well yes okay thank thanks dinner lunch breakfast brunch tonight night morning evening weekend nice fair ' +
    'quick fast rude slow sorry still never always really staff guys folks people one two three four five').split(' ');

  var POS = /\b(?:great|amazing|love|loved|best|awesome|excellent|perfect|friendly|delicious|fantastic|wonderful|recommend|helpful|nice|good|fair|clean|kind|thank|thanks|happy|glad|beautiful|favorite|sweet)\b/g;
  var NEG = /\b(?:bad|terrible|awful|worst|rude|slow|cold|dirty|disappointed|disappointing|horrible|overpriced|expensive|wrong|mess|gross|broken|unprofessional|ignored|never|waited|meh|mediocre|bland|lukewarm)\b/g;
  var STRONG = /\b(?:worst|terrible|awful|horrible|never again|won'?t be back|will not be back|disgusting|scam)\b/;

  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); }
  function countRe(s, re) { var m = s.match(re); return m ? m.length : 0; }
  function words(s) { var m = s.match(/[A-Za-z0-9']+/g); return m ? m.length : 0; }
  function isPlural(w) { return /s$/.test(w) && !/ss$/.test(w); }
  function joinAnd(list) {
    if (list.length < 2) return list[0] || '';
    return list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
  }

  function cleanName(raw) {
    var w = String(raw || '').trim().split(/\s+/)[0] || '';
    w = w.replace(/[^A-Za-zÀ-ɏ'\-]/g, '').slice(0, 20);
    if (w.length < 2) return '';
    return cap(w);
  }

  function starsFromText(low) {
    var m, re = /(^|[^\w.])([1-5])\s*(?:\/\s*5|out of (?:5|five)|[- ]?stars?\b)/g;
    while ((m = re.exec(low))) {
      var before = low.slice(Math.max(0, m.index - 8), m.index + m[1].length);
      if (/\b(?:not|no|than)\s*$/.test(before)) continue;
      return Number(m[2]);
    }
    var wm = low.match(/\b(one|two|three|four|five)[\s-]stars?\b/);
    if (wm) {
      var pre = low.slice(Math.max(0, wm.index - 6), wm.index);
      if (!/\b(?:not|no)\s*$/.test(pre)) return { one: 1, two: 2, three: 3, four: 4, five: 5 }[wm[1]];
    }
    var g = low.match(/[★⭐]+/);
    if (g) { var n = Array.from(g[0]).length; if (n >= 1 && n <= 5) return n; }
    return 0;
  }

  function findItems(low) {
    var spans = [], found = [];
    ITEMS.forEach(function (it) {
      var re = new RegExp('\\b' + esc(it[0]) + '\\b', 'g'), m;
      while ((m = re.exec(low))) {
        var s = m.index, e = s + m[0].length;
        if (spans.some(function (sp) { return s < sp[1] && e > sp[0]; })) continue;
        spans.push([s, e]);
        found.push({ word: it[2] || it[0], kind: it[1], at: s });
      }
    });
    found.sort(function (a, b) { return a.at - b.at; });
    var seen = {};
    return found.filter(function (f) { if (seen[f.word]) return false; seen[f.word] = 1; return true; });
  }

  function findStaff(t, low) {
    var cands = [];
    var after = /\b([a-z]{3,14})(?=,?\s+(?:at the|from the|was|is|did|made|had|helped|took|listened|explained|remembered|fixed|knew|went|came|showed|always|really|got|gave|answered|called|handled|walked|kept|stayed|treated|greeted|does|cut|went above)\b)/g;
    var before = /\b(?:thanks to|thank you|shout ?out to|ask for|props to|kudos to|server|waiter|waitress|stylist|barber|tech|technician|mechanic|cashier|manager|owner|bartender|barista|named|with)\s*,?\s+([a-z]{3,14})\b/g;
    var m;
    while ((m = after.exec(low))) cands.push(m.index);
    while ((m = before.exec(low))) cands.push(m.index + m[0].length - m[1].length);
    cands.sort(function (a, b) { return a - b; });
    for (var i = 0; i < cands.length; i++) {
      var idx = cands[i], w = (t.slice(idx).match(/^[A-Za-z]+/) || [''])[0];
      if (w.length < 3 || !/^[A-Z][a-z]+$/.test(w)) continue;
      if (NOT_NAMES.indexOf(w.toLowerCase()) > -1) continue;
      if (ITEMS.some(function (it) { return it[0] === w.toLowerCase(); })) continue;
      return w;
    }
    return '';
  }

  function findWait(low) {
    var s = low.replace(/\bcan'?t wait\b|\bcannot wait\b|\bcan not wait\b|\bworth the wait\b|\bno wait\b|\bdidn'?t have to wait\b|\bdid not have to wait\b|\bwithout a wait\b|\bslow[- ](?:cooked|smoked|roasted)\b/g, ' ');
    var hit = /\bwait(?:ed|ing)?\b|\btook forever\b|\btaking forever\b|\btook so long\b|\btaking so long\b|\bslow\b|\blong line\b|\bline was long\b|\bline out the door\b|\bforever\b|\b(?:ran|running|was|were|showed up|arrived|came) (?:\w+ )?late\b/.test(s);
    if (!hit) return null;
    var d = s.match(/\b(\d{1,3}|an?|one|two|three|four|five|ten|fifteen|twenty|thirty|forty|forty-five|fifty|sixty)\s*(?:\+|plus)?\s*(minutes?|mins?|hours?|hrs?)\b/);
    var dur = '';
    if (d) {
      var num = d[1], one = /^(?:1|one|a|an)$/.test(num), unit = /^h/.test(d[2]) ? 'hour' : 'minute';
      if (num === 'a') num = unit === 'hour' ? 'an' : 'a';
      dur = num + ' ' + unit + (one ? '' : 's');
    }
    /* what they were waiting for: the few words right after the time, or after the word wait */
    var at = d ? d.index + d[0].length : s.search(/\bwait(?:ed|ing)?\b/);
    var tail = at > -1 ? s.slice(at, at + 40).replace(/^\s*(?:wait(?:ed|ing)?\s*)?/, ' ') : '';
    return { dur: dur, tail: tail, table: /^\s*(?:just\s+)?(?:for (?:a|our|the) table|to (?:be seated|get (?:a )?table|get seated))/.test(tail) };
  }

  function findPrice(low) {
    if (/\bpric(?:ey|ier|y)\b|\bexpensive\b|\bover ?priced\b|\btoo much\b|\bsteep\b|\bcost a lot\b|\bhigh prices?\b|\bprices? (?:are|were|was|is) (?:high|steep|crazy|a lot)\b|\bnot worth\b|\bripped off\b|\brip-?off\b|\bcharged (?:me|us) (?:too|way|extra)\b/.test(low)) return 'bad';
    if (/\b(?:fair|reasonable|good|great|honest|decent) (?:price|prices|pricing|rate|rates|deal)\b|\baffordable\b|\bworth (?:it|every penny|the money|the price)\b|\b(?:good|great) value\b|\bfairly priced\b/.test(low)) return 'good';
    if (/\bprice|\bpricing\b|\bcost\b|\$\d/.test(low)) return 'mention';
    return '';
  }

  function sentences(t) { return (t.match(/[^.!?]+[.!?]*/g) || [t]).map(function (s) { return s.trim(); }).filter(Boolean); }

  function snip(t, vague) {
    var src = t.replace(/["“”★☆⭐]/g, '').replace(/\s+/g, ' ').trim();
    var out;
    if (vague && words(src) <= 14) out = src;
    else {
      var ss = sentences(src), pick = ss[0] || src;
      for (var i = 0; i < ss.length; i++) { if (words(ss[i]) >= 3) { pick = ss[i]; break; } }
      out = pick;
    }
    var w = out.split(/\s+/);
    if (w.length > 12) out = w.slice(0, 12).join(' ').replace(/[,;:.!?]+$/, '') + '...';
    return out;
  }

  function guessStars(a) {
    var contrast = /\bbut\b|\bonly reason\b|\bonly complaint\b|\bonly thing\b|\bwish\b|\bhowever\b|\bexcept\b/.test(a.low);
    var complaint = a.wait || a.issues.length || a.price === 'bad';
    if (STRONG.test(a.low)) return 1;
    if (a.neg === 0 && a.pos > 0 && !complaint) return 5;
    if (a.pos > a.neg && (contrast || complaint || a.neg > 0)) return 4;
    if (a.pos > 0 && a.pos >= a.neg) return 3;
    if (a.neg > a.pos) return 2;
    return 3;
  }

  function analyze(text, givenStars) {
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    var low = t.toLowerCase().replace(/[‘’]/g, "'");
    var a = { text: t, low: low };
    a.items = findItems(low);
    a.staff = findStaff(t.replace(/[‘’]/g, "'"), low);
    a.wait = findWait(low);
    a.told = /\bnobody told\b|\bno one told\b|\bdidn'?t tell\b|\bdid not tell\b|\bnever told\b|\bno updates?\b|\bno one explained\b|\bno explanation\b|\bwithout (?:an )?explanation\b|\b(?:nobody|no one) (?:said anything|checked on us|came by|came over)\b/.test(low);
    a.recommend = !/\b(?:not|wouldn'?t|would not|can'?t|cannot) (?:\w+ )?recommend/.test(low) && /\brecommend|\btell (?:all )?my friends\b|\bnew favorite\b|\bgo-to\b/.test(low);
    a.price = findPrice(low);
    a.issues = ISSUES.filter(function (i) { return i.re.test(low); });
    a.thanks = /\bthank(?:s| you)\b|\bthankful\b|\bappreciate/.test(low);
    a.wontBack = /\bwon'?t be back\b|\bwill not be back\b|\bnot coming back\b|\bnever again\b|\bnever going back\b|\bwon'?t return\b|\bnot be returning\b/.test(low);
    a.pos = countRe(low.replace(/\bnot (?:very |that |so )?\w+/g, ' '), POS);
    a.neg = countRe(low, NEG) + countRe(low, /\bnot (?:very |that |so )?(?:good|great|nice|friendly|clean|impressed|happy)\b/g);
    var found = starsFromText(low);
    a.stars = givenStars || found;
    a.starSource = givenStars ? 'given' : (found ? 'text' : 'guess');
    if (!a.stars) a.stars = guessStars(a);
    a.vague = !a.staff && !a.items.length && !a.wait && !a.told && !a.price && !a.issues.length && words(t) < 14;
    var praise = [];
    PRAISE.forEach(function (p) {
      var m = low.match(p[0]);
      if (m) praise.push({ at: m.index, text: typeof p[1] === 'function' ? p[1](m) : p[1] });
    });
    praise.sort(function (x, y) { return x.at - y.at; });
    a.praise = praise.slice(0, 2).map(function (p) { return p.text; });
    a.snippet = snip(t, a.vague);
    return a;
  }

  function the(it) { return 'the ' + it.word; }

  function itemGroup(a) {
    if (!a.items.length) return null;
    var first = a.items[0];
    if (first.kind !== 'food' && first.kind !== 'thing') return { kind: first.kind, list: [first] };
    var list = [first];
    for (var i = 1; i < a.items.length && list.length < 2; i++) {
      if (a.items[i].kind === 'food' || a.items[i].kind === 'thing') list.push(a.items[i]);
    }
    return { kind: 'food', list: list };
  }

  function goodItemLine(g, v) {
    var it = g.list[0], both = joinAnd(g.list.map(the));
    if (g.kind === 'food') return v === 'friendly' ? 'So glad you enjoyed ' + both + '.' : v === 'pro' ? 'We are delighted you enjoyed ' + both + '.' : 'Glad you enjoyed ' + the(it) + '.';
    if (g.kind === 'service') return v === 'friendly' ? 'So glad you love how your ' + it.word + ' turned out.' : v === 'pro' ? 'We are pleased you are happy with how your ' + it.word + ' turned out.' : 'Glad your ' + it.word + ' turned out great.';
    if (g.kind === 'build') return v === 'friendly' ? 'So glad you love the new ' + it.word + '.' : v === 'pro' ? 'We are pleased you are happy with the new ' + it.word + '.' : 'Glad you love the new ' + it.word + '.';
    if (g.kind === 'visit') return v === 'friendly' ? 'So glad the ' + it.word + ' went smoothly.' : v === 'pro' ? 'We are glad your ' + it.word + ' went smoothly.' : 'Glad the ' + it.word + ' went smoothly.';
    return v === 'friendly' ? 'So glad we could take care of the ' + it.word + ' for you.' : v === 'pro' ? 'We are glad we could take care of the ' + it.word + ' for you.' : 'Glad we could fix the ' + it.word + '.';
  }

  function badItemLine(g, v) {
    var it = g.list[0];
    if (g.kind === 'food') {
      var wasnt = isPlural(it.word) ? "weren't" : "wasn't";
      return v === 'friendly' ? "We're sorry " + the(it) + ' ' + wasnt + ' what you hoped for.' : v === 'pro' ? 'We apologize that ' + the(it) + ' did not meet your expectations.' : 'Sorry ' + the(it) + ' missed the mark.';
    }
    if (g.kind === 'service') return v === 'friendly' ? "We're sorry your " + it.word + " didn't turn out the way you wanted." : v === 'pro' ? 'We apologize that your ' + it.word + ' did not turn out as expected.' : 'Sorry your ' + it.word + ' missed the mark.';
    return v === 'friendly' ? "We're sorry our work on the " + it.word + ' fell short.' : v === 'pro' ? 'We apologize that our work on the ' + it.word + ' did not meet your expectations.' : 'Sorry we fell short on the ' + it.word + '.';
  }

  function quote(s) { return '“' + s + '”'; }
  function quoteEnd(s) { return /[.!?]$/.test(s) || /\.\.\.$/.test(s) ? quote(s) : quote(s + '.'); }

  function draft(a, voice, bizId, name) {
    var v = VOICES[voice] ? voice : 'friendly';
    var B = BIZ[bizId] || BIZ.coffee;
    var n = cleanName(name);
    var good = a.stars >= 4, low = a.stars <= 3;
    var out = [], usedDetail = false;
    var g = itemGroup(a);
    var foodItem = null;
    if (a.wait && g && g.kind === 'food') {
      for (var fi = 0; fi < g.list.length; fi++) {
        if (new RegExp('^ *for +(?:[a-z0-9]+ +){0,2}' + esc(g.list[fi].word.toLowerCase()) + '(?![a-z])').test(a.wait.tail)) { foodItem = g.list[fi]; break; }
      }
    }
    var waitFor = foodItem ? ' for your ' + foodItem.word : a.wait && a.wait.table ? ' for a table' : '';

    if (good) {
      /* opener */
      if (v === 'friendly') out.push((n ? 'Hi ' + n : 'Hi there') + (a.thanks ? ', and thank you right back!' : ', thank you so much for the kind review!'));
      else if (v === 'pro') out.push((n ? 'Hello ' + n + ', thank' : 'Hello, and thank') + (a.thanks ? ' you for your kind words and for taking the time to share them.' : ' you for taking the time to leave such a kind review.'));
      else out.push(n ? 'Thank you, ' + n + '!' : 'Thank you so much!');

      /* their details */
      var combo = v === 'short' && a.staff && g && (g.kind === 'food' || g.kind === 'service' || g.kind === 'build');
      if (combo) {
        var ci = g.list[0];
        out.push("We'll tell " + a.staff + (g.kind === 'food' ? ' you enjoyed ' + the(ci) : g.kind === 'service' ? ' you love your ' + ci.word : ' you love the new ' + ci.word) + '!');
        usedDetail = true;
      } else if (g) { out.push(goodItemLine(g, v)); usedDetail = true; }
      if (combo) { /* already said */ }
      else if (a.staff) {
        var pr = joinAnd(a.praise);
        if (v === 'friendly') out.push(pr ? a.staff + ' will be glad you noticed ' + pr + '.' : "We'll make sure " + a.staff + " sees this. It's going to make their day.");
        else if (v === 'pro') out.push('We will be sure to pass your note along to ' + a.staff + (pr ? ', and we appreciate you noticing ' + pr + '.' : '.'));
        else out.push("We'll tell " + a.staff + '!');
        usedDetail = true;
      } else if (a.praise.length && (v !== 'short' || !usedDetail)) {
        var pr2 = v === 'short' ? a.praise[0] : joinAnd(a.praise);
        out.push(v === 'friendly' ? 'Thank you for noticing ' + pr2 + '.' : v === 'pro' ? 'We appreciate you noticing ' + pr2 + '.' : 'Thanks for noticing ' + pr2 + '!');
        usedDetail = true;
      }
      if (!usedDetail && a.recommend) {
        out.push(v === 'friendly' ? "Knowing you'd recommend us means a lot." : v === 'pro' ? 'We are grateful you would recommend us.' : "So glad you'd recommend us!");
        usedDetail = true;
      }
      if (!usedDetail && !a.snippet) {
        out.push(v === 'friendly' ? 'It means a lot that you took a moment to leave it.' : v === 'pro' ? 'We truly appreciate you taking a moment to share it.' : 'It means a lot!');
        usedDetail = true;
      }
      if (!usedDetail) {
        out.push(v === 'friendly' ? 'Reading ' + quote(a.snippet) + ' made our day.' : v === 'pro' ? 'Your words, ' + quote(a.snippet + ',') + ' mean a great deal to our team.' : 'Loved reading ' + quote(a.snippet) + '!');
        usedDetail = true;
      }
      if (a.price === 'good' && v !== 'short') out.push(v === 'friendly' ? "And we're glad the price felt fair." : 'We are glad you found our pricing fair.');

      /* one small gripe in an otherwise good review */
      if (a.stars === 4) {
        var small = '';
        if (a.wait) small = v === 'friendly' ? 'Sorry about the wait, and thank you for sticking with us.' : v === 'pro' ? 'We apologize for the wait and appreciate your patience.' : 'Sorry about the wait, and thanks for your patience.';
        else if (a.issues.length) small = a.issues[0][v === 'friendly' ? 'F' : v === 'pro' ? 'P' : 'S'];
        else if (a.price === 'bad') small = v === 'friendly' ? "And thank you for being honest about the price. We'll keep that in mind." : v === 'pro' ? 'We also appreciate your honest note about pricing and have shared it with our team.' : 'Noted on the price, and thanks for being honest.';
        else if (v === 'friendly') small = "If anything would have made your " + B.visit + " a 5, we'd love to hear it.";
        else if (v === 'pro') small = 'If there is anything we could have done better, we would welcome your thoughts.';
        if (small) out.push(small);
      }

      /* close */
      if (v === 'friendly') out.push(B.closeF);
      else if (v === 'pro') out.push(B.closeP);
      else if (out.length < 3) out.push(B.closeS);
    } else {
      /* opener */
      if (v === 'friendly') out.push((n ? 'Hi ' + n : 'Hi there') + (a.stars === 3 ? ', thank you for the honest review.' : a.vague ? ', thank you for taking a moment to leave a review.' : ', thank you for telling us about this.'));
      else if (v === 'pro') out.push((n ? 'Hello ' + n + ', thank' : 'Hello, and thank') + (a.stars === 3 ? ' you for your honest feedback.' : ' you for taking the time to share your experience.'));
      else out.push(n ? n + ', thank you for letting us know.' : 'Thank you for letting us know.');

      /* their details, up to two apologies */
      var said = 0, max = v === 'short' ? 1 : 2;
      if (a.wait) {
        if (v === 'friendly') out.push(a.wait.dur ? 'Waiting ' + a.wait.dur + waitFor + " is too long, and we're sorry." : "A long wait is not what we want for anyone, and we're sorry.");
        else if (v === 'pro') out.push(a.wait.dur ? 'We apologize that you waited ' + a.wait.dur + waitFor + '.' : 'We apologize for the long wait.');
        else out.push(a.wait.dur ? 'Sorry you waited ' + a.wait.dur + '.' : 'Sorry about the wait.');
        said++;
      }
      if (a.told && v !== 'short') {
        out.push(v === 'friendly' ? 'You should have heard from us about what was going on.' : a.wait ? 'You should have been kept informed about the delay.' : 'You should have been kept informed.');
        if (!a.wait) said++;
      }
      for (var i = 0; i < a.issues.length && said < max; i++) {
        out.push(a.issues[i][v === 'friendly' ? 'F' : v === 'pro' ? 'P' : 'S']);
        said++;
      }
      if (a.price === 'bad' && said < max) {
        out.push(v === 'friendly' ? 'We hear you on the price, and we appreciate you being honest about it.' : v === 'pro' ? 'Thank you for your honest feedback on our pricing.' : 'We hear you on the price.');
        said++;
      }
      if (!said && !(a.told && v !== 'short')) {
        if (g && a.stars === 3 && a.pos >= a.neg) {
          out.push(goodItemLine(g, v));
          if (v !== 'short') out.push(v === 'friendly' ? "We'd love to hear what would have made it a 5." : 'We would welcome the chance to hear what would have made it a 5.');
        } else if (g) out.push(badItemLine(g, v));
        else if (v === 'friendly') out.push("We're sorry to read " + quoteEnd(a.snippet) + " We'd really like to understand what happened.");
        else if (v === 'pro') out.push('We are sorry to read ' + quoteEnd(a.snippet) + ' We would like to understand what went wrong.');
        else out.push('Sorry to read ' + quoteEnd(a.snippet));
      }

      /* take it offline */
      out.push(v === 'friendly' ? 'Please call or message us directly so we can make it right.' : v === 'pro' ? 'Please contact us directly so we can learn more and make this right.' : 'Please message us so we can make it right.');

      /* close */
      if (v === 'friendly') out.push(a.wontBack ? "We'd love the chance to change your mind." : B.lowF);
      else if (v === 'pro') out.push(a.wontBack ? 'We would welcome the chance to earn back your trust.' : B.lowP);
    }

    var body = out.join(' ');
    return body + '\n\n' + (v === 'pro' ? 'Sincerely,\n' : '') + SIGN;
  }

  function noticed(a, voice, name, source) {
    var n = cleanName(name), list = [];
    var src = a.starSource === 'given' ? (source === 'own' ? 'you picked it' : 'from the review') : a.starSource === 'text' ? 'found in the text' : 'guessed from the words';
    list.push(['Stars', a.stars + ' of 5, ' + src]);
    list.push(['Name', n ? n + ', so the reply greets them by name' : 'none given, so it opens without one']);
    if (a.staff) list.push(['Staff named', a.stars >= 4 ? a.staff + ', so the praise gets passed along' : a.staff + ', left out on purpose. A public reply to a low rating should not single anyone out.']);
    if (a.items.length) list.push(['Details', a.items.slice(0, 3).map(function (i) { return i.word; }).join(', ')]);
    if (a.praise.length && a.stars >= 4) list.push(['What they liked', a.praise.join('; ')]);
    if (a.wait) list.push(['Wait', a.wait.dur ? a.wait.dur : 'mentioned']);
    if (a.told) list.push(['Updates', 'nobody told them what was going on']);
    if (a.price) list.push(['Price', a.price === 'good' ? 'they thought it was fair' : a.price === 'bad' ? 'they felt it was high, so the reply thanks them and does not argue' : 'mentioned']);
    a.issues.forEach(function (i) { list.push(['Complaint', i.label]); });
    if (a.thanks) list.push(['Thanks', 'they said thank you, so the reply thanks them right back']);
    if (a.recommend) list.push(['Recommend', 'they recommend you, so the reply thanks them for it']);
    if (a.vague) list.push(['Vague', a.stars <= 3 ? 'no details given, so it quotes their words and asks to talk directly' : 'no details given, so it works with the words they did use']);
    list.push(['Rating', a.stars <= 3 ? 'low, so it offers to make it right offline' : 'good, so no offline offer is needed']);
    list.push(['Voice', VOICES[voice] ? VOICES[voice].label : 'Friendly']);
    list.push(['Sign-off', SIGN + ' (your real business name goes here)']);
    return list;
  }

  var api = { BIZ: BIZ, VOICES: VOICES, VOICE_ORDER: VOICE_ORDER, SAMPLES: SAMPLES, SIGN: SIGN,
    analyze: analyze, draft: draft, noticed: noticed, cleanName: cleanName };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PorchReplies = api;
})(this);
