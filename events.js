// Original-story references are matched afresh. Nothing advances a chapter counter.
const fold = value => value.normalize('NFKC').toLowerCase().replace(/[\s*_]+/gu,'')
    .replace(/陈墨[瞳童]|红发小?巫女/gu,'诺诺').replace(/绘里衣/gu,'绘梨衣')
    .replace(/凯撒/gu,'恺撒').replace(/楚师兄/gu,'楚子航').replace(/路师弟|衰小孩/gu,'路明非')
    .replace(/丽晶大酒店|丽晶饭店/gu,'丽晶酒店');
const escape = s => s.replace(/[.*+?^$(){}|[\]\\]/gu,'\\$&');
const alt = /不按原著|不走原著|脱离原著|跳过原著|别套原著|不要原著|不用原著|不参考原著|平行世界|架空|原创剧情|自由发挥|不按原作|无关原著|跳过这段/u;
const custom = /原创角色|原创人物|自创|我的oc|扮演oc|我是oc|自设|原创[男女新]|穿越者|我并?不是路明非|我(?:是|叫|扮演|饰演|来演|的身份是|的名字是|代入)(?!路明非|明非|第一次|首次|头一|初次|初见|刚|从|在|来|要|想|说|指|问|去|跟|和)/u;
const known = /(?:不是|并非|算不上|不算|又不是|不再是|并不算)(?:俩人?|两人|我们|他们|我|他|她|路明非|诺诺|跟诺诺|和诺诺|的|第一个)?(?:的)?(?:第一|头一|初|首次)|从小(?:就)?(?:一起|认识|长大)|早就认识|早已认识|已经认识|一直认识|老相识|青梅竹马|并非初识|之前就见过|以前见过|不曾见过|没见过|还没见|从未见过|不想见|别写初见|不要写初见/u;
const memory = /(?:回忆|回想|回顾|追忆|讲讲|记得|想起|提起|聊起|说起|复述|当年|哪一章|哪里见|在哪见|原著中|原著里|原文里|小说中|小说里|那时候)/u;
const directed = /原著|原作|原剧情|小说中|小说里|开局|开场|从.{0,16}开始|重演|还原/u;
// “刚见到” describes timing. Only interpret it as a first encounter when
// framing an opening. Routine sightings and explicit reunions stay in place.
const opening = /(?:故事|剧情|开头|开篇|开局|开场|序幕)(?:就|请|要|先|是|设定)?(?:从|由|是|在|开始于|设在|定在)|(?:从|以|由|打从).{1,60}(?:开始|写起|说起|讲起|演起|开头|开场|开篇|开局|切入|起笔|为起点)|开场|开篇|开局|作为故事起点/u;
const later = /重逢|再见|再会|再遇|又见|又遇|又碰|再次|第[二三2-9]次|多年后|毕业后|入学后|入学以来|已经入学|返校|放学后|出任务|做任务|刚才|刚刚又|昨天|上次|之前见|见过面|老朋友|熟人|久别|久违|早已相识|师姐|交往|恋人|未婚|在一起了|发来|发给|打电话|视频通话|微信|梦里|照片|画像|遗像|(?:已经|早就|早已|已|本来|原本)?是(?:好|老|普通|男女)?(?:朋友|同学|搭档|情侣)|(?:前几天|之前|曾经).{0,6}认识|从.{1,10}回[来国]/u;
const otherEncounter = /网上|线上|游戏|打星际|星际争霸|网聊|qq|电影院|影院|放映厅|文学社|表白|告白|还小黄鸭|源氏重工|洗手间回来|走出洗手间|回到(?:饭桌|餐桌|早餐桌)/u;
const priorBeat = /离开|走出|转场|回到|出了(?:门|洗手间)|出了酒店|转身就走|走了|第二天|次日|片刻后|小时后|几天后|散场|转眼|换个场景|镜头切|时光|过了几年|不按原著|变成朋友|已经介绍|介绍完|后来|跳过/u;
const table = /回到(?:早?餐桌|饭桌|桌边|旋转吧)|回(?:到|去)?吃(?:早饭|早餐)|回(?:到|去)?(?:早?餐桌|饭桌)旁/u;
const overview = /大纲|提纲|概括|总结|梗概|概要|全章|整章|整幕|讲了什么/u;
const carry = /^(?:继续|接着|然后|她说|他说|她怎么|他怎么|她会|他会|我怎么|我问她|我对她|我问他|我对他|我抬头|我擦|她呢|他呢|我愣|我说|我回答|再写|往下写|接下去|我点头|写下去|接下来)/u;
const noCarry = /(?:离开|走出|回到|回去|转身就走|事后|后来|之后|片刻后|换到|跳到|结束|第二天|过了|翌日|转去|出了门|下一个|下一章|不再|走了|改成)/u;
const time = '(?:第[一1]次|初次|头一回|头一次|首次|第一回)';
const first = '(?:'+time+'(?:正式|偶然|无意中|在现实中|在线下|真正|亲眼|当面|在丽晶酒店|在洗手间)?(?:见到|看见|看到|见着|见面|遇到|遇上|遇见|认识|碰见|碰到|碰面|撞见|邂逅|相遇|相见|见|遇)|初见|初遇|初识|初相识)';
const defaultPersona = /^(?:user|you|用户|玩家|我|你|自己|主角|路明非|明非|路师弟|衰小孩)?$/u;
const volumes = [null,'一','二','三','四','五'];
const roman = [null,'i','ii','iii','iv','v'];
const convert = value => {
    if (/^\d+$/u.test(value)) return Number(value);
    const units = '零一二三四五六七八九';
    if (value.includes('十')) {
        const [a,b] = value.split('十');
        return 10*(a ? units.indexOf(a) : 1)+(b ? units.indexOf(b) : 0);
    }
    return units.indexOf(value);
};

function hasBook(text, row) {
    const part = row.ch.split(':')[0], v = Number(part[0]);
    const match = text.includes(fold(row.volume).split('(')[0]) ||
        new RegExp('第['+volumes[v]+v+']部|龙族(?:第)?(?:'+roman[v]+'(?![iv])|['+volumes[v]+v+'](?![0-9]))','u').test(text);
    if (!match || v !== 3) return match;
    const section = text.match(/(?:黑月之潮|龙族(?:iii|三|3)|第[三3]部)[·:《》()]*([上中下])(?:册|部|\)|卷|第|·|$)/u);
    if (/冰海王座|前传/u.test(text)) return part==='3a';
    return !section || section[1]==={ '3a':'上','3b':'中','3c':'下' }[part];
}
function sectionMatches(row, label) {
    if (label.startsWith('序') || label==='楔子') return /序|楔子/u.test(row.section);
    if (label==='尾声') return row.section===label;
    const requested = convert(label.slice(1,-1));
    const range = row.section.match(/^第(\d+)—(\d+)章$/u);
    if (range) return Number(range[1])<=requested && requested<=Number(range[2]);
    return requested===convert(row.section.split('·').at(-1).slice(1,-1));
}
function citation(text, chapters) {
    text=text.replace(/第(\d+)[—–~-]\d+章/u,'第$1章');
    if (!/第[一二三四五六七八九十0-9]+[章幕]|序幕|序章|楔子|尾声|《|大纲|提纲|梗概|这一章|这一幕/u.test(text)) return;
    const named = chapters.filter(r => r.title && (text==='《'+fold(r.title)+'》' ||
        (text.includes(fold(r.title)) && (/这[一]?[幕章]|大纲|提纲|梗概/u.test(text) || hasBook(text,r)))));
    if (named.length===1) return named[0];
    const label = text.match(/第[一二三四五六七八九十0-9]+[章幕]|序幕|序章|楔子|尾声/u)?.[0];
    if (!label) return;
    const found = chapters.filter(r => sectionMatches(r,label) && hasBook(text,r) &&
        (/冰海王座|前传/u.test(text) ? r.section.startsWith('前传') : !r.section.startsWith('前传') || label==='楔子'));
    if (found.length===1) return found[0];
}

function encounter(name, startOnly=false) {
    const n = '(?:'+[name.n,...name.a].map(s=>escape(fold(s))).join('|')+')'+
        '(?!的?(?:父母|父亲|母亲|爸爸|妈妈|哥哥|妹妹|姐姐|弟弟|家人|照片|画像|未婚夫|男朋友|女朋友))';
    const pair = '(?:和|与|跟|同|遇上)';
    if (startOnly) {
        const lead='(?:路明非|明非|我)';
        const just='(?:刚刚|刚|才刚刚|才刚|刚一|刚好|才)';
        const action='(?:见到|见着|看见|看到|碰到|碰见|遇见|遇上|遇到|撞见|见了面|见面|相见|碰面|相遇|邂逅|打照面|认识)';
        const where='(?:在|于)(?:丽晶酒店|洗手间|女洗手间|芝加哥火车站|芝加哥车站|候车厅|深海|海底|海里|机场)(?:里|内|中)?';
        const how='(?:一?抬(?:头|眼)就?|正好|迎面|亲眼|无意间|意外)?';
        const link='(?:刚刚|刚|才刚|才)?(?:同|与|和|跟)';
        const when='(?:'+just+'(?:'+where+')?|(?:'+where+')?'+just+')';
        return new RegExp('(?:'+lead+'(?:'+where+')?'+when+how+action+'(?:了|那个|那位|叫|名叫|「|“)*'+n+
            '|'+n+when+how+action+'了?'+lead+
            '|(?:'+lead+'(?:'+where+')?'+link+n+'|'+n+link+lead+')(?:两人|两个人|俩)?(?:'+where+')?(?:'+just+')?'+action+
            '|'+lead+'(?:'+where+')?'+how+action+'了?'+n+'(?:的|那|这|时|开始|写起|开场|开篇|说起|讲起))','u');
    }
    return new RegExp(first+'(?:了|的|到|过|那个|一个|叫|那位|名叫|红发的|被称为|小魔女|「|“)*'+n+'|'+
        time+pair+n+'.{0,4}(?:见面|相遇|相见|认识|碰面|打照面)|'+
        n+'(?:跟|与|和|同)?(?:我|路明非|明非)?(?:在.{1,8}?)?(?:的|是|那次)?'+first+'|'+
        n+time+'(?:跟|与|和|同)(?:路明非|我)(?:见面|相遇|相见)|'+
        '(?:与|和|跟|见到|见)'+n+'(?:见|见到)?的?第一面|'+
        n+'(?:和|跟|与)(?:路明非|我)(?:见|见到)?的?第一面','u');
}
function compile(row, byName) {
    const rules = row.rules.map(rule=>rule.map(group=>[...new Set(group.split('|').map(fold))].sort((a,b)=>b.length-a.length)));
    const meet = row.meet && encounter(byName.get(row.meet));
    const start = row.meet && encounter(byName.get(row.meet),true);
    return {row,rules,meet,start,description:fold(row.d)};
}
// Groups in a rule are conjunctive. Do not join widely separated mentions in a long message.
function scoreRules(text, rules, boundary=0) {
    let best=0, hits=[], matches=0;
    for (const rule of rules) {
        const found=[];
        for (const group of rule) {
            const word=group.find(s=>text.includes(s));
            if (!word) break;
            found.push(word);
        }
        if (found.length!==rule.length) continue;
        const positions=found.map(s=>text.lastIndexOf(s));
        const end=Math.max(...positions);
        if (end<boundary || end-Math.min(...positions)>88) continue;
        const score=found.length*4+found.reduce((sum,s)=>sum+s.length,0);
        matches++;
        if (score>best) { best=score; hits=found; }
    }
    return {score:best+Math.max(0,matches-1)*5,hits};
}

export function makeStory(catalog, byName) {
    const entries=(catalog.events || []).map((e,i)=>({...e,uid:5000+i}));
    const chapters=entries.filter(e=>!e.scene);
    const compiled=entries.map(row=>compile(row,byName));
    const encounters=compiled.filter(e=>e.start);
    const labels=new Set([...catalog.people,...catalog.places,...catalog.goods].flatMap(e=>[e.n,...e.a].map(fold)));
    function openingScene(text, turn, query, users, persona) {
        if (!opening.test(text) || later.test(text) || known.test(text) || otherEncounter.test(text)) return;
        const options=encounters.filter(e=>(!query || query.ch===e.row.ch) && e.start.test(text));
        if (options.length!==1) return;
        const {row}=options[0];
        if (!/路明非|明非/u.test(text) && (custom.test(text) || users.some(s=>custom.test(s)) ||
            !defaultPersona.test(fold(persona || '')))) return;
        if (users.some(s=>s.includes(fold(row.meet)) && (known.test(s) || later.test(s)))) return;
        if (turn.places.some(p=>p.row.n!==row.place) || turn.people.some(p=>!row.actors.includes(p.n))) return;
        return {row,met:true};
    }
    function rank(text, boundary=0, picked=null) {
        let winner=null, top=0, tie=false;
        for (const {row,rules,meet,description} of compiled) {
            if (picked && row.ch!==picked.ch) continue;
            if (row.ch==='1:2' && /夏弥/u.test(text) && !/芬格尔/u.test(text)) continue;
            const met=meet?.test(text) && (!boundary || meet.test(text.slice(boundary)));
            const {score,hits}=scoreRules(text,rules,boundary);
            if (!score && !met) continue;
            // Concrete actions ("打星际", "还小黄鸭") disambiguate a first encounter.
            // A distinguishing detail can separate two events sharing a venue.
            const common=hits.filter(h=>description.includes(h)).length;
            const weight=score+(row.scene ? 12 : 0)+(met ? 6 : 0)+common;
            if (weight>top) { top=weight; winner={row,hits,met}; tie=false; }
            else if (weight===top && winner.row.n!==row.n) tie=true;
        }
        return tie ? null : winner;
    }
    return function pick({lines,mask,persona,turns,site}, replay=true) {
        const last=lines.length-1, now=fold(lines[last]), current=turns[last];
        if (!now || !compiled.length) return;
        if (labels.has(now.replace(/[。.,!?]+$/u,'')) && !/文学社包场|文学社告别聚会/u.test(now)) return;
        const history=lines.slice(0,last).map(s=>fold(s.slice(-500)));
        const users=history.filter((_,i)=>mask[i]!=='a').slice(-3);
        const recent=users.at(-1) || '';
        const query=citation(now,chapters);
        const canon=!!query || directed.test(now) || opening.test(now);
        if (alt.test(now) || !canon && alt.test(recent)) return;
        const past=overview.test(now) || memory.test(now) && (!opening.test(now) || /回忆|回想|追忆|想起|回顾/u.test(now));
        if (query && overview.test(now)) return {row:query,past:true};
        const directMeeting=encounters.find(e=>e.meet.test(now) && (!query || query.ch===e.row.ch));
        let match=directMeeting && !/线上|网上|网聊|网络|游戏|星际|qq|源氏重工|还给她|还小黄鸭/u.test(now) ?
            {row:directMeeting.row,met:true} : rank(now,0,query);
        if (!match?.row.scene && mask[last]!=='a') {
            match=openingScene(now,current,query,users,persona) || match;
        }
        let carried=false;
        if (!match && query) return {row:query,past};
        // Replay only the most recent encounter in this conversation branch.
        // Keep the characters' limited knowledge for short replies like “我赶紧道歉”.
        if (!match && replay && last && now.length<=100 && !past && !canon && !current.goods.length &&
            !current.places.length && (!priorBeat.test(now) || table.test(now))) {
            for (let i=last-1;i>=Math.max(0,last-6);i--) {
                if (priorBeat.test(lines[i])) break;
                if (mask[i]==='a') continue;
                const priorText=history[i];
                if (!opening.test(priorText) && !encounters.some(e=>e.meet.test(priorText))) continue;
                const source=pick({lines:lines.slice(0,i+1),turns:turns.slice(0,i+1),mask:mask.slice(0,i+1),persona,site},false);
                const row=source?.row;
                if (!row?.meet || source.past || turns.slice(i+1).some(t=>t.places.some(p=>p.row.n!==row.place) ||
                    t.people.some(p=>!row.actors.includes(p.n)))) break;
                if (table.test(now) && row.place==='丽晶酒店' && !/想|打算|准备|要不要|要不|还没/u.test(now))
                    return rank('丽晶酒店回到早餐桌');
                if (!table.test(now) && !noCarry.test(now) && !later.test(now) && !known.test(now) && !custom.test(now))
                    return {row,carried:true};
                break;
            }
        }
        if (!match && last && now.length<=100 && (!noCarry.test(now) || /回到(?:早?餐桌|饭桌|桌边|旋转吧)/u.test(now))) {
            // A short reply may supply the missing half of a cue, never just a stale name.
            const context=history.at(-1).slice(-60)+'。';
            if (!current.people.length && /她|他/u.test(now) && /初见|初遇|第[一1]次|头一次|初次|首次/u.test(now)) {
                const targets=turns.slice(Math.max(0,last-2),last).flatMap(t=>t.people)
                    .filter(p=>p.n!=='路明非');
                if (new Set(targets).size===1) {
                    const ref=targets[0].n;
                    const she=/陈墨瞳|上杉绘梨衣|夏弥/u.test(ref);
                    const resolved=now.replace(she ? /她/gu : /他/gu,fold(ref));
                    const found=compiled.find(e=>e.row.meet===ref && e.meet.test(resolved));
                    if (found) match={row:found.row,met:true};
                }
            }
            if (!current.people.length && !current.places.length && !current.goods.length &&
                /(?:她|他|这|那|洗手间|卫生间|厕所|车票|候车|面试|餐桌|饭桌|早餐|眼泪|小黄鸭|打星际|断轨|烟花)/u.test(now)) {
                const previous=rank(recent);
                if (previous?.row.place==='丽晶酒店' && /回到(?:早?餐桌|饭桌|桌边|旋转吧)/u.test(now))
                    match=rank('丽晶酒店'+now);
                if (!match) match=rank(context+now,context.length);
                if (!match && recent && recent!==history.at(-1)) match=rank(recent.slice(-58)+'。'+now,Math.min(58,recent.length)+1);
            }
            if (!match && carry.test(now) && !current.people.length && !current.places.length && !current.goods.length &&
                !noCarry.test(history.at(-1)) && recent && !memory.test(recent) && !overview.test(recent)) {
                const prior=rank(recent);
                if (prior?.row.scene && !/回到餐桌|走出洗手间|离开酒店|回到早餐桌/u.test(history.at(-1))) {
                    match=prior;
                    carried=true;
                }
            }
        }
        if (match?.row.scene==='六旗过山车断轨' && /弗罗斯特|加图索家族|临界血限/u.test(now)) match=rank(now,0,{ch:'2:10'});
        if (match?.row.scene==='消失的楚师兄' && /金色鸢尾花|新娘学院|新娘学校/u.test(now)) match=rank(now,0,{ch:'4:3'});
        if (match?.row.ch==='1:1' && /猎人小屋|楚天骄|尼伯龙根/u.test(now) && /电影院|影院|机器人总动员/u.test(now)) match=rank(now,0,{ch:'4:13'});
        if (!match) return;
        const {row,hits}=match;
        const cue=carried ? recent : now;
        const firstScene=!!row.meet || (row.early && row.actors?.includes('陈墨瞳'));
        if (row.actors?.includes('路明非') && !past && /我并?不是路明非|我不演路明非|我不扮演路明非|我不叫路明非/u.test(cue)) return;
        if (firstScene && (known.test(cue) || !canon && !past && users.some(s=>known.test(s) && /诺诺|绘梨衣|芬格尔|夏弥/u.test(s)))) return;
        if (row.actors?.includes('路明非') && !past && !query && !/路明非|明非/u.test(cue)) {
            const role=fold(persona || '');
            if (custom.test(cue) || (!canon && (custom.test(role) || users.some(s=>custom.test(s)) ||
                !defaultPersona.test(role) && (/我|咱/u.test(cue) || byName.has(persona))))) return;
            if (firstScene && current.people.some(p=>!row.actors.includes(p.n))) return;
        }
        if (match.met && !past && !query) {
            const other=/东京塔|图书馆|教室|食堂|街角|便利店|网吧|咖啡|酒吧|操场|教堂|宿舍|火锅店|游乐园|酒馆|商场|公园|电影院|校园里|仕兰中学|地铁站|公交车|办公室|校门口|训练场/u;
            if (other.test(cue) || row.meet==='陈墨瞳' && /在(?:日本|北京|芝加哥|学校|家里|机场|东京|美国|学院|卡塞尔|车站)/u.test(cue)) return;
        }
        if (!past && !query && row.place && site && site.n!==row.place &&
            !current.places.some(p=>p.row.n===row.place) &&
            !(row.place==='芝加哥火车站' && /在芝加哥|芝加哥等|芝加哥的候车/u.test(now)) &&
            !(site.n==='卡塞尔学院' && row.ch==='1:1' && !/在卡塞尔|到了卡塞尔|走进卡塞尔/u.test(now))) {
            if (current.places.some(p=>p.row===site) || !canon && (carried || match.met)) return;
        }
        return {row,hits,past,carried,meeting:match.met};
    };
}

// Preserve author edits verbatim. For an automatic broad chapter match prefer the
// sentence with the most matched clues, keeping unrelated parallel plots out.
export function storyText(match, edit) {
    const {row,hits,past,carried}=match;
    let body=edit || (carried && row.ongoing) || row.d;
    if (!edit && !row.scene && hits?.length && !past) {
        const phrases=body.match(/[^。！？]+[。！？]?/gu) || [];
        let best=0;
        for (const phrase of phrases) {
            const n=hits.filter(h=>fold(phrase).includes(h)).length;
            if (n>best) { best=n; body=phrase; }
        }
    }
    const note=past ? '仅作回忆或查阅，保留当前场景。' :
        carried ? '承接已经发生的动作，勿重演。' :
        match.meeting && !edit ? '从两人照面的这一刻接写，前因只作背景。人物只知道当下所见所闻，以本局设定为准。' :
        '以本局设定和已发生的事为准，后续由对话决定。';
    return '【原著参考｜'+row.n+'】'+body+'（'+note+'）';
}
