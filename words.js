'use strict';
window.HEB = (() => {
  const CITY = { NY: 'ניו יורק', NYC: 'ניו יורק', CHI: 'שיקגו', MIA: 'מיאמי', AUS: 'אוסטין', LAX: "לוס אנג'לס", DEN: 'דנוור', PHIL: 'פילדלפיה', MIN: 'מיניאפוליס', DC: 'וושינגטון', SEA: 'סיאטל', SFO: 'סן פרנסיסקו', BOS: 'בוסטון', ATL: 'אטלנטה', DAL: 'דאלאס', HOU: 'יוסטון', LV: 'לאס וגאס', OKC: 'אוקלהומה סיטי', NOLA: 'ניו אורלינס', PHX: 'פיניקס', SATX: 'סן אנטוניו', DTW: 'דטרויט', TTN: 'טרנטון', EWR: 'ניוארק', ORL: 'אורלנדו', SAN: 'סן דייגו', SDF: 'לואיוויל' };
  const PLACE = { 'New York City': 'ניו יורק', 'Los Angeles': "לוס אנג'לס", 'San Francisco': 'סן פרנסיסקו', 'Washington DC': 'וושינגטון', Miami: 'מיאמי', Chicago: 'שיקגו', Atlanta: 'אטלנטה', Phoenix: 'פיניקס', Seattle: 'סיאטל', Boston: 'בוסטון', Denver: 'דנוור', Dallas: 'דאלאס', Houston: 'יוסטון', Austin: 'אוסטין', 'San Diego': 'סן דייגו', Pittsburgh: 'פיטסבורג', Detroit: 'דטרויט', Philadelphia: 'פילדלפיה', Milwaukee: 'מילווקי', 'West Palm Beach': 'ווסט פאלם ביץ', 'Minneapolis–St. Paul': 'מיניאפוליס', 'Las Vegas': 'לאס וגאס', 'New Orleans': 'ניו אורלינס', 'Salt Lake City': 'סולט לייק סיטי', Portland: 'פורטלנד', Nashville: 'נאשוויל', Baltimore: 'בולטימור', Cleveland: 'קליבלנד', Buffalo: 'באפלו' };
  const M = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
  const d = s => { const m = /([A-Z][a-z]{2})[a-z]* (\d+)/.exec(s); return m ? m[2] + '.' + M[m[1]] : s; }, mo = s => { const m = /([A-Z][a-z]{2})/.exec(s); return m ? 'בחודש ' + M[m[1]] : ''; }, pl = s => PLACE[s] || s;
  const above = s => { let m; if ((m = /^(?:Above|Over|More than) (\$?[\d.,]+)( inch(?:es)?)?/i.exec(s))) return 'מעל ' + m[1] + (m[2] ? " אינץ'" : ''); if ((m = /^(\$?[\d.,]+) or above/i.exec(s))) return m[1] + ' ומעלה'; if ((m = /^(\$?[\d.,]+) or below/i.exec(s))) return m[1] + ' ומטה'; if ((m = /^(\$?[\d.,]+) to ([\d.,]+)$/.exec(s))) return 'בין ' + m[1] + ' ל־' + m[2]; return null; };
  const temp = s => { let m; if ((m = /^(-?\d+)° to (-?\d+)°/.exec(s))) return 'תהיה ' + m[1] + ' עד ' + m[2] + ' מעלות'; if ((m = /^(-?\d+)° or below/.exec(s))) return 'תהיה ' + m[1] + ' מעלות או פחות'; if ((m = /^(-?\d+)° or above/.exec(s))) return 'תהיה ' + m[1] + ' מעלות או יותר'; return null; };
  const R = [
    [/^Will the (maximum|minimum) temperature be .* on (.+?)\?/, (m, s, id) => { const c = /(?:HIGH|LOW)T?([A-Z]+)-/.exec(id || ''), k = c && (CITY[c[1]] || CITY[c[1].replace(/^T/, '')]), t = temp(s); return t && k ? 'הטמפרטורה ה' + (m[1][1] === 'a' ? 'גבוהה' : 'נמוכה') + ' ב' + k + ' ב־' + d(m[2]) + ' ' + t + '?' : null; }],
    [/^Will it (rain|snow) in (.+?) on (.+?)\?/, m => 'ירד ' + (m[1] === 'rain' ? 'גשם' : 'שלג') + ' ב' + pl(m[2]) + (/New Year/.test(m[3]) ? ' בערב השנה החדשה?' : ' ב־' + d(m[3]) + '?')],
    [/^(Rain|Snow) in (.+?) in ([A-Z][a-z]+)/, (m, s) => above(s) && (m[1] === 'Rain' ? 'גשם' : 'שלג') + ' ב' + pl(m[2]) + ' ' + mo(m[3]) + ': ' + above(s) + '?'],
    [/^Will average \**gas prices\** be above \$?([\d.]+)/, m => 'מחיר הדלק הממוצע בארה"ב יהיה מעל $' + (+m[1]).toFixed(2) + '?'],
    [/^Will the (gold|silver|natural gas|copper|WTI oil|Brent oil|platinum) close price be above ([\d.,]+) .*? on (.+?) at/i, m => ({ gold: 'הזהב', silver: 'הכסף', 'natural gas': 'הגז הטבעי', copper: 'הנחושת', platinum: 'הפלטינה' }[m[1].toLowerCase()] || 'הנפט') + ' ייסגר ב־' + d(m[3]) + ' מעל $' + (+m[2].replace(/,/g, '')).toFixed(2) + '?'],
    [/^Will the price of (Gold|Silver) be above ([\d.,]+) on (.+?) at/, m => (m[1] === 'Gold' ? 'הזהב' : 'הכסף') + ' יהיה ב־' + d(m[3]) + ' מעל $' + m[2] + '?'],
    [/^Will the (S&P 500|Nasdaq-100) be above ([\d.,]+) on (.+?) at/, m => 'מדד ' + m[1] + ' יהיה ב־' + d(m[3]) + ' מעל ' + m[2] + '?'],
    [/^(Bitcoin|Ethereum|SOL|XRP|DOGE) price (?:range )?on (.+?)\?/, (m, s) => above(s) && 'מחיר ' + ({ Bitcoin: 'הביטקוין', Ethereum: "האת'ר", SOL: 'סולנה' }[m[1]] || m[1]) + ' ב־' + d(m[2]) + ': ' + above(s) + '?'],
    [/^(.+?) Rotten Tomatoes score/, (m, s) => above(s) && 'ציון הביקורות של הסרט ' + m[1] + ': ' + above(s) + '?'],
    [/^Will more than ([\d,]+) people be \**screened by the TSA/, m => 'יותר מ־' + m[1] + ' נוסעים ביום בשדות התעופה בארה"ב השבוע?'],
    [/^Will there be more than (\d+) transit calls through the (Panama Canal|Suez Canal|Strait of Hormuz) from .* to (.+?)\?/, m => 'יותר מ־' + m[1] + ' מעברי אוניות ב' + ({ 'Panama Canal': 'תעלת פנמה', 'Suez Canal': 'תעלת סואץ' }[m[2]] || 'מצר הורמוז') + ' בשבוע שעד ' + d(m[3]) + '?'],
    [/^Will Donald Trump make (?:between (\d+) and (\d+)|(below|above) (\d+)|(\d+) or more) Truth Social posts the week of (.+?)\?/, m => 'טראמפ יפרסם ' + (m[1] ? m[1] + ' עד ' + m[2] : m[3] ? (m[3] === 'below' ? 'פחות מ־' : 'יותר מ־') + m[4] : m[5] + ' או יותר') + ' פוסטים בשבוע של ' + d(m[6]) + '?'],
    [/^What will Trump say (?:during|at|in) (.+?)\?/, (m, s) => s && 'טראמפ יגיד "' + s + '" באירוע: ' + m[1] + '?'],
    [/^(?:Tie in the 1st half)$/, () => 'תיקו במחצית הראשונה?'], [/^Game goes to overtime$/, () => 'המשחק יגיע להארכה?'], [/^Draw\/Tie wins$/, () => 'המשחק ייגמר בתיקו?'],
    [/^Will over ([\d.]+) goals be scored/, m => 'יהיו יותר מ־' + m[1] + ' שערים?'],
    [/^Final score (.+?) wins ([\d-]+)\?/, m => m[1] + ' תנצח ' + m[2] + '?'],
    [/^(.+?) wins by (?:more than |over )?([\d.]+)( or more)? (?:points|goals)/, m => m[1] + ' תנצח בהפרש של ' + (m[3] ? '' : 'יותר מ־') + m[2] + (m[3] ? ' או יותר' : '') + '?'],
    [/^(.+?) wins 1H by over ([\d.]+) points/, m => m[1] + ' תוביל במחצית ביותר מ־' + m[2] + ' נקודות?'],
    [/^(.+?) over ([\d.]+) (1H )?points scored/, m => m[1] + ' תקלע יותר מ־' + m[2] + ' נקודות' + (m[3] ? ' במחצית הראשונה' : '') + '?'],
    [/^(.+?) wins(?: the .*)?$/, m => 'ניצחון של ' + m[1] + '?'],
    [/^Will (.+?) win (.+?) at the \d+\w+ Critics Choice Awards/, m => m[1] + ', זכייה בפרס המבקרים (' + m[2] + ')?'],
  ];
  return (title, sub, id) => { for (const [r, f] of R) { const m = r.exec(title); if (m) { try { const x = f(m, sub || '', id); if (x) return x; } catch (e) {} } } return null; };
})();
