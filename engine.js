import {makeStory, storyText} from './events.js?v=1.1.2';

// Runs in a dedicated worker. Replay only the supplied messages, so edits,
// swipes, retries and branches cannot inherit a previous turn's selection.
const change = /切换场景|转场|镜头(?:切到|转到|转向)|场景重置|重新开局|重开一局|另起一幕|换个场景|几天后|次日清晨|第二天早上|我独自离开/gu;
const arrive = /(?:走进|进入|来到|到了|抵达|坐进|赶到|回到|回到家乡的|站在|坐在|走到|进了|留在|踏入|钻进|驶入|登上|身处|待在|在)(?:了|这家|那个|这座|那间)?[「“『]?$/u;
const mention = /(?:回想|回忆|想起|提起|提到|说起|听说|听说过|谈论|聊起|问起|打听|关于|了解|离开|走出|去过|想去|前往|准备去|打算去|怎么去|如何去|去往)(?:了|这家|那个|这座|那间)?[「“『]?$/u;
const route = /附近|周围|周边|邻近|隔壁|相邻|下一站|关联地点|通往|去处|怎么去|怎么走|哪里|路线|在哪|如何到|怎么到|前往|带路|问路/u;
const leave = /离开了?这里|离开了?此地|走出店门|从这里离开|我们离开了|我独自走了/u;
const recall = /^(?:那|这|再|刚才|刚刚|接着|继续|然后|他|她|它|两人|他们|她们|对方|大家|我们)|(?:一起|同伴|朋友|对方|兄弟|兄妹|师姐|师兄|跟他|跟她|问他|问她|看向他|看向她|对他|对她)/u;
const quiet = /空无一人|无人|只写景|不加旁人|不要安排其他人|只有我一个|独自一人/u;
const scope = /(?:离开|走出|从)(?:了|这家|这座|那间)?$/u;
const stopword = /^(?:下车|下了车|下课|下楼|下意识|点了点头|点点头|点头|一起|一声不|一同|一路|一个人|一人|一下子|食指)/u;
const specialNames = new Map([
    ['路鸣泽', '路鸣泽（堂弟）'],
    ['高天原', '海底高天原'],
]);
const localPeople = new Map([
    ['上杉越的拉面摊','上杉越'], ['守夜人钟楼','守夜人'],
    ['昂热的校长办公室','希尔伯特·让·昂热'], ['极乐馆','樱井小暮'],
    ['中央主机控制室','诺玛'],
]);
const normal = text => String(text).normalize('NFKC').replace(/[•・‧]/gu,'·').toLowerCase();
const escape = s => s.replace(/[.*+?^$(){}|[\]\\]/gu, '\\$&');
const unique = items => [...new Set(items)];

function valid(word, left, right) {
    switch (word) {
        case '零':
            if (/时间$/u.test(left)) return false;
            if (stopword.test(right)) return true;
            return !/(?:[0-9一二三四五六七八九十百千万零第点归清化飘凋散残为]|接近|绝对|等于|降到|降至|变成|剩下|几乎是)$/u.test(left)
                && !/^(?:和博弈|[食号件度点下时晨散碎花星用售钱落零头工距基式元蛋一二三四五六七八九十百千万0-9])/u.test(right);
        case '乌鸦': return !/(?:一只|几只|一群|几群|两只|成群的|树上的)$/u.test(left) && !/^(?:群|飞过|啼叫)/u.test(right);
        case '明非': return !/[说证表]$/u.test(left) && !/^[常法]/u.test(right);
        case '白王': case '黑王': return !/^血(?:裔|脉|统)/u.test(right);
        case '龙文': return !/^[化明]/u.test(right);
        case '王将': return !/[黑白龙君天大国亲霸]$/u.test(left);
        case '学生会': return !/^(?:被|把|对他|对她|受到|不会|吗|觉得|发现|经过|学到|选择)/u.test(right);
        case '东京': return !right.startsWith('爱情故事');
        default: return !(/^0号/u.test(word) && /\d$/u.test(left));
    }
}
function frame(messages) {
    const history = messages.slice(-8).map(s => normal(s).trim()
        .replace(/(?:不要|不许|别|不要再|不要让|不要去)(?:出现|提到|提起|写到|写进|写出|加入|安排|带入|引入|带上|剧透|涉及|扯到|跳到|跳去|跳过|转到|转去|演到|去|写|提|加|带)(?:到)?[^,。.!?;，、\n]{1,36}/gu,''));
    for (let i = history.length - 1; i >= 0; --i) {
        let start = 0;
        for (const m of history[i].matchAll(change)) start = m.index + m[0].length;
        if (start) {
            history[i] = history[i].slice(start);
            return history.slice(i);
        }
    }
    return history;
}

export function makeIndex(catalog) {
    if (catalog?.schema !== 1 || !catalog.people?.length || !catalog.places?.length ||
        !catalog.goods?.length || !catalog.links?.length) throw Error('资料不完整');
    const byName = new Map(), lookup = new Map();
    for (const [kind, base] of [['people',1000],['places',2000],['goods',3000]]) {
        catalog[kind].forEach((row, i) => {
            const entry = {...row, kind, uid:base+i};
            byName.set(row.n,entry);
            for (const name of [row.n,...row.a]) {
                const word = normal(name);
                if (!word || lookup.has(word) && lookup.get(word) !== entry) throw Error('词条重名');
                lookup.set(word,entry);
            }
        });
    }
    const story = makeStory(catalog,byName);
    const dance = byName.get('蕾丝白裙少女团'), secretary = byName.get('伊莎贝拉');
    const club = byName.get('卡塞尔学生会'), hall = byName.get('安珀馆');
    const caesar = byName.get('恺撒·加图索');
    // A dress alone (e.g. 陈雯雯) says nothing about membership.
    // Resolve informal descriptions only in the student council's setting.
    function danceCue(turn,text,site) {
        if (turn.goods.includes(dance) || turn.people.includes(secretary) ||
            /学生会的?舞会|[恺凯]撒的?舞会|安[珀柏]馆.{0,10}舞会|路主席的?(?:助理|秘书)|学生会主席的?(?:助理|秘书)/u.test(text)) return true;
        if (/^(?:舞蹈团|舞蹈团团长)(?:是谁|叫什么|介绍一下)?[。?!]*$/u.test(text)) return true;
        const studentScene=turn.goods.includes(club) || turn.people.includes(caesar) ||
            site===hall || /学生会|路主席|安[珀柏]馆/u.test(text);
        return studentScene && /(?:白色?的?(?:蕾丝|礼服|纱|长|舞)*裙|白衣).{0,5}(?:女孩|少女|女生|姑娘|舞伴)|(?:女孩|少女|女生|姑娘)们.{0,9}(?:白裙|白色长裙|排舞|排练|练舞)|舞蹈团|舞团|排练舞蹈|排练开场舞/u.test(text);
    }
    const pairs = catalog.links.map(([a,b,d]) => ({a:byName.get(a),b:byName.get(b),key:'links|'+a+'|'+b,d}));
    if (pairs.some(p => p.a?.kind !== 'people' || p.b?.kind !== 'people')) throw Error('关系索引不完整');
    // Match the whole label once. A venue like 诺顿馆 should not summon 诺顿.
    const words = [...lookup.keys()].sort((a,b) => b.length-a.length);
    const rx = new RegExp(words.map(escape).join('|'), 'gu');
    function scan(text) {
        const people = [], places = [], goods = [];
        for (const match of text.matchAll(rx)) {
            const word = match[0], at = match.index;
            const before = text.slice(Math.max(0, at-14),at);
            const after = text.slice(at+word.length,at+word.length+18);
            if (!valid(word,before,after)) continue;
            let row = lookup.get(word);
            if (row.kind==='people' && /我(?:并?不是|不扮演|不叫|不演)$/u.test(before)) continue;
            if (word === '路鸣泽' && (/(?:堂弟|叔叔家|小胖子|叔婶家)(?:的|那个)?$/u.test(before)
                || /^(?:是他堂弟|这个小胖子|这位堂弟|这个堂弟)/u.test(after))) {
                row = byName.get(specialNames.get(word));
            }
            if (word === '高天原' && /深海|海底|海沟|水下|遗址|沉没|神葬/u.test(before+after)) {
                row = byName.get(specialNames.get(word));
            }
            if (row.kind === 'people') people.push(row);
            else if (row.kind === 'goods') goods.push(row);
            else places.push({row,before,after});
            // "楚子航的村雨" explicitly identifies both an object and its owner.
            const owner = word.split('的',1)[0];
            const actor = word.includes('的') ? lookup.get(owner) : null;
            if (actor?.kind === 'people' && actor !== row && !word.includes('堂弟')) people.push(actor);
        }
        return {people:unique(people),places,goods:unique(goods)};
    }

    return (messages,meta={}) => {
        const lines = frame(messages);
        if (!lines.length) return [];
        const mask = (meta.mask || '').slice(-lines.length);
        const turns = lines.map(scan), last = lines.length-1;
        const current = turns[last], text = lines[last], edits = meta.edits || {};
        let site, since = 0;
        for (let i=0; i<=last; ++i) {
            if (leave.test(lines[i])) { site=undefined; since=i; }
            let next, score = 0;
            for (const {row,before,after} of turns[i].places) {
                if (scope.test(before) && row === site) { site=undefined; since=i; }
                if (mention.test(before) || scope.test(before) || /^(?:的方向|的传闻|在哪里|怎么走|在哪|怎么去)/u.test(after)) continue;
                const weight = arrive.test(before) ? 4 : row===site ? 3 : !site ? 2 : mask[i]==='a' || route.test(lines[i]) ? 0 : 1;
                if (weight && weight >= score) { next=row; score=weight; }
            }
            if (next && site!==next) { site=next; since=i; }
        }
        const focus = new Set(current.people);
        const persona = lookup.get(normal(meta.persona || '').trim());
        const match = /只写景|不要安排其他人|只有我一个/u.test(text) ? null : story({lines,mask,turns,site,persona:persona?.n || meta.persona});
        const incident = match && !match.past ? match.row : null;
        if (incident?.place && !leave.test(text)) {
            const inferred = byName.get(incident.place);
            if (site !== inferred) { site=inferred; since=last; }
        }
        if (persona?.kind === 'people') focus.add(persona);
        for (const actor of incident?.actors || []) focus.add(byName.get(actor));
        const topics = new Set((match?.row.topics || []).map(n=>byName.get(n)).filter(Boolean));
        if (dance && secretary) {
            const start=Math.max(since,last-3);
            const groupReply=text.length<=90 && /她们|团员|团长|舞团|舞蹈团|这群|领舞|加入|搭话|邀舞|跳一支|换舞伴|接着|继续/u.test(text) &&
                turns.slice(start,last).some((turn,i)=>danceCue(turn,lines[start+i],site));
            if (focus.has(secretary) || groupReply || danceCue(current,text,site)) topics.add(dance);
            const previousChair=/恺撒|凯撒|前任团长|上届团长|另一个团长/u.test(text) ||
                (groupReply && !/路主席|路明非任|路明非当/u.test(text) &&
                  lines.slice(start,last).some(s=>/[恺凯]撒.{0,8}(?:主席|时期|任内|时代)|恺撒的舞蹈团/u.test(s)));
            if (topics.has(dance) && !quiet.test(text) && !previousChair &&
                /团长|路主席的?(?:助理|秘书)|学生会主席的?(?:助理|秘书)|主席助理|谁带队|谁领队/u.test(text)) {
                focus.add(secretary);
            }
        }
        const following = !current.people.length || recall.test(text);
        const priorStart = Math.max(since,last-3);
        if (!quiet.test(text)) {
            // Keep dialogue partners for short replies, including the other
            // speaker naming just one person in the previous exchange.
            for (let i=last-1; i>=priorStart && focus.size<5; --i) {
                if (!following && i < last-1) break;
                for (const p of turns[i].people) {
                    if (focus.size >= (following ? 4 : 3)) break;
                    focus.add(p);
                }
                if (!following || turns[i].people.length && mask[i]!=='a') break;
            }
        }
        const role = !quiet.test(text) && !route.test(text) && localPeople.get(site?.n);
        const local = role && byName.get(role);
        if (local && (current.places.some(p=>p.row===site) || /老板|招呼|点单|店主|校长|帮我|来一碗|再来|请问|找谁/u.test(text))) focus.add(local);
        const cast = [...focus].slice(0,5), names = new Set(cast);
        const result = new Map();
        function add(uid,comment,content,order) {
            if (!result.has(uid)) result.set(uid,{uid,comment,content,order});
        }
        if (match) {
            const e = match.row;
            add(e.uid,'原著｜'+e.n,storyText(match,edits['events|'+e.n]),1100);
        }
        // Keep stable relationships intact. Do not pre-load a later nickname or
        // room assignment during the first exchange between these two people.
        const related = pairs.filter(p => names.has(p.a) && names.has(p.b) &&
            !(incident?.early && !edits[p.key] && p.a.n==='路明非' &&
               ['陈墨瞳','芬格尔·冯·弗林斯','上杉绘梨衣','路鸣泽'].includes(p.b.n)));
        if (related.length) {
            const label = related.length===1 ? related[0].a.n+'与'+related[0].b.n : '人物关系（'+related.length+'组）';
            add(4000,'关系｜'+label,'【人物关系】'+related.map(p=>edits[p.key] || p.d).join(' '),1090);
        }
        for (const [i,p] of cast.entries()) {
            const kind = p===local && !current.people.includes(p) ? '相关人物' : '人物';
            let profile=p.d;
            if (incident?.early && ['1:1','1:2'].includes(incident.ch)) {
                if (p.n==='路明非') profile=profile.replace(/^仕兰中学出身的卡塞尔学生，评级高达S级，/u,'仕兰中学出身，');
                if (p.n==='芬格尔·冯·弗林斯') profile=profile.replace('和路明非同寝，','');
            }
            add(p.uid,kind+'｜'+p.n,'【'+p.n+'】'+(edits['people|'+p.n] || profile),1070-i);
        }
        const places = unique([site,...current.places.map(x=>x.row)].filter(Boolean)).slice(0,3);
        for (const [i,p] of places.entries()) {
            const links = route.test(text) && p.to.length ? ' 相关地点有'+p.to.slice(0,5).join('、')+'，是否相通以实际路线为准。' : '';
            const setting = incident?.place===p.n && incident.setting;
            const extra = p===site ? edits['scene|'+p.n] || (!setting && p.s) || '' : '';
            add(p.uid,'地点｜'+p.n,'【'+p.n+' · '+p.p+'】'+(edits['places|'+p.n] || setting || p.d)+extra+links,1050-i);
        }
        const goods = unique([...topics,...current.goods]);
        if (!goods.length && /刚才|它|这个|那个|这把|这柄|那把|那柄|这件|那件|继续|再来|怎么用|还要|拿起|打开|拆开|什么作用|有什么用|威力|副作用|范围|效果/u.test(text)) {
            for (let i=last-1;i>=Math.max(since,last-2);--i) {
                if (turns[i].goods.length) { goods.push(turns[i].goods.at(-1)); break; }
            }
        }
        for (const [i,p] of goods.slice(0,5).entries()) {
            add(p.uid,p.p+'｜'+p.n,'【'+p.n+' · '+p.p+'】'+(edits['goods|'+p.n] || p.d),1040-i);
        }
        return [...result.values()].sort((a,b)=>b.order-a.order).slice(0,11);
    };
}
