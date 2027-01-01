// Run from this repository with Node 22+ using node tests/story.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeIndex} from '../engine.js';

const db=JSON.parse(readFileSync(new URL('../catalog.json',import.meta.url),'utf8'));
const select=makeIndex(db);
const chapters=db.events.filter(r=>!r.scene);
assert.equal(chapters.length,122);
assert.equal(new Set(db.events.map(r=>r.n)).size,db.events.length);
let count=0;
function check(prompt,expected,persona='') {
    const messages=[prompt].flat();
    const mask=messages.map((_,i)=>(messages.length-i)%2 ? 'u' : 'a').join('');
    const rows=select(messages,{mask,persona});
    const refs=rows.filter(r=>r.uid>=5000);
    assert(rows.length<=11 && refs.length<=1);
    const got=refs[0]?.comment || '';
    assert(expected ? got.includes(expected) : !got,JSON.stringify({prompt,expected,got}));
    count++;
    return rows;
}
for (const e of db.events) {
    for (const rule of e.rules) {
        const rows=check(rule.map(group=>group.split('|')[0]).join('，'),e.n);
        for (const name of e.topics || []) assert(rows.some(row=>row.comment.endsWith('｜'+name)),name);
    }
    if (e.scene) continue;
    const entry=check('请给我《'+e.volume+'》'+e.section+'的提纲',e.n);
    assert(entry[0].content.includes(e.d));
    check(e.d,e.n);
}
const intro='初见诺诺 · 火之晨曦 · 第一幕 卡塞尔之门';
const opening='故事从路明非刚刚见到诺诺开始';
const card=JSON.parse(readFileSync(new URL('../dragon-raja-night-card.json',import.meta.url),'utf8'));
for (const prompt of [opening, '**'+opening+'**', [card.data.first_mes,opening],
    ['从哪里开始故事？','故事从**路明非**刚刚见到**诺诺**开始。'],
    '从路明非刚抬头就看见诺诺那刻开始','从路明非在丽晶酒店和诺诺碰面写起',
    '故事从路明非才刚认识诺诺开始','从路明非刚刚遇到陈墨瞳说起',
    '以路明非刚刚遇见诺诺的那一刻开场','故事从路明非和诺诺刚见面开始',
    '从路明非和陈墨瞳相遇那天写起','故事从路明非刚刚见到诺诺开始，写3000字以上']) {
    const rows=check(prompt,intro);
    const body=rows.map(row=>row.content).join('\n');
    assert.equal(rows.length,4);
    for (const s of ['【路明非】','【陈墨瞳】','【丽晶酒店','九楼','父母','紫色暗纹','慢跑鞋','棒球帽',
        '竖条纹','四叶草','女洗手间','不知道女孩叫什么','前因只作背景']) assert(body.includes(s),s);
    assert(!/师姐|S级|赵孟华|影院|电影院|告白|考生|等候叫名|回到早餐桌/u.test(body));
}
for (const cue of ['路明非刚刚见到诺诺','我在卡塞尔学院刚刚见到诺诺','故事从路明非刚刚在教室见到诺诺开始',
    '故事从路明非刚刚见到诺诺的父亲开始','故事从路明非刚刚见到诺诺的照片开始',
    '故事从楚子航刚刚见到诺诺开始','故事从路明非刚刚再次见到诺诺开始',
    opening+'，他们已经是朋友',opening+'，两人从小认识',opening+'，地点是东京塔',
    ['路明非跟诺诺早就认识了。','你想怎么开场？',opening],
    '故事从我刚刚见到诺诺开始，我扮演原创角色']) check(cue,'');
check('故事从路明非刚刚见到绘梨衣开始','深海初见绘梨衣');
check('从路明非刚遇到芬格尔写起','初见芬格尔');
check('故事从路明非刚见到夏弥开始','芝加哥遇见夏弥');
check('从路明非刚见到源稚生开始','源稚生接机');
check('故事从路明非刚刚和诺诺打星际开始','网上初遇诺诺');
const inRoom=[opening,'她扬了扬眉毛。','我赶紧道歉','她看了他一眼。'];
for (const messages of [inRoom.slice(0,3),[...inRoom,'你叫什么？'],[...inRoom,'路明非擦了擦眼泪。']]) {
    const body=check(messages,intro).map(row=>row.content).join('');
    assert(body.includes('沿用刚才的对话') && !/师姐|S级|猛地抬头/u.test(body));
}
check([...inRoom,'我回到餐桌旁。'],'回到早餐桌');
check([...inRoom,'转场，我在卡塞尔学院找诺诺。'],'');
check([...inRoom,'好几年后他们重逢了。'],'');
check([opening,'她转身离开了。','继续'],'');
check([opening,'她扬了扬眉毛。','我回到餐桌旁。','教授招手。','我坐下。'],'');
for (const prompt of ['第一次见诺诺','初遇陈墨瞳','我和诺诺初次见面','路明非和陈墨瞳第一次见面',
    '路明非第一次遇到诺诺','首次遇见红发巫女','第一次见到诺诺','头一回见诺诺',
    '路明非走错女洗手间','从第一次见到诺诺的地方开始','初见诺诺，不要出现电影院解围',
    ['想从哪里开始？','第一次见诺诺'],['想写诺诺。','从哪段开始？','我第一次见她'],
    ['第一次见诺诺','她抬起眉毛。','继续']]) {
    const rows=check(prompt,intro);
    assert.equal(rows.length,4,JSON.stringify(rows.map(r=>r.comment)));
    const text=rows.map(r=>r.content).join('\n');
    for (const term of ['【陈墨瞳】','【路明非】','【丽晶酒店','四叶草','女洗手间','古德里安']) assert(text.includes(term));
    assert(!/电影院|影院|师姐|告白|赵孟华|入学决定|S级/u.test(text));
}
for (const cue of ['诺诺','陈墨瞳','路明非','卡塞尔学院','芝加哥火车站','路明非和诺诺是朋友','不是第一次见诺诺',
    '今天又见到了诺诺','我跟诺诺是青梅竹马','我和诺诺从小就认识，今天第一次见诺诺的父亲','第一次见诺诺的父亲','初见诺诺的照片',
    '我扮演自创角色第一次见诺诺','我是原创角色，第一次见诺诺','我不是路明非，第一次见诺诺',
    '我在东京塔第一次见诺诺','初见诺诺，地点是图书馆','架空剧情，初遇诺诺','楚子航第一次见诺诺',
    ['我叫阿明，是原创新生。','你想从哪里开始？','初见诺诺'],['第一次见诺诺','女孩看了看你','转场，东京塔上有谁'],
    ['第一次见诺诺','她已经离开了。','继续']]) check(cue,'');
check('第一次见诺诺',intro,'路明非');
check('第一次见诺诺','','楚子航');
check('我第一次见诺诺','','我的原创角色');
check('第一次见诺诺','','原创角色');
check('路明非第一次见诺诺',intro,'其他人物');
check('第一次见诺诺',intro,'User');
check('第一次和诺诺打星际','网上初遇诺诺');
check('路明非在丽晶酒店等面试','丽晶酒店面试');
check('古德里安在丽晶酒店吃早餐','早餐与母亲的信');
check(['初见诺诺','她告诉他走错门了。','我回到餐桌边'],'回到早餐桌');
check('诺诺来电影院解围','诺诺在电影院解围');
check('第一次见芬格尔','初见芬格尔');
check('初见绘里衣','深海初见绘梨衣');
check('路明非拿小黄鸭在源氏重工和绘梨衣相认','源氏重工的小黄鸭');
check('第四部楚子航消失了','消失的楚师兄');
check('龙族Ⅴ第215章','第206—219章');
check('龙族Ⅲ上册正传第一章','世纪婚礼');
check('龙族第三部中册第10章','正义的朋友');
check('龙族第三部第一章','');
check('龙族Ⅴ第235章','');
const memory=check('我在东京塔回忆第一次见诺诺',intro);
assert(memory.some(r=>r.comment==='地点｜东京塔'));
assert(!memory.some(r=>r.comment==='地点｜丽晶酒店'));
const edits={['events|'+intro]:'我的改写'};
assert(select(['第一次见诺诺'],{edits})[0].content.includes('我的改写'));
assert(!select(['第一次见诺诺'])[0].content.includes('我的改写'));
const club='组织｜蕾丝白裙少女团';
for (const cue of ['蕾丝白裙少女团','龙族的蕾丝白裙少女团好像没有词条？','学生会舞蹈团','学生会的舞蹈团',
    '安珀馆有一群白裙女生','恺撒的舞蹈团','卡塞尔学生会的白裙女孩','白裙少女团正在排练',
    ['我在安珀馆遇到一群白裙女生。','她们笑了。','我和她们搭话。']]) {
    const rows=check(cue,'');
    assert.equal(rows.filter(r=>r.comment===club).length,1);
    assert(!rows.some(r=>r.comment==='人物｜伊莎贝拉'));
}
for (const cue of ['伊莎贝尔','伊莎贝拉','学生会舞蹈团团长是谁？',
    ['白裙少女团在排练。','女孩们停了下来。','她们团长叫什么？']]) {
    const rows=check(cue,'');
    assert(rows.some(r=>r.comment===club) && rows.some(r=>r.comment==='人物｜伊莎贝拉'));
}
for (const cue of ['陈雯雯穿着白裙子','维也纳的芭蕾舞团','恺撒到了安珀馆','仕兰中学的舞蹈团正在排练',
    ['白裙少女团在安珀馆。','她们看过来。','转场，陈雯雯和苏晓樯来了，我和她们搭话。']])
    assert(!check(cue,'').some(r=>r.comment===club));
const ball=check('我推门走进安珀馆的学生会舞会','安珀馆的开场舞');
assert(ball.some(r=>r.comment===club) && !ball.some(r=>/伊莎贝拉|路主席|接任主席|听证会/u.test(r.content)));
const earlier=check(['恺撒还是主席，舞蹈团正在排练。','女孩们停了下来。','她们的团长呢？'],'');
assert(earlier.some(r=>r.comment===club) && !earlier.some(r=>r.comment==='人物｜伊莎贝拉'));
const hearing=check('楚子航的听证会上，蕾丝白裙少女团也来了','听证会的黑色蕾丝裙');
assert(hearing.some(r=>r.comment===club) && hearing[0].content.includes('黑色蕾丝长裙'));
assert(check('伊莎贝尔开布加迪来接路主席','伊莎贝拉接站').some(r=>r.comment==='关系｜路明非与伊莎贝拉'));
const revised={'goods|蕾丝白裙少女团':'我改写的舞团资料'};
assert(select(['安珀馆的学生会舞会'],{edits:revised}).some(r=>r.content.includes('我改写的舞团资料')));
console.log(count,'event retrieval tests passed');
